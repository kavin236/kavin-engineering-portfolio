import { useEffect, useState } from "react";
import { AlertTriangle, KeyRound, Lock, Mail, RefreshCw, ShieldAlert, ShieldCheck, Upload } from "lucide-react";
import { apiFetch, hasRemoteBackend, setCsrfToken } from "../api/client";
import { ShieldEmblem } from "./ShieldEmblem";

function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function AdminLogin({ onAuthenticated, onBackHome }) {
  const [username, setUsername] = useState("Kavin M");
  const [password, setPassword] = useState("");
  const [website, setWebsite] = useState(""); // Honeypot
  const [statusData, setStatusData] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [backendOffline, setBackendOffline] = useState(false);

  // Email-code recovery flow state
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryToken, setRecoveryToken] = useState("");
  const [uploadedCodeName, setUploadedCodeName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const loadLockStatus = async () => {
    if (!hasRemoteBackend) {
      setBackendOffline(true);
      return;
    }
    try {
      const data = await apiFetch("/api/auth/status");
      setBackendOffline(false);
      setStatusData(data);
      setCountdown(data.locked ? data.remaining_seconds : 0);
    } catch {
      setBackendOffline(true);
    }
  };

  useEffect(() => {
    loadLockStatus();
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          loadLockStatus();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password, website }),
      });
      setPassword("");
      setCsrfToken(res.csrf_token);
      onAuthenticated({ username: res.username });
    } catch (err) {
      setPassword("");
      const detail = err.payload?.detail;
      if (detail && typeof detail === "object") {
        setStatusData((prev) => ({ ...(prev || {}), ...detail }));
        if (detail.locked) {
          setCountdown(detail.remaining_seconds || 900);
        }
        const rem =
          typeof detail.remaining_attempts === "number" && !detail.locked
            ? ` (${detail.remaining_attempts} attempt${detail.remaining_attempts === 1 ? "" : "s"} remaining before temporary lockout)`
            : "";
        setErrorMsg(`${detail.message || err.message}${rem}`);
      } else {
        setErrorMsg(err.message || "Authentication failed.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRecoveryRequest = async (e) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    const emailClean = recoveryEmail.trim();
    if (!emailClean) {
      setErrorMsg("Enter your registered administrator email ID first.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/recovery-request", {
        method: "POST",
        body: JSON.stringify({ email: emailClean }),
      });
      if (res.email_configured === false) {
        setErrorMsg(res.message);
      } else if (res.email_delivered === false) {
        setErrorMsg(
          "Verification code generated, but email delivery failed on the server. Check SMTP/Resend configuration."
        );
      } else {
        setInfoMsg(res.message);
      }
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCodeFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg("");
    try {
      const text = (await file.text()).trim();
      const sixDigit = text.match(/\b\d{6}\b/);
      const extracted = sixDigit ? sixDigit[0] : text.split(/\s+/)[0] || "";
      if (!extracted) {
        setErrorMsg("Uploaded file did not contain a verification code.");
        return;
      }
      setRecoveryToken(extracted);
      setUploadedCodeName(file.name);
      setInfoMsg(`Loaded verification code from ${file.name}.`);
    } catch {
      setErrorMsg("Could not read the uploaded verification code file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleRecoveryConfirm = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");

    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirmation password do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/recovery-confirm", {
        method: "POST",
        body: JSON.stringify({ token: recoveryToken.trim(), new_password: newPassword }),
      });
      setInfoMsg(res.message);
      setRecoveryToken("");
      setUploadedCodeName("");
      setNewPassword("");
      setConfirmPassword("");
      setShowRecovery(false);
      await loadLockStatus();
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isLocked = Boolean(statusData?.locked || countdown > 0);

  return (
    <section className="admin-shell">
      <div className="container">
        <div className="glass-card admin-login-wrap">
          <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", marginBottom: "1.4rem" }}>
            <ShieldEmblem size={52} detailed={false} />
            <div>
              <div className="section-eyebrow" style={{ marginBottom: "0.15rem" }}>
                Protected Access
              </div>
              <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.45rem" }}>
                Portfolio Admin Login
              </h1>
            </div>
          </div>

          {backendOffline && (
            <div className="alert-banner alert-banner--warn">
              {!hasRemoteBackend ? (
                <>
                  <strong>Cloud Backend Not Linked Yet:</strong> Public viewing works independently on GitHub Pages. To enable Admin login and email password reset, deploy the cloud backend and set GitHub repository variable{" "}
                  <code>VITE_API_BASE_URL</code>.
                </>
              ) : (
                <>
                  <strong>Backend API Unreachable:</strong> The configured cloud backend could not be reached right now. Public viewing remains unaffected.
                </>
              )}
            </div>
          )}

          {statusData && !statusData.configured && !backendOffline && (
            <div className="alert-banner alert-banner--warn">
              Administrator password hash is not configured on the server yet. Set{" "}
              <code>ADMIN_PASSWORD_HASH</code> in environment variables or run{" "}
              <code>python manage_admin.py set-password</code>.
            </div>
          )}

          {isLocked && !showRecovery && (
            <div className="alert-banner alert-banner--error" role="alert">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                <ShieldAlert size={17} />
                Login Temporarily Locked (Server-Enforced)
              </div>
              <div>
                Maximum 3 incorrect attempts exceeded. Retry allowed in{" "}
                <strong>{formatCountdown(countdown)}</strong>, or reset your password via email below.
              </div>
            </div>
          )}

          {errorMsg && (!isLocked || showRecovery) && (
            <div className="alert-banner alert-banner--error" role="alert">
              <AlertTriangle size={15} style={{ marginRight: "6px", verticalAlign: "-2px" }} />
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="alert-banner alert-banner--info" role="status">
              <ShieldCheck size={15} style={{ marginRight: "6px", verticalAlign: "-2px" }} />
              {infoMsg}
            </div>
          )}

          {!showRecovery ? (
            <form onSubmit={handleLogin}>
              <div className="form-field">
                <label className="form-label" htmlFor="admin-username">
                  Administrator Username
                </label>
                <input
                  id="admin-username"
                  type="text"
                  className="form-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                  required
                  disabled={isLocked || loading}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="admin-password">
                  Administrator Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter private administrator password"
                  required
                  disabled={isLocked || loading}
                />
              </div>

              {/* Honeypot against automated form fillers */}
              <div className="sr-only-honeypot" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input
                  id="website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  autoComplete="off"
                />
              </div>

              {statusData && !isLocked && statusData.consecutive_failures > 0 && (
                <div style={{ fontSize: "0.82rem", color: "#fbbf24", marginBottom: "0.9rem" }}>
                  Failed attempts recorded: {statusData.consecutive_failures} / {statusData.max_attempts}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: "100%", marginBottom: "0.85rem" }}
                disabled={isLocked || loading || backendOffline}
              >
                <Lock size={16} />
                {loading ? "Verifying..." : isLocked ? `Locked (${formatCountdown(countdown)})` : "Sign In to Dashboard"}
              </button>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setShowRecovery(true);
                    setErrorMsg("");
                    setInfoMsg("");
                  }}
                >
                  <KeyRound size={14} />
                  Forgot Password? Reset via Email
                </button>

                <button type="button" className="btn btn-ghost btn-sm" onClick={onBackHome}>
                  Return to Portfolio
                </button>
              </div>
            </form>
          ) : (
            <div>
              <p style={{ marginTop: 0, fontSize: "0.88rem", color: "var(--text-silver)" }}>
                Enter your registered administrator email ID to receive a 6-digit verification code, then enter or upload the code to set a new password.
              </p>

              {statusData && statusData.email_configured === false && !backendOffline && (
                <div className="alert-banner alert-banner--warn" style={{ marginBottom: "1rem" }}>
                  <strong>Email Delivery Not Configured Yet:</strong> Add <code>RESEND_API_KEY</code> or Gmail SMTP credentials (<code>SMTP_HOST</code>, <code>SMTP_USER</code>, <code>SMTP_PASS</code>) on the backend server to deliver reset codes to your inbox.
                </div>
              )}

              <form onSubmit={handleRecoveryRequest} style={{ marginBottom: "1.2rem" }}>
                <div className="form-field">
                  <label className="form-label" htmlFor="rec-email">
                    Registered Email ID
                  </label>
                  <input
                    id="rec-email"
                    type="email"
                    className="form-input"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    placeholder="Enter your registered email (e.g., kavin236k@gmail.com)"
                    required
                    disabled={loading || backendOffline}
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-outline-blue btn-sm"
                  disabled={loading || backendOffline}
                >
                  <Mail size={14} />
                  {loading ? "Sending..." : "Send Reset Code to Email"}
                </button>
              </form>

              <form onSubmit={handleRecoveryConfirm}>
                <div className="form-field">
                  <label className="form-label" htmlFor="rec-token">
                    Verification Code from Email
                  </label>
                  <div style={{ display: "flex", gap: "0.55rem", flexWrap: "wrap", alignItems: "center" }}>
                    <input
                      id="rec-token"
                      type="text"
                      className="form-input"
                      style={{ flex: "1 1 200px" }}
                      value={recoveryToken}
                      onChange={(e) => setRecoveryToken(e.target.value)}
                      placeholder="Enter 6-digit code from email"
                      required
                      disabled={loading || backendOffline}
                    />
                    <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer", margin: 0 }}>
                      <Upload size={14} />
                      Upload Code (.txt)
                      <input type="file" accept=".txt,text/plain" hidden onChange={handleCodeFileUpload} />
                    </label>
                  </div>
                  {uploadedCodeName && (
                    <div style={{ fontSize: "0.78rem", color: "#38bdf8", marginTop: "0.35rem" }}>
                      Loaded from {uploadedCodeName}
                    </div>
                  )}
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="rec-new-pw">
                    New Strong Password (min 8 chars)
                  </label>
                  <input
                    id="rec-new-pw"
                    type="password"
                    className="form-input"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    required
                    disabled={loading || backendOffline}
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="rec-confirm-pw">
                    Confirm New Password
                  </label>
                  <input
                    id="rec-confirm-pw"
                    type="password"
                    className="form-input"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    required
                    disabled={loading || backendOffline}
                  />
                </div>

                <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
                  <button
                    type="submit"
                    className="btn btn-primary btn-sm"
                    disabled={loading || backendOffline}
                  >
                    <RefreshCw size={14} />
                    Verify Code &amp; Reset Password
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setShowRecovery(false);
                      setErrorMsg("");
                      setInfoMsg("");
                    }}
                  >
                    Back to Login
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
