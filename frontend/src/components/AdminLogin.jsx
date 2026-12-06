import { useEffect, useState } from "react";
import { AlertTriangle, KeyRound, Lock, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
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

  // Recovery flow state
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState("");
  const [newPassword, setNewPassword] = useState("");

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

  const handleRecoveryRequest = async () => {
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/recovery-request", {
        method: "POST",
        body: JSON.stringify({ username }),
      });
      setInfoMsg(res.message);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRecoveryConfirm = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/recovery-confirm", {
        method: "POST",
        body: JSON.stringify({ token: recoveryToken, new_password: newPassword }),
      });
      setInfoMsg(res.message);
      setRecoveryToken("");
      setNewPassword("");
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
                  <strong>Cloud Backend Not Linked Yet:</strong> Public viewing works independently on GitHub Pages. To enable Admin login and live cloud editing, deploy the cloud backend and set GitHub repository variable{" "}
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
              Administrator password hash is not configured on the server yet. Run{" "}
              <code>python manage_admin.py set-password</code> in the backend directory.
            </div>
          )}

          {isLocked && (
            <div className="alert-banner alert-banner--error" role="alert">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700, marginBottom: "0.3rem" }}>
                <ShieldAlert size={17} />
                Login Temporarily Locked (Server-Enforced)
              </div>
              <div>
                Maximum 3 incorrect attempts exceeded. Retry allowed in{" "}
                <strong>{formatCountdown(countdown)}</strong>. A security alert has been dispatched to the registered admin email.
              </div>
            </div>
          )}

          {errorMsg && !isLocked && (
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
                  Admin Recovery
                </button>

                <button type="button" className="btn btn-ghost btn-sm" onClick={onBackHome}>
                  Return to Portfolio
                </button>
              </div>
            </form>
          ) : (
            <div>
              <p style={{ marginTop: 0, fontSize: "0.88rem", color: "var(--text-silver)" }}>
                Request a one-time recovery token sent exclusively to the registered administrator security email, then reset your password below.
              </p>

              <div className="form-field">
                <label className="form-label" htmlFor="rec-username">
                  Administrator Username
                </label>
                <input
                  id="rec-username"
                  type="text"
                  className="form-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-outline-blue btn-sm"
                style={{ marginBottom: "1.2rem" }}
                onClick={handleRecoveryRequest}
                disabled={loading || backendOffline}
              >
                <RefreshCw size={14} />
                Send Recovery Token to Registered Email
              </button>

              <form onSubmit={handleRecoveryConfirm}>
                <div className="form-field">
                  <label className="form-label" htmlFor="rec-token">
                    One-Time Recovery Token
                  </label>
                  <input
                    id="rec-token"
                    type="text"
                    className="form-input"
                    value={recoveryToken}
                    onChange={(e) => setRecoveryToken(e.target.value)}
                    placeholder="Paste recovery token from email"
                    required
                  />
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
                  />
                </div>

                <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
                    Reset Password &amp; Unlock
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setShowRecovery(false)}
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
