import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import { useClinicStore } from './clinicStore';

interface PatientDirectoryDialogProps {
  onClose: () => void;
  onBook: (patientId: string) => void;
}

export function PatientDirectoryDialog({
  onClose,
  onBook,
}: PatientDirectoryDialogProps) {
  const { patients, registerQuickPatient } = useClinicStore();
  const [search, setSearch] = useState('');
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');
  const query = search.trim().toLowerCase();
  const matches = patients.filter(
    (patient) =>
      !query ||
      `${patient.fullName} ${patient.phone} ${patient.id} ${patient.nationalId}`
        .toLowerCase()
        .includes(query),
  );

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = await registerQuickPatient({
      fullName: String(data.get('name') ?? '').trim(),
      phone: String(data.get('phone') ?? '').trim(),
      email: String(data.get('email') ?? '').trim(),
      dateOfBirth: String(data.get('dob') ?? ''),
      nationalId: String(data.get('nationalId') ?? '').trim(),
    });
    if (!result.ok) {
      setError(result.error ?? 'Unable to register patient.');
      return;
    }
    setError('');
    setRegistering(false);
    setSearch(result.patient?.fullName ?? '');
  }

  return (
    <ModalDialog
      open
      title={registering ? 'Register patient' : 'Patients'}
      onClose={onClose}
      footer={null}
      className="reception-directory-dialog"
    >
      {registering ? (
        <form className="hb-form-grid" onSubmit={register}>
          <div className="hb-two-col">
            <label className="hb-modal-field">
              Full name
              <input name="name" required />
            </label>
            <label className="hb-modal-field">
              Phone
              <input name="phone" type="tel" required />
            </label>
          </div>
          <div className="hb-two-col">
            <label className="hb-modal-field">
              Date of birth
              <input name="dob" type="date" required />
            </label>
            <label className="hb-modal-field">
              Omang / ID
              <input name="nationalId" />
            </label>
          </div>
          <label className="hb-modal-field">
            Email
            <input type="email" name="email" />
          </label>
          {error && (
            <p className="reception-error" role="alert">
              {error}
            </p>
          )}
          <div className="reception-dialog-actions">
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setRegistering(false)}
            >
              Back
            </button>
            <button type="submit" className="cal-btn-dark">
              Register
            </button>
          </div>
        </form>
      ) : (
        <div className="reception-detail-stack">
          <div className="reception-directory-toolbar">
            <input
              type="search"
              aria-label="Search patients"
              placeholder="Search patients"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <button
              type="button"
              className="cal-btn-dark"
              onClick={() => {
                setError('');
                setRegistering(true);
              }}
            >
              <Plus size={16} />
              Register
            </button>
          </div>
          <div className="reception-directory-list">
            {matches.length === 0 && (
              <p className="reception-empty">No patients found</p>
            )}
            {matches.map((patient) => (
              <article className="reception-directory-row" key={patient.id}>
                <div className="reception-person">
                  <ClinicalAvatar
                    portrait={patient.portrait}
                    initials={patient.initials}
                    name={patient.fullName}
                    size={38}
                  />
                  <div>
                    <strong>{patient.fullName}</strong>
                    <span>{patient.phone}</span>
                    <span>{patient.email || patient.id}</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="cal-btn-outline"
                  onClick={() => onBook(patient.id)}
                >
                  Book visit
                </button>
              </article>
            ))}
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
