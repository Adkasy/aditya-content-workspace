import { useState } from "react";
import { Link2 } from "lucide-react";
import App from "../App.jsx";
import { cloudConfigured } from "../lib/supabase.js";

const TOKEN_KEY = "aditya-private-workspace-token";
const validToken = (value) => /^[A-Za-z0-9_-]{43}$/.test(value || "");

function tokenFrom(value) {
  const raw = value.trim();
  if (validToken(raw)) return raw;
  try {
    const url = new URL(raw);
    const token = new URLSearchParams(url.hash.slice(1)).get("workspace");
    return validToken(token) ? token : "";
  } catch {
    return "";
  }
}

function initialToken() {
  const fromLink = new URLSearchParams(window.location.hash.slice(1)).get("workspace");
  if (validToken(fromLink)) {
    window.localStorage.setItem(TOKEN_KEY, fromLink);
    window.history.replaceState({}, "", window.location.pathname + window.location.search);
    return fromLink;
  }
  const saved = window.localStorage.getItem(TOKEN_KEY);
  return validToken(saved) ? saved : "";
}

export default function WorkspaceGate() {
  const demo = new URLSearchParams(window.location.search).get("demo") === "1";
  const [token, setToken] = useState(() => demo ? "" : initialToken());
  const [error, setError] = useState("");

  if (demo) return <App key="demo" demo />;
  if (!cloudConfigured) {
    if (import.meta.env.PROD)
      return <div className="connect-page"><div className="connect-card"><h1>Cloud setup is incomplete</h1><p>Set the Supabase URL and publishable key in Vercel, then redeploy.</p></div></div>;
    return <App />;
  }
  if (token) return <App key={token} accessToken={token} />;

  return (
    <div className="connect-page">
      <div className="connect-card">
        <div className="connect-mark"><Link2 size={21} /></div>
        <p className="eyebrow">CONTENT WORKSPACE</p>
        <h1>Connect this device</h1>
        <p>Open your private workspace link once. This browser will remember it, so next time you can go straight to your workspace.</p>
        <form onSubmit={(event) => {
          event.preventDefault();
          const candidate = tokenFrom(new FormData(event.currentTarget).get("link") || "");
          if (!candidate) return setError("Paste the private workspace link from your other device.");
          window.localStorage.setItem(TOKEN_KEY, candidate);
          setToken(candidate);
        }}>
          <label className="field"><span>Private workspace link</span><input name="link" type="text" autoComplete="off" spellCheck="false" placeholder="Paste your link here" required /></label>
          <button className="btn primary">Open workspace</button>
        </form>
        {error && <p role="alert" className="connect-error">{error}</p>}
        <a className="demo-gate-link" href="/?demo=1">Explore the public demo</a>
      </div>
    </div>
  );
}
