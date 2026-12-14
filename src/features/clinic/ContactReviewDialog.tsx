import { useState, type FormEvent } from 'react';
import { ModalDialog } from '../../components/ModalDialog';
import { useClinicStore, type ClinicAppointment } from './clinicStore';

export interface ContactDraft {
  channel: 'Email' | 'Call';
  patientId?: string;
  appointment?: ClinicAppointment;
}
interface Props {
  draft: ContactDraft;
  onClose: () => void;
  onSaved: (message: string) => void;
}
export function ContactReviewDialog({ draft, onClose, onSaved }: Props) {
  const { patients, appointments, logReminder, mailEnabled } = useClinicStore();
  const [patientId, pick] = useState(
    draft.appointment?.patientId ?? draft.patientId ?? '',
  );
  const [visit, select] = useState(draft.appointment?.id ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const patient = patients.find((p) => p.id === patientId);
  const email = draft.channel === 'Email';
  const choices = appointments.filter(
    (a) => a.patientId === patientId && (!email || a.status === 'Scheduled'),
  );
  const appointment = choices.find((a) => a.id === visit);
  const target = email ? patient?.email : patient?.phone;
  const unavailable = email && (!mailEnabled || !patient?.emailRemindersEnabled);
  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!appointment || !target || unavailable || busy) return;
    setBusy(true);
    const result = await logReminder(appointment.id, draft.channel);
    setBusy(false);
    if (!result.ok) {
      setError(result.error ?? 'Try again.');
      return;
    }
    onSaved(email ? 'Email queued.' : 'Call logged.');
    onClose();
  }
  return (
    <ModalDialog
      open
      title={email ? 'Send appointment reminder?' : 'Log call?'}
      onClose={onClose}
      footer={null}
      className="reception-contact-dialog"
    >
      <form className="hb-form-grid" onSubmit={confirm}>
        <label className="hb-modal-field">
          Patient
          <select
            required
            value={patientId}
            disabled={Boolean(draft.appointment || draft.patientId)}
            onChange={(e) => {
              pick(e.target.value);
              select('');
            }}
          >
            <option value="">Select patient</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}
              </option>
            ))}
          </select>
        </label>
        <label className="hb-modal-field">
          Appointment
          <select
            required
            value={appointment?.id ?? ''}
            disabled={Boolean(draft.appointment)}
            onChange={(e) => select(e.target.value)}
          >
            <option value="">
              {choices.length ? 'Select appointment' : 'No eligible appointments'}
            </option>
            {choices.map((a) => (
              <option key={a.id} value={a.id}>
                {a.date} · {a.timeSlot}
              </option>
            ))}
          </select>
        </label>
        <strong>{target}</strong>
        {unavailable && (
          <p role="status">{mailEnabled ? 'Email reminders off' : 'Email unavailable'}</p>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="reception-dialog-actions">
          <button type="button" className="cal-btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="cal-btn-dark"
            disabled={busy || !appointment || !target || unavailable}
          >
            {email ? 'Send reminder' : 'Log call'}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
