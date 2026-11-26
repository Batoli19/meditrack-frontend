import { useState, type FormEvent } from "react";
import { api, message, useQuery, type Catalog } from "./api";

interface FollowUp {
  id: number;
  appointmentId: number;
  dueDate: string;
  task: string;
  status: string;
  patientName: string;
}

export function FollowUps() {
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const query = useQuery<{ followUps: FollowUp[] }>("/follow-ups", revision);
  async function complete(id: number) {
    setBusy(true);
    setError("");
    try {
      await api(`/follow-ups/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: "done" }),
      });
      setRevision((v) => v + 1);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Follow-up tasks</h2>
      {(error || query.error) && (
        <p className="error" role="alert">
          {error || query.error}
        </p>
      )}
      {!query.data && !query.error && <p role="status">Loading tasks…</p>}
      {query.data &&
        (query.data.followUps.length ? (
          <ul className="records">
            {query.data.followUps.map((f) => (
              <li key={f.id} className="record">
                <div className="record-main">
                  <strong>{f.task}</strong>
                  <small>
                    {f.patientName} · Due {f.dueDate.slice(0, 10)}
                  </small>
                </div>
                <span className="status">{f.status}</span>
                {f.status !== "done" && (
                  <button
                    disabled={busy}
                    className="secondary"
                    onClick={() => complete(f.id)}
                  >
                    Mark done
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">No follow-up tasks.</p>
        ))}
    </section>
  );
}

export function Manager() {
  const query = useQuery<{
    summary: { appointments: number; checkedIn: number; openFollowUps: number };
  }>("/manager/summary");
  if (query.error)
    return (
      <p role="alert" className="error">
        {query.error}
      </p>
    );
  if (!query.data) return <p role="status">Loading clinic summary…</p>;
  const { appointments, checkedIn, openFollowUps } = query.data.summary;
  return (
    <div className="metrics">
      {[
        ["Appointments", appointments],
        ["Checked in", checkedIn],
        ["Open follow-ups", openFollowUps],
      ].map(([label, value]) => (
        <section key={label} className="panel">
          <h2>{label}</h2>
          <strong>{value}</strong>
        </section>
      ))}
    </div>
  );
}

export function StaffAccounts({ catalog }: { catalog: Catalog }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("/admin/staff", {
        method: "POST",
        body: JSON.stringify({ ...fields, clinicId: Number(fields.clinicId) }),
      });
      form.reset();
      setNotice("Staff account created.");
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <h2>Create staff account</h2>
      <form className="narrow-form" onSubmit={create}>
        <label>
          Full name
          <input name="displayName" required />
        </label>
        <label>
          Staff email
          <input name="email" type="email" required />
        </label>
        <div className="two-fields">
          <label>
            Role
            <select name="role" aria-label="Role">
              <option value="receptionist">Receptionist</option>
              <option value="clinician">Clinician</option>
              <option value="manager">Clinic manager</option>
              <option value="admin">Administrator</option>
            </select>
          </label>
          <label>
            Clinic
            <select name="clinicId" aria-label="Clinic" required>
              {catalog.clinics.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Password
          <input
            name="password"
            type="password"
            minLength={12}
            autoComplete="new-password"
            required
          />
        </label>
        <small>Use at least 12 characters.</small>
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : "Create account"}
        </button>
      </form>
    </section>
  );
}
