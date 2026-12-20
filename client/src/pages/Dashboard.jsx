/**
 * pages/Dashboard.jsx
 * -----------------------------------------------------------------------------
 * Purpose: the whole tracker on one page.
 *
 *   - a summary of how many applications sit in each status (click one to filter)
 *   - a search box and a status filter
 *   - the list, with edit and delete on each row
 *   - the add form, opened from the button in the header
 *
 * Everything the page shows comes from two calls: /api/applications/summary for
 * the counts and /api/applications for the list.
 */

import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../api.js";
import { useAuth } from "../auth.jsx";
import ApplicationForm from "../components/ApplicationForm.jsx";
import StatusBadge, { STATUSES, STATUS_LABELS } from "../components/StatusBadge.jsx";

/** A date as "12 Dec 2026", which is easier to scan than 2026-12-12. */
function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function Dashboard() {
  const { user, signOut } = useAuth();

  const [applications, setApplications] = useState([]);
  const [summary, setSummary] = useState({ total: 0, byStatus: {} });
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  // Wait a moment after typing before searching, so each keystroke is not a request.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  /** Load the list and the counts together. */
  const load = useCallback(async () => {
    setError("");
    try {
      const query = new URLSearchParams();
      if (status !== "all") query.set("status", status);
      if (term) query.set("q", term);
      const [list, counts] = await Promise.all([
        api(`/api/applications?${query.toString()}`),
        api("/api/applications/summary"),
      ]);
      setApplications(list.items);
      setSummary(counts);
    } catch (apiError) {
      setError(apiError instanceof ApiError ? apiError.message : "Could not load your applications.");
    } finally {
      setLoading(false);
    }
  }, [status, term]);

  useEffect(() => {
    load();
  }, [load]);

  /** Say what just happened, then let the message fade. */
  function flash(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 4000);
  }

  async function addApplication(values) {
    await api("/api/applications", { method: "POST", body: values });
    setShowForm(false);
    flash("Application added.");
    await load();
  }

  async function updateApplication(id, values) {
    await api(`/api/applications/${id}`, { method: "PATCH", body: values });
    setEditing(null);
    flash("Application updated.");
    await load();
  }

  async function changeStatus(application, nextStatus) {
    try {
      await api(`/api/applications/${application.id}`, { method: "PATCH", body: { status: nextStatus } });
      flash(`Moved ${application.company} to ${STATUS_LABELS[nextStatus]}.`);
      await load();
    } catch (apiError) {
      setError(apiError.message);
    }
  }

  async function remove(application) {
    const sure = window.confirm(`Delete the ${application.role} application at ${application.company}?`);
    if (!sure) return;
    try {
      await api(`/api/applications/${application.id}`, { method: "DELETE" });
      flash("Application deleted.");
      await load();
    } catch (apiError) {
      setError(apiError.message);
    }
  }

  return (
    <div className="page">
      <header className="topbar">
        <div>
          <h1>JobTrack</h1>
          <p className="muted small">Signed in as {user?.fullName}</p>
        </div>
        <div className="topbar-actions">
          <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditing(null); }}>Add application</button>
          <button className="btn" onClick={signOut}>Sign out</button>
        </div>
      </header>

      {notice && <div role="status" className="notice">{notice}</div>}
      {error && <div role="alert" className="alert">{error}</div>}

      {/* Summary: one box per status. Clicking a box filters the list. */}
      <section className="summary" aria-label="Applications by status">
        <button
          className={`summary-card ${status === "all" ? "active" : ""}`}
          onClick={() => setStatus("all")}
        >
          <span className="summary-count">{summary.total}</span>
          <span className="summary-label">All applications</span>
        </button>
        {STATUSES.map((name) => (
          <button
            key={name}
            className={`summary-card ${status === name ? "active" : ""}`}
            onClick={() => setStatus(name)}
          >
            <span className="summary-count">{summary.byStatus?.[name] || 0}</span>
            <span className="summary-label">{STATUS_LABELS[name]}</span>
          </button>
        ))}
      </section>

      {showForm && (
        <ApplicationForm
          onSave={addApplication}
          onCancel={() => setShowForm(false)}
          submitLabel="Add application"
        />
      )}

      {editing && (
        <ApplicationForm
          initial={{
            company: editing.company,
            role: editing.role,
            location: editing.location || "",
            link: editing.link || "",
            appliedOn: editing.appliedOn,
            status: editing.status,
            notes: editing.notes || "",
          }}
          onSave={(values) => updateApplication(editing.id, values)}
          onCancel={() => setEditing(null)}
        />
      )}

      <section className="card">
        <div className="filters">
          <div>
            <label htmlFor="search">Search</label>
            <input
              id="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Company or role"
            />
          </div>
          <div>
            <label htmlFor="statusFilter">Status</label>
            <select id="statusFilter" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="all">All statuses</option>
              {STATUSES.map((name) => (
                <option key={name} value={name}>{STATUS_LABELS[name]}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <p className="muted">Loading your applications…</p>
        ) : applications.length === 0 ? (
          <div className="empty">
            <h2>{summary.total === 0 ? "No applications yet" : "Nothing matches this filter"}</h2>
            <p className="muted">
              {summary.total === 0
                ? "Add the first job you applied to and it appears here."
                : "Try a different status, or clear the search box."}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Company</th>
                  <th>Role</th>
                  <th>Location</th>
                  <th>Applied</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={application.id}>
                    <td className="strong">
                      {application.company}
                      {application.link && (
                        <>
                          {" "}
                          <a href={application.link} target="_blank" rel="noreferrer" className="small">link</a>
                        </>
                      )}
                    </td>
                    <td>{application.role}</td>
                    <td>{application.location || "—"}</td>
                    <td className="nowrap">{formatDate(application.appliedOn)}</td>
                    <td>
                      <select
                        aria-label={`Status for ${application.company}`}
                        className="status-select"
                        value={application.status}
                        onChange={(event) => changeStatus(application, event.target.value)}
                      >
                        {STATUSES.map((name) => (
                          <option key={name} value={name}>{STATUS_LABELS[name]}</option>
                        ))}
                      </select>
                      <StatusBadge status={application.status} />
                    </td>
                    <td className="notes">{application.notes || "—"}</td>
                    <td className="right nowrap">
                      <button className="btn btn-small" onClick={() => { setEditing(application); setShowForm(false); }}>Edit</button>{" "}
                      <button className="btn btn-small btn-danger" onClick={() => remove(application)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="muted small">
        JobTrack stores your applications in MongoDB and keeps them private to your account.
      </footer>
    </div>
  );
}
