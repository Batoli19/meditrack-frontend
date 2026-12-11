import { useRef, useState, type FormEvent } from 'react';
import { ModalDialog } from '../../components/ModalDialog';
import {
  useClinicStore,
  type ClinicAppointment,
  type ReminderLogEntry,
} from './clinicStore';

export interface ContactDraft {
  channel: ReminderLogEntry['channel'];
  patientId?: string;
  appointment?: ClinicAppointment;
}

interface ContactReviewDialogProps {
  draft: ContactDraft;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export function ContactReviewDialog({
  draft,
  onClose,
  onSaved,
}: ContactReviewDialogProps) {
  const { patients, logReminder } = useClinicStore();
  const [patientId, setPatientId] = useState(
    draft.appointment?.patientId ?? draft.patientId ?? '',
  );
  const [channel, setChannel] = useState(draft.channel);
  const [note, setNote] = useState(
    draft.appointment && draft.channel !== 'Call'
      ? `Appointment: ${draft.appointment.date}, ${draft.appointment.timeSlot}, ${draft.appointment.clinicName ?? ''}.`
      : '',
  );
  const [error, setError] = useState('');
  const saved = useRef(false);
  const patient = patients.find((item) => item.id === patientId);
  const destination = channel === 'Email' ? patient?.email : patient?.phone;
  const label = channel === 'SMS' ? 'SMS' : channel.toLowerCase();

  function confirm(event: FormEvent) {
    event.preventDefault();
    if (saved.current) return;
    if (!patient || !destination?.trim() || !note.trim()) {
      setError('Select a patient with contact details and add a note.');
      return;
    }
    saved.current = true;
    logReminder(draft.appointment?.id ?? '', channel, {
      patientName: patient.fullName,
      contactTarget: destination,
      subject: note.trim(),
    });
    onSaved(`${channel} logged for ${patient.fullName}.`);
    onClose();
  }

  return (
    <ModalDialog
      open
      title={`Log ${label}`}
      onClose={onClose}
      footer={null}
      className="reception-contact-dialog"
    >
      <form className="hb-form-grid" onSubmit={confirm}>
        <div className="hb-two-col">
          <label className="hb-modal-field">
            Patient
            <select
              required
              value={patientId}
              disabled={Boolean(draft.appointment || draft.patientId)}
              onChange={(event) => setPatientId(event.target.value)}
            >
              <option value="">Select patient</option>
              {patients.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="hb-modal-field">
            Method
            <select
              value={channel}
              onChange={(event) =>
                setChannel(event.target.value as ReminderLogEntry['channel'])
              }
            >
              <option value="Call">Call</option>
              <option value="SMS">SMS</option>
              <option value="Email">Email</option>
            </select>
          </label>
        </div>
        <div className="reception-contact-recipient">
          <span>{channel === 'Email' ? 'Email address' : 'Phone number'}</span>
          <strong>{destination || 'No contact details'}</strong>
        </div>
        <label className="hb-modal-field">
          {channel === 'Call' ? 'Call note' : 'Message'}
          <textarea
            required
            rows={4}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </label>
        {channel !== 'Call' && (
          <span className="reception-inline-status">
            Logging only · Delivery not connected
          </span>
        )}
        {error && (
          <p className="reception-error" role="alert">
            {error}
          </p>
        )}
        <div className="reception-dialog-actions">
          <button type="button" className="cal-btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            className="cal-btn-dark"
            disabled={!patient || !destination?.trim()}
          >
            Save {label} log
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}
