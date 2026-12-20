/**
 * pages/Login.jsx
 * -----------------------------------------------------------------------------
 * Purpose: sign in. Two fields, one button, and the demo login written down so a
 * reviewer can try the app without registering.
 */

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      navigate("/");
    } catch (apiError) {
      setError(apiError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="centered">
      <form className="card auth-card" onSubmit={submit}>
        <h1>JobTrack</h1>
        <p className="muted">Sign in to see your applications.</p>

        {error && <div role="alert" className="alert">{error}</div>}

        <label htmlFor="email">Email</label>
        <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label htmlFor="password">Password</label>
        <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />

        <button className="btn btn-primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>

        <p className="muted small">
          No account yet? <Link to="/register">Create one</Link>
        </p>
        <p className="muted small demo">
          Demo login: <strong>demo@jobtrack.demo</strong> / <strong>Demo1234</strong>
        </p>
      </form>
    </div>
  );
}
