import { useState } from "react";
import {
  ApiError,
  api,
  clinicDay,
  clock,
  dayLabel,
  message,
  params,
  useQuery,
  type Appointment,
  type Catalog,
  type Slot,
  type User,
} from "./api";

export function Booking({
  catalog,
  onMyVisits,
}: {
  catalog: Catalog;
  onMyVisits: () => void;
}) {
  const [clinicId, setClinicId] = useState(catalog.clinics[0]?.id);
  const directTypes = catalog.appointmentTypes.filter(
    (type) => !type.requiresApproval,
  );
  const [typeId, setTypeId] = useState(directTypes[0]?.id);
  const clinic = catalog.clinics.find((item) => item.id === clinicId);
  const [date, setDate] = useState(() => clinicDay(clinic?.timezone));
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [saved, setSaved] = useState<Appointment>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const query = useQuery<{ slots: Slot[]; nextAvailableDate: string | null }>(
    clinicId && typeId && date
      ? `/availability?${params({ clinicId, appointmentTypeId: typeId, date })}`
      : null,
    revision,
  );
  const slot = query.data?.slots.find((item) => item.id === selected);

  function clear() {
    setError("");
    setSelected(null);
  }
  async function book() {
    if (!slot || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ appointment: Appointment }>("/appointments", {
        method: "POST",
        body: JSON.stringify({ slotId: slot.id }),
      });
      setSaved(result.appointment);
    } catch (err) {
      setError(message(err));
      if (err instanceof ApiError && err.status === 409) {
        setSelected(null);
        setRevision((value) => value + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  if (saved)
    return (
      <section className="panel confirmation" aria-live="polite">
        <span className="status">Confirmed</span>
        <h2>Your appointment is booked</h2>
        <p>
          {saved.appointmentTypeName} with {saved.clinicianName}
        </p>
        <dl>
          <dt>When</dt>
          <dd>
            {dayLabel(saved.startsAt, clinic?.timezone)} ·{" "}
            {clock(saved.startsAt, clinic?.timezone)}
          </dd>
          <dt>Where</dt>
          <dd>{saved.clinicName}</dd>
        </dl>
        <button className="primary" onClick={onMyVisits}>
          View my appointments
        </button>
      </section>
    );

  return (
    <>
      <section className="panel">
        <h2>Find a time</h2>
        <div className="filters">
          <label>
            Clinic
            <select
              aria-label="Clinic"
              disabled={busy}
              value={clinicId ?? ""}
              onChange={(e) => {
                setClinicId(Number(e.target.value));
                clear();
              }}
            >
              {catalog.clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Appointment type
            <select
              aria-label="Appointment type"
              disabled={busy}
              value={typeId ?? ""}
              onChange={(e) => {
                setTypeId(Number(e.target.value));
                clear();
              }}
            >
              {directTypes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input
              type="date"
              disabled={busy}
              value={date}
              min={clinicDay(clinic?.timezone)}
              onChange={(e) => {
                setDate(e.target.value);
                clear();
              }}
              required
            />
          </label>
        </div>
      </section>
      <section className="panel">
        <h2>Available appointments</h2>
        {clinic && <p className="subtle">Times shown in {clinic.timezone}.</p>}
        {query.error && (
          <p role="alert" className="error">
            {query.error}
          </p>
        )}
        {!clinicId || !typeId ? (
          <p>No bookable clinic or appointment type is available.</p>
        ) : !date ? (
          <p>Select a date.</p>
        ) : !query.data && !query.error ? (
          <p role="status">Checking availability…</p>
        ) : null}
        {query.data &&
          (query.data.slots.length ? (
            <fieldset className="slots">
              <legend className="sr-only">Choose a time and clinician</legend>
              {query.data.slots.map((s) => (
                <label className="slot" key={s.id}>
                  <input
                    type="radio"
                    name="slot"
                    checked={s.id === selected}
                    disabled={busy}
                    onChange={() => {
                      setSelected(s.id);
                      setError("");
                    }}
                  />
                  <span>
                    <strong>
                      {clock(s.startsAt, clinic?.timezone)} –{" "}
                      {clock(s.endsAt, clinic?.timezone)}
                    </strong>
                    <small>{s.clinicianName}</small>
                  </span>
                </label>
              ))}
            </fieldset>
          ) : (
            <p>
              No open slots on this date.{" "}
              {query.data.nextAvailableDate && (
                <button
                  className="text-button"
                  onClick={() => {
                    setDate(query.data!.nextAvailableDate!);
                    clear();
                  }}
                >
                  Show next available date · {query.data.nextAvailableDate}
                </button>
              )}
            </p>
          ))}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {slot && (
          <div className="action-row">
            <span>
              {dayLabel(slot.startsAt, clinic?.timezone)} ·{" "}
              {clock(slot.startsAt, clinic?.timezone)}
            </span>
            <button className="primary" disabled={busy} onClick={book}>
              {busy ? "Booking…" : "Confirm booking"}
            </button>
          </div>
        )}
      </section>
    </>
  );
}

export function Schedule({ catalog, user }: { catalog: Catalog; user: User }) {
  const clinic = catalog.clinics.find((c) => c.id === user.clinicId);
  const [date, setDate] = useState(() => clinicDay(clinic?.timezone));
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [follow, setFollow] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const patient = user.role === "patient";
  const path = patient
    ? "/me/appointments"
    : !date
      ? null
      : user.role === "receptionist"
        ? clinic
          ? `/reception/schedule?${params({ clinicId: clinic.id, date })}`
          : null
        : `/clinician/schedule?${params({ date })}`;
  const query = useQuery<{ appointments: Appointment[] }>(path, revision);

  async function change(path: string, method: string, body?: object) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api(path, { method, ...(body && { body: JSON.stringify(body) }) });
      setNotice(body ? "Follow-up added." : "Patient checked in.");
      setFollow(null);
      setRevision((v) => v + 1);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel">
      <div className="section-head">
        <h2>{patient ? "Your visits" : clinic?.name || "Appointment list"}</h2>
        {!patient && (
          <label>
            Schedule date
            <input
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setFollow(null);
                setError("");
                setNotice("");
              }}
              required
            />
          </label>
        )}
        <button
          className="secondary"
          disabled={busy || !path}
          onClick={() => setRevision((v) => v + 1)}
        >
          Refresh
        </button>
      </div>
      {(query.error || error) && (
        <p className="error" role="alert">
          {query.error || error}
        </p>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {!path ? (
        <p>
          Select a date and ensure your staff account has a clinic assigned.
        </p>
      ) : (
        !query.data &&
        !query.error && <p role="status">Loading appointments…</p>
      )}
      {query.data &&
        (query.data.appointments.length === 0 ? (
          <div className="empty">
            {patient
              ? "You have no appointments yet."
              : "No appointments scheduled for this date."}
          </div>
        ) : (
          <ul className="records">
            {query.data.appointments.map((a) => {
              const zone = catalog.clinics.find(
                (c) => c.id === a.clinicId,
              )?.timezone;
              return (
                <li key={a.id}>
                  <div className="record">
                    <div className="record-time">
                      <strong>{clock(a.startsAt, zone)}</strong>
                      <small>{dayLabel(a.startsAt, zone)}</small>
                    </div>
                    <div className="record-main">
                      <strong>
                        {patient
                          ? a.appointmentTypeName
                          : a.patientName || "Appointment"}
                      </strong>
                      <small>
                        {a.clinicianName} · {a.clinicName}
                      </small>
                    </div>
                    <span className="status">
                      {a.status.replace(/_/g, " ")}
                    </span>
                    {user.role === "receptionist" && a.status === "booked" && (
                      <button
                        className="secondary"
                        disabled={busy}
                        onClick={() =>
                          change(
                            `/reception/appointments/${a.id}/check-in`,
                            "PATCH",
                          )
                        }
                      >
                        Check in
                      </button>
                    )}
                    {user.role === "clinician" && a.status === "checked_in" && (
                      <button
                        className="secondary"
                        onClick={() => setFollow(a.id)}
                      >
                        Add follow-up
                      </button>
                    )}
                  </div>
                  {follow === a.id && (
                    <form
                      className="follow-form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void change(
                          `/appointments/${a.id}/follow-ups`,
                          "POST",
                          Object.fromEntries(new FormData(e.currentTarget)),
                        );
                      }}
                    >
                      <label>
                        Follow-up task
                        <input name="task" required />
                      </label>
                      <label>
                        Due date
                        <input type="date" name="dueDate" required />
                      </label>
                      <div className="actions">
                        <button className="primary" disabled={busy}>
                          Save follow-up
                        </button>
                        <button
                          type="button"
                          className="secondary"
                          onClick={() => setFollow(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        ))}
    </section>
  );
}
