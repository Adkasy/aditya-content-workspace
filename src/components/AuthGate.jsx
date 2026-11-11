import { useEffect, useState } from "react";
import { supabase, cloudConfigured } from "../lib/supabase.js";
import App from "../App.jsx";
import { Eye, EyeOff } from "lucide-react";

export default function AuthGate() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(cloudConfigured);
  const [mode, setMode] = useState("sign-in");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data, error }) => {
      if (error && error.name !== "AuthSessionMissingError") setMessage(error.message);
      setUser(data.user ?? null);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!cloudConfigured) {
    if (import.meta.env.PROD)
      return <div className="auth-page"><div className="auth-card"><h1>Cloud setup is incomplete</h1><p>Set the Supabase URL and publishable key in Vercel, then redeploy.</p></div></div>;
    return <App />;
  }
  if (loading) return <div className="auth-page">Opening workspace…</div>;
  if (user) return <App key={user.id} cloudUser={user} />;

  async function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    setBusy(true);
    setMessage("");
    const result = mode === "sign-in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (result.error) setMessage(result.error.message);
    else if (mode === "sign-up" && !result.data.session)
      setMessage("Check your email to confirm your account, then sign in.");
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-mark">✦</div>
        <p className="eyebrow">CONTENT WORKSPACE</p>
        <h1>{mode === "sign-in" ? "Welcome back" : "Create your workspace"}</h1>
        <p>Your ideas, plans, and scripts stay in sync across your devices.</p>
        <form onSubmit={submit}>
          <label className="field"><span>Email</span><input name="email" type="email" autoComplete="email" required /></label>
          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <div className="password-field">
              <input id="auth-password" name="password" type={showPassword ? "text" : "password"} minLength={6} autoComplete={mode === "sign-in" ? "current-password" : "new-password"} required />
              <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button className="btn primary" disabled={busy}>{busy ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account"}</button>
        </form>
        {message && <p role="status" className="auth-message">{message}</p>}
        <button className="text-link" onClick={() => { setMode(mode === "sign-in" ? "sign-up" : "sign-in"); setMessage(""); }}>
          {mode === "sign-in" ? "Create an account" : "Already have an account? Sign in"}
        </button>
      </div>
    </div>
  );
}
