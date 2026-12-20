/**
 * components/ApplicationForm.jsx
 * -----------------------------------------------------------------------------
 * Purpose: the one form used both to add an application and to edit one.
 *
 * The parent owns what happens on save (a POST or a PATCH), so the form only
 * collects values, checks them lightly in the browser, and shows the server's
 * field messages when it says no.
 */

import { useState } from "react";
import { STATUSES, STATUS_LABELS } from "./StatusBadge.jsx";

const emptyForm = {
  company: "",
  role: "",
  location: "",
  link: "",
  appliedOn: new Date().toISOString().slice(0, 10),
  status: "applied",
  notes: "",
};

export default function ApplicationForm({ initial, onSave, onCancel, submitLabel = "Save application" }) {
  const [form, setForm] = useState(() => ({ ...emptyForm, ...(initial || {}) }));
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
      await onSave({
        company: form.company.trim(),
        role: form.role.trim(),
        location: form.location.trim() || null,
        link: form.link.trim() || null,
        appliedOn: form.appliedOn,
        status: form.status,
        notes: form.notes.trim() || null,
      });
    } catch (apiError) {
      setError(apiError.message);
      setFields(apiError.fields || {});
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card form" onSubmit={submit}>
      <h2>{initial ? "Edit application" : "Add an application"}</h2>

      {error && <div role="alert" className="alert">{error}</div>}

      <div className="grid">
        <div>
          <label htmlFor="company">Company</label>
          <input id="company" value={form.company} onChange={set("company")} required />
          {fields.company && <p className="field-error">{fields.company}</p>}
        </div>

        <div>
          <label htmlFor="role">Role</label>
          <input id="role" value={form.role} onChange={set("role")} required />
          {fields.role && <p className="field-error">{fields.role}</p>}
        </div>

        <div>
          <label htmlFor="location">Location (optional)</label>
          <input id="location" value={form.location} onChange={set("location")} placeholder="Hyderabad, or Remote" />
        </div>

        <div>
          <label htmlFor="link">Job link (optional)</label>
          <input id="link" value={form.link} onChange={set("link")} placeholder="example.com/jobs/123" />
          {fields.link && <p className="field-error">{fields.link}</p>}
        </div>

        <div>
          <label htmlFor="appliedOn">Date applied</label>
          <input id="appliedOn" type="date" value={form.appliedOn} onChange={set("appliedOn")} required />
          {fields.appliedOn && <p className="field-error">{fields.appliedOn}</p>}
        </div>

        <div>
          <label htmlFor="status">Status</label>
          <select id="status" value={form.status} onChange={set("status")}>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{STATUS_LABELS[status]}</option>
            ))}
          </select>
        </div>
      </div>

      <label htmlFor="notes">Notes (optional)</label>
      <textarea id="notes" rows={3} value={form.notes} onChange={set("notes")} placeholder="Recruiter name, interview rounds, anything worth remembering" />

      <div className="actions">
        <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel} disabled={busy}>Cancel</button>}
      </div>
    </form>
  );
}
