// Supabase Edge Function: Server-side 3-attempt login guard + Resend security alerts
// Deploy via: supabase functions deploy admin-auth-guard --no-verify-jwt
// Required Edge Function Secrets:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_ANON_KEY,
//   ADMIN_EMAIL=kavin236k@gmail.com, RESEND_API_KEY, EMAIL_FROM

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const LOCKOUT_SECONDS = 900;
const MAX_ATTEMPTS = 3;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function maskIp(ip: string): string {
  if (ip.includes(".")) {
    const p = ip.split(".");
    if (p.length === 4) return `${p[0]}.${p[1]}.*.*`;
  }
  return "masked";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const alertEmail = Deno.env.get("ADMIN_EMAIL") || "kavin236k@gmail.com";
  const resendKey = Deno.env.get("RESEND_API_KEY") || "";
  const emailFrom = Deno.env.get("EMAIL_FROM") || "Portfolio Security <onboarding@resend.dev>";

  const adminClient = createClient(supabaseUrl, serviceKey);
  const url = new URL(req.url);

  if (req.method === "GET") {
    const { data } = await adminClient
      .from("login_security_state")
      .select("consecutive_failures, locked_until")
      .eq("id", 1)
      .single();

    const now = Date.now();
    const lockedUntilMs = data?.locked_until ? new Date(data.locked_until).getTime() : 0;
    const locked = lockedUntilMs > now;
    const remainingSeconds = locked ? Math.ceil((lockedUntilMs - now) / 1000) : 0;

    return new Response(
      JSON.stringify({
        locked,
        consecutive_failures: locked ? data.consecutive_failures : (lockedUntilMs ? 0 : data?.consecutive_failures || 0),
        max_attempts: MAX_ATTEMPTS,
        remaining_attempts: locked ? 0 : Math.max(0, MAX_ATTEMPTS - (data?.consecutive_failures || 0)),
        remaining_seconds: remainingSeconds,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  if (req.method === "POST") {
    const body = await req.json();
    const { username, password, website } = body;
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const userAgent = (req.headers.get("user-agent") || "unknown").slice(0, 200);

    const { data: state } = await adminClient
      .from("login_security_state")
      .select("*")
      .eq("id", 1)
      .single();

    const now = new Date();
    if (state?.locked_until && new Date(state.locked_until) > now) {
      const rem = Math.ceil((new Date(state.locked_until).getTime() - now.getTime()) / 1000);
      return new Response(
        JSON.stringify({
          detail: {
            message: "Administrator login is temporarily locked.",
            locked: true,
            remaining_seconds: rem,
            remaining_attempts: 0,
          },
        }),
        { status: 423, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const validUsername = (username || "").trim().toLowerCase() === "kavin m";
    let authSession = null;

    if (!website && validUsername && password) {
      const authClient = createClient(supabaseUrl, anonKey);
      const { data: signInData, error: signInErr } = await authClient.auth.signInWithPassword({
        email: alertEmail,
        password,
      });
      if (!signInErr && signInData?.session) {
        authSession = signInData.session;
      }
    }

    if (!authSession) {
      const nextFailures = (state?.consecutive_failures || 0) + 1;
      const locked = nextFailures >= MAX_ATTEMPTS;
      const lockedUntil = locked ? new Date(now.getTime() + LOCKOUT_SECONDS * 1000).toISOString() : null;

      await adminClient
        .from("login_security_state")
        .update({
          consecutive_failures: nextFailures,
          locked_until: lockedUntil,
          alert_sent_for_lock: locked ? true : false,
          last_failed_at: now.toISOString(),
          last_failed_ip: maskIp(clientIp),
        })
        .eq("id", 1);

      await adminClient.from("security_audit_logs").insert({
        event_type: locked ? "LOGIN_LOCKED" : "LOGIN_FAILED",
        details: `Failed admin login attempt ${nextFailures}/${MAX_ATTEMPTS}`,
        ip_address: maskIp(clientIp),
        user_agent: userAgent,
      });

      if (locked && !state?.alert_sent_for_lock && resendKey) {
        const subject = "Security Alert – Portfolio Admin Login";
        const text = [
          "Portfolio Name: Kavin M Engineering Portfolio",
          "Alert Type: Three incorrect login attempts",
          `Incident Timestamp (UTC): ${now.toISOString()}`,
          `Attempt Count: ${nextFailures}`,
          `Source Network (Masked): ${maskIp(clientIp)}`,
          `User-Agent: ${userAgent}`,
          "No attempted passwords are included in this alert.",
        ].join("\n");

        const emailResp = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ from: emailFrom, to: [alertEmail], subject, text }),
        });

        await adminClient.from("security_email_outbox").insert({
          recipient: alertEmail,
          subject,
          body_text: text,
          delivery_status: emailResp.ok ? "sent_resend" : "failed",
          provider_info: `HTTP ${emailResp.status}`,
        });
      }

      return new Response(
        JSON.stringify({
          detail: {
            message: locked
              ? "Three consecutive incorrect login attempts detected. Login locked."
              : "Invalid administrator credentials.",
            locked,
            consecutive_failures: nextFailures,
            remaining_attempts: locked ? 0 : MAX_ATTEMPTS - nextFailures,
            remaining_seconds: locked ? LOCKOUT_SECONDS : 0,
          },
        }),
        { status: locked ? 423 : 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await adminClient
      .from("login_security_state")
      .update({ consecutive_failures: 0, locked_until: null, alert_sent_for_lock: false })
      .eq("id", 1);

    await adminClient.from("security_audit_logs").insert({
      event_type: "LOGIN_SUCCESS",
      details: "Administrator authenticated via Supabase Auth",
      ip_address: maskIp(clientIp),
      user_agent: userAgent,
    });

    return new Response(
      JSON.stringify({ authenticated: true, username: "Kavin M", session: authSession }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
});
