/**
 * pages/Register.jsx
 * -----------------------------------------------------------------------------
 * Purpose: create an account. Signing up also signs the person in, so they land
 * straight on their (empty) list.
 */

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function Register() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError("");
    setFields({});
    setBusy(true);
    try {
      await signUp(form.fullName.trim(), form.email.trim(), form.password);
      navigate("/");
    } catch (apiError) {
      setError(apiError.message);
      setFields(apiError.fields || {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="centered">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Create your account</h1>
        <p className="muted">Your applications are private to this account.</p>

        {error && <div role="alert" className="alert">{error}</div>}

        <label htmlFor="fullName">Full name</label>
        <input id="fullName" value={form.fullName} onChange={set("fullName")} autoComplete="name" required />
        {fields.fullName && <p className="field-error">{fields.fullName}</p>}

        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={form.email} onChange={set("email")} autoComplete="email" required />
        {fields.email && <p className="field-error">{fields.email}</p>}

        <label htmlFor="password">Password</label>
        <input id="password" type="password" value={form.password} onChange={set("password")} autoComplete="new-password" required />
        {fields.password ? <p className="field-error">{fields.password}</p> : <p className="hint">At least 8 characters, with a letter and a number.</p>}

        <button className="btn btn-primary" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>

        <p className="muted small">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
