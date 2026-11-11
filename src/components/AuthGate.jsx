import { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabase, cloudConfigured } from "../lib/supabase.js";
import App from "../App.jsx";

export default function AuthGate() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(cloudConfigured);
  const [mode, setMode] = useState("sign-in");
  const [recovery, setRecovery] = useState(
    new URLSearchParams(window.location.search).has("reset"),
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data, error }) => {
      if (error && error.name !== "AuthSessionMissingError")
        setMessage(error.message);
      setUser(data.user ?? null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        setRecovery(true);
        setMessage("");
      }
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email") || "").trim();
    const password = String(fields.get("password") || "");
    setBusy(true);
    setMessage("");
    try {
      if (recovery) {
        if (password !== String(fields.get("confirmPassword"))) {
          setMessage("Passwords do not match.");
          return;
        }
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        await supabase.auth.signOut();
        window.history.replaceState({}, "", window.location.pathname);
        setRecovery(false);
        setMode("sign-in");
        setMessage("Password updated. Sign in with your new password.");
      } else if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/?reset=1`,
        });
        if (error) throw error;
        setMessage(
          "If an account exists for this email, check your inbox for a reset link.",
        );
      } else {
        const result =
          mode === "sign-in"
            ? await supabase.auth.signInWithPassword({ email, password })
            : await supabase.auth.signUp({ email, password });
        if (result.error) throw result.error;
        if (mode === "sign-up" && !result.data.session)
          setMessage("Check your email to confirm your account, then sign in.");
      }
    } catch (error) {
      setMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const changeMode = (next) => {
    setMode(next);
    setMessage("");
    setShowPassword(false);
  };

  if (!cloudConfigured) {
    if (import.meta.env.PROD)
      return (
        <div className="auth-page">
          <div className="auth-card">
            <h1>Cloud setup is incomplete</h1>
            <p>
              Set the Supabase URL and publishable key in Vercel, then redeploy.
            </p>
          </div>
        </div>
      );
    return <App />;
  }
  if (loading) return <div className="auth-page">Opening workspace…</div>;
  if (user && !recovery) return <App key={user.id} cloudUser={user} />;

  const title = recovery
    ? "Set a new password"
    : mode === "forgot"
      ? "Reset your password"
      : mode === "sign-up"
        ? "Create your workspace"
        : "Welcome back";

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-mark">✦</div>
        <p className="eyebrow">CONTENT WORKSPACE</p>
        <h1>{title}</h1>
        <p>
          {recovery
            ? "Choose a new password for your account."
            : mode === "forgot"
              ? "We'll send a reset link to your email."
              : "Your ideas, plans, and scripts stay in sync across your devices."}
        </p>
        {recovery && !user ? (
          <div>
            <p role="alert" className="auth-message">
              This reset link is invalid or has expired.
            </p>
            <button
              className="text-link"
              onClick={() => {
                window.history.replaceState({}, "", window.location.pathname);
                setRecovery(false);
                changeMode("forgot");
              }}
            >
              Request a new link
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            {!recovery && (
              <label className="field">
                <span>Email</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </label>
            )}
            {mode !== "forgot" && (
              <div className="field">
                <label htmlFor="auth-password">
                  {recovery ? "New password" : "Password"}
                </label>
                <div className="password-field">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    minLength={6}
                    autoComplete={
                      recovery || mode === "sign-up"
                        ? "new-password"
                        : "current-password"
                    }
                    required
                  />
                  <button
                    type="button"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
            )}
            {recovery && (
              <label className="field">
                <span>Confirm new password</span>
                <input
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  minLength={6}
                  autoComplete="new-password"
                  required
                />
              </label>
            )}
            <button className="btn primary" disabled={busy}>
              {busy
                ? "Please wait…"
                : recovery
                  ? "Save new password"
                  : mode === "forgot"
                    ? "Send reset link"
                    : mode === "sign-up"
                      ? "Create account"
                      : "Sign in"}
            </button>
          </form>
        )}
        {message && (
          <p role="status" className="auth-message">
            {message}
          </p>
        )}
        {!recovery && (
          <div className="auth-links">
            {mode === "sign-in" && (
              <button
                className="text-link"
                onClick={() => changeMode("forgot")}
              >
                Forgot password?
              </button>
            )}
            <button
              className="text-link"
              onClick={() =>
                changeMode(mode === "sign-in" ? "sign-up" : "sign-in")
              }
            >
              {mode === "sign-in" ? "Create an account" : "Back to sign in"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
