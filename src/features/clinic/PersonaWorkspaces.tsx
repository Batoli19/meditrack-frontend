import { useState, type FormEvent } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Baby,
  Bone,
  Brain,
  Calendar,
  CalendarCheck,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Download,
  FileText,
  HeartPulse,
  Lock,
  Mail,
  MessageSquare,
  MoreHorizontal,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Stethoscope,
  Ticket,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { BookingTransitionOverlay } from '../../components/BookingTransitionOverlay';
import { ClinicalAvatar } from '../../components/ClinicalAvatar';
import { ModalDialog } from '../../components/ModalDialog';
import { WorkspaceShell } from '../../components/WorkspaceShell';
import { useAuth } from '../auth/AuthContext';
import { DEMO_USERS } from '../auth/authTypes';
import { ScheduleCalendarSection } from './ScheduleCalendarSection';
import {
  ACTIVE_WEEK_DATES,
  CLINICS,
  CLINIC_TIME_SLOTS,
  TODAY_ISO,
  useClinicStore,
  type ClinicAppointment,
  type ClinicalRecordEntry,
  type FollowUpTask,
  type StaffAccount,
  type TimeSlot,
} from './clinicStore';

/* =========================================================
   1. RECEPTION WORKSPACE (/reception)
      Exact AI Manager Calendar & Booking + Real-Time Directory Outreach
      (People Contacted, Emails Sent, Follow-Ups, Pending Requests)
   ========================================================= */
export function ReceptionWorkspace() {
  const {
    doctors,
    patients,
    appointments,
    followUps,
    reminderLogs,
    updateAppointmentStatus,
    approveRequest,
    toggleFollowUp,
    logReminder,
  } = useClinicStore();

  const [view, setView] = useState('schedule');
  const [search, setSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [customMsg, setCustomMsg] = useState('');
  const [liveToast, setLiveToast] = useState<string | null>(null);

  const pendingQueue = appointments.filter((a) => a.status === 'Pending');
  const selectedPatient =
    patients.find((p) => p.id === selectedPatientId) ?? patients[0];

  const dirPatients = patients.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q)
    );
  });

  const contactedLogs = reminderLogs.filter(
    (r) => r.channel === 'Call' || r.channel === 'SMS',
  );
  const emailLogs = reminderLogs.filter((r) => r.channel === 'Email');

  function sendLiveOutreach(channel: 'Call' | 'SMS' | 'Email') {
    if (!selectedPatient) return;
    const patApt = appointments.find((a) => a.patientId === selectedPatient.id);
    const subjectText =
      customMsg.trim() ||
      (channel === 'Email'
        ? `Appointment confirmation & clinic details for ${selectedPatient.fullName}`
        : channel === 'SMS'
          ? `SMS reminder sent to ${selectedPatient.phone}`
          : `Reception follow-up call completed with ${selectedPatient.fullName}`);

    logReminder(patApt?.id ?? 'APT-LIVE', channel, {
      patientName: selectedPatient.fullName,
      contactTarget: channel === 'Email' ? selectedPatient.email : selectedPatient.phone,
      subject: subjectText,
    });
    setCustomMsg('');
    setLiveToast(`${channel} logged for ${selectedPatient.fullName} in real time.`);
  }

  return (
    <WorkspaceShell
      role="reception"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search schedule, patients, or outreach..."
      pendingCount={pendingQueue.length}
    >
      {view === 'schedule' && (
        <ScheduleCalendarSection
          role="reception"
          defaultAxis="weekdays"
          searchQuery={search}
        />
      )}

      {/* Real-Time Listing Directory + Live Outreach Panel (Exact Reference 2) */}
      {(view === 'contacted' || view === 'emails' || view === 'appointments') && selectedPatient && (
        <div className="dir-page">
          <div className="dir-header">
            <h1>
              {view === 'contacted'
                ? 'People Contacted'
                : view === 'emails'
                  ? 'Emails Sent'
                  : 'Patient Appointments'}
            </h1>
            <button
              type="button"
              className="cal-btn-dark"
              onClick={() => setView('schedule')}
            >
              <Calendar size={14} />
              <span>Open Calendar</span>
            </button>
          </div>

          {liveToast && (
            <div className="cal-toast">
              <span>{liveToast}</span>
              <button type="button" onClick={() => setLiveToast(null)}>
                Dismiss
              </button>
            </div>
          )}

          <div className="dir-split">
            {/* Left Clean White Listing Directory (Exact Property Listings Card Style) */}
            <aside className="dir-list-panel">
              <div className="dir-list-head">
                <strong>Patient Directory</strong>
                <span>{dirPatients.length}</span>
              </div>
              <div className="dir-list-search">
                <Search size={13} />
                <input
                  type="search"
                  placeholder="Search patient..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="dir-cards">
                {dirPatients.map((p) => {
                  const pLogs = reminderLogs.filter((r) => r.patientName === p.fullName);
                  const pApts = appointments.filter((a) => a.patientId === p.id);
                  const isSelected = p.id === selectedPatient.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`dir-card ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => setSelectedPatientId(p.id)}
                    >
                      <ClinicalAvatar
                        portrait={p.portrait}
                        initials={p.initials}
                        name={p.fullName}
                        size={32}
                      />
                      <div className="dir-card__info">
                        <strong>{p.fullName}</strong>
                        <span>{p.phone}</span>
                        <div className="dir-card__counts">
                          <span>{pApts.length} visits</span>
                          <span>{pLogs.length} messages</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Real-Time Timeline & Instant Call / SMS / Email Composer */}
            <section className="dir-detail-panel">
              <div className="dir-detail-head">
                <div className="dir-detail-id">
                  <ClinicalAvatar
                    portrait={selectedPatient.portrait}
                    initials={selectedPatient.initials}
                    name={selectedPatient.fullName}
                    size={42}
                  />
                  <div>
                    <h2>{selectedPatient.fullName}</h2>
                    <span>
                      {selectedPatient.phone} · {selectedPatient.email} · {selectedPatient.id}
                    </span>
                  </div>
                </div>
                <span className="dir-live-tag">Real-Time Sync</span>
              </div>

              {/* Instant Real-Time Call / SMS / Email Bar */}
              <div className="dir-composer">
                <input
                  type="text"
                  placeholder={`Write a message or call note for ${selectedPatient.fullName}...`}
                  value={customMsg}
                  onChange={(e) => setCustomMsg(e.target.value)}
                />
                <div className="dir-composer-btns">
                  <button
                    type="button"
                    className="cal-btn-outline"
                    onClick={() => sendLiveOutreach('Call')}
                  >
                    <Phone size={13} /> Log Call
                  </button>
                  <button
                    type="button"
                    className="cal-btn-outline"
                    onClick={() => sendLiveOutreach('SMS')}
                  >
                    <MessageSquare size={13} /> Send SMS
                  </button>
                  <button
                    type="button"
                    className="cal-btn-dark"
                    onClick={() => sendLiveOutreach('Email')}
                  >
                    <Mail size={13} /> Send Email
                  </button>
                </div>
              </div>

              {/* Filtered Live Feed */}
              <div className="dir-feed">
                <div className="dir-feed-title">
                  {view === 'contacted'
                    ? `Calls & SMS Sent (${contactedLogs.length})`
                    : view === 'emails'
                      ? `Emails Dispatched (${emailLogs.length})`
                      : `Scheduled Visits for ${selectedPatient.fullName}`}
                </div>

                {view === 'appointments' ? (
                  appointments
                    .filter((a) => a.patientId === selectedPatient.id)
                    .map((apt) => {
                      const doc = doctors.find((d) => d.id === apt.doctorId);
                      return (
                        <div key={apt.id} className="dir-feed-row">
                          <div>
                            <strong>{apt.visitType}</strong>
                            <span>
                              {doc?.name ?? 'Clinician'} · {apt.date} at {apt.timeSlot}
                            </span>
                          </div>
                          <div className="dir-feed-right">
                            <span className="dir-status-txt">{apt.status}</span>
                            {apt.status === 'Scheduled' && (
                              <button
                                type="button"
                                className="cal-btn-outline"
                                onClick={() => updateAppointmentStatus(apt.id, 'Checked In')}
                              >
                                Check In
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                ) : (
                  (view === 'contacted' ? contactedLogs : emailLogs).map((item) => (
                    <div key={item.id} className="dir-feed-row">
                      <div>
                        <strong>
                          {item.patientName} · {item.channel}
                        </strong>
                        <span>{item.subject}</span>
                      </div>
                      <div className="dir-feed-right">
                        <span className="dir-status-txt">{item.status}</span>
                        <span className="dir-time">{item.sentAt}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Pending Requests View (Wireframe 08) */}
      {view === 'requests' && (
        <div className="dir-page">
          <div className="dir-header">
            <h1>Pending Requests ({pendingQueue.length})</h1>
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setView('schedule')}
            >
              Back to Calendar
            </button>
          </div>

          <div className="dir-card-stack">
            {pendingQueue.length === 0 ? (
              <div className="clean-card">
                <p className="mc2-empty">No pending requests awaiting confirmation.</p>
              </div>
            ) : (
              pendingQueue.map((req) => {
                const doc = doctors.find((d) => d.id === req.doctorId);
                return (
                  <div key={req.id} className="clean-card dir-req-item">
                    <div>
                      <strong>{req.patientName}</strong>
                      <p>
                        {req.visitType} · Preferred {req.date} at {req.timeSlot} ·{' '}
                        {doc?.name ?? 'Any Clinician'}
                      </p>
                    </div>
                    <div className="dir-composer-btns">
                      <button
                        type="button"
                        className="cal-btn-outline"
                        onClick={() => updateAppointmentStatus(req.id, 'Cancelled', 'Declined')}
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        className="cal-btn-dark"
                        onClick={() => {
                          const res = approveRequest(req.id);
                          setLiveToast(
                            res.ok
                              ? `Confirmed ${req.patientName}'s slot.`
                              : res.error ?? 'Slot conflict.',
                          );
                        }}
                      >
                        Approve Slot
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Follow-Ups View (US11 / Wireframe 12) */}
      {view === 'followups' && (
        <div className="dir-page">
          <div className="dir-header">
            <h1>Follow-Up Actions</h1>
            <button
              type="button"
              className="cal-btn-dark"
              onClick={() => setView('schedule')}
            >
              Book Review Slot
            </button>
          </div>

          <div className="clean-card">
            <div className="dir-feed">
              {followUps.map((f) => (
                <div key={f.id} className="dir-feed-row">
                  <div>
                    <strong>{f.patientName}</strong>
                    <span>
                      {f.actionSummary} · From {f.doctorName} · Due {f.dueDate}
                    </span>
                  </div>
                  <div className="dir-feed-right">
                    <span className="dir-status-txt">{f.completed ? 'Done' : 'Open'}</span>
                    <button
                      type="button"
                      className="cal-btn-outline"
                      onClick={() => toggleFollowUp(f.id)}
                    >
                      <Check size={13} /> {f.completed ? 'Reopen' : 'Mark Done'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}

/* =========================================================
   2. CLINICIAN WORKSPACE (/clinician)
      Calm, Spacious Schedule + Uncrowded Patient Cases Directory
   ========================================================= */
export function ClinicianWorkspace() {
  const { user } = useAuth();
  const {
    patients,
    appointments,
    followUps,
    clinicalRecords,
    addClinicalRecord,
    addFollowUp,
    toggleFollowUp,
  } = useClinicStore();
  const [view, setView] = useState('schedule');
  const [search, setSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string>(
    patients[0]?.id ?? 'PT-2026-001',
  );
  const [caseTab, setCaseTab] = useState<'overview' | 'records' | 'followups'>('overview');

  const [recCategory, setRecCategory] = useState<ClinicalRecordEntry['category']>('Diagnosis');
  const [recContent, setRecContent] = useState('');

  const [fuOpen, setFuOpen] = useState(false);
  const [fuType, setFuType] = useState<NonNullable<FollowUpTask['followUpType']>>('Review visit');
  const [fuSummary, setFuSummary] = useState('');
  const [fuDue, setFuDue] = useState('2026-11-04');
  const [fuOwner, setFuOwner] = useState('Sarah Molefe · Reception');

  const activeUser = user?.role === 'clinician' ? user : DEMO_USERS.clinician;

  const filteredPatients = patients.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return p.fullName.toLowerCase().includes(q) || p.roomCode.toLowerCase().includes(q);
  });

  const activePatient =
    patients.find((p) => p.id === selectedPatientId) ?? patients[0];
  const patientRecords = clinicalRecords.filter((r) => r.patientId === activePatient?.id);
  const patientFollowUps = followUps.filter((f) => f.patientId === activePatient?.id);
  const patientVisits = appointments.filter((a) => a.patientId === activePatient?.id);

  function handleAddRecord(e: FormEvent) {
    e.preventDefault();
    if (!recContent.trim() || !activePatient) return;
    addClinicalRecord(activePatient.id, activeUser.fullName, recCategory, recContent);
    setRecContent('');
  }

  function handleSaveFollowUp(e: FormEvent) {
    e.preventDefault();
    if (!fuSummary.trim() || !activePatient) return;
    addFollowUp(activePatient.id, activeUser.fullName, 'Cardiology', fuSummary, fuDue, {
      followUpType: fuType,
      assignedTo: fuOwner,
      requiresAppointment: true,
    });
    setFuSummary('');
    setFuOpen(false);
    setCaseTab('followups');
  }

  return (
    <WorkspaceShell
      role="clinician"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search your schedule or patients..."
    >
      {view === 'schedule' && (
        <ScheduleCalendarSection
          role="clinician"
          defaultAxis="weekdays"
          searchQuery={search}
        />
      )}

      {view === 'cases' && activePatient && (
        <div className="dir-page">
          <div className="dir-header">
            <h1>Patient Cases</h1>
            <button
              type="button"
              className="cal-btn-dark"
              onClick={() => setFuOpen(true)}
            >
              <Plus size={14} /> Add Follow-Up
            </button>
          </div>

          <div className="dir-split">
            <aside className="dir-list-panel">
              <div className="dir-list-head">
                <strong>Assigned Patients</strong>
                <span>{filteredPatients.length}</span>
              </div>
              <div className="dir-cards">
                {filteredPatients.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`dir-card ${p.id === activePatient.id ? 'is-selected' : ''}`}
                    onClick={() => setSelectedPatientId(p.id)}
                  >
                    <ClinicalAvatar
                      portrait={p.portrait}
                      initials={p.initials}
                      name={p.fullName}
                      size={32}
                    />
                    <div className="dir-card__info">
                      <strong>{p.fullName}</strong>
                      <span>
                        {p.roomCode} · {p.age} yrs
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <section className="dir-detail-panel">
              <div className="dir-detail-head">
                <div className="dir-detail-id">
                  <ClinicalAvatar
                    portrait={activePatient.portrait}
                    initials={activePatient.initials}
                    name={activePatient.fullName}
                    size={42}
                  />
                  <div>
                    <h2>{activePatient.fullName}</h2>
                    <span>
                      {activePatient.id} · DOB {activePatient.dateOfBirth} · {activePatient.phone}
                    </span>
                  </div>
                </div>
                <span className="dir-live-tag">
                  <Lock size={11} /> Clinician Only
                </span>
              </div>

              <div className="mc2-tabs-row" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={caseTab === 'overview'}
                  className={caseTab === 'overview' ? 'is-active' : ''}
                  onClick={() => setCaseTab('overview')}
                >
                  Overview
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={caseTab === 'records'}
                  className={caseTab === 'records' ? 'is-active' : ''}
                  onClick={() => setCaseTab('records')}
                >
                  Clinical Records ({patientRecords.length})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={caseTab === 'followups'}
                  className={caseTab === 'followups' ? 'is-active' : ''}
                  onClick={() => setCaseTab('followups')}
                >
                  Follow-Ups ({patientFollowUps.length})
                </button>
              </div>

              {caseTab === 'overview' && (
                <div className="dir-feed">
                  <div className="clean-note-box">
                    <span>CONFIDENTIAL DIAGNOSIS</span>
                    <p>{activePatient.diagnosis}</p>
                  </div>
                  {patientVisits.map((v) => (
                    <div key={v.id} className="dir-feed-row">
                      <div>
                        <strong>{v.visitType}</strong>
                        <span>
                          {v.date} · {v.timeSlot}
                        </span>
                      </div>
                      <span className="dir-status-txt">{v.status}</span>
                    </div>
                  ))}
                </div>
              )}

              {caseTab === 'records' && (
                <div className="dir-feed">
                  <form className="mc2-inline-record-form" onSubmit={handleAddRecord}>
                    <div className="hb-two-col">
                      <select
                        value={recCategory}
                        onChange={(e) =>
                          setRecCategory(e.target.value as ClinicalRecordEntry['category'])
                        }
                      >
                        <option value="Diagnosis">Diagnosis</option>
                        <option value="History">Medical History</option>
                        <option value="Test Result">Test Result</option>
                      </select>
                      <button type="submit" className="cal-btn-dark">
                        Save Record
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Add confidential medical note..."
                      value={recContent}
                      onChange={(e) => setRecContent(e.target.value)}
                      required
                    />
                  </form>

                  {patientRecords.map((rec) => (
                    <div key={rec.id} className="dir-feed-row">
                      <div>
                        <strong>{rec.category}</strong>
                        <span>{rec.content}</span>
                      </div>
                      <span className="dir-time">{rec.createdAt}</span>
                    </div>
                  ))}
                </div>
              )}

              {caseTab === 'followups' && (
                <div className="dir-feed">
                  {patientFollowUps.length === 0 ? (
                    <p className="mc2-empty">No follow-ups recorded yet.</p>
                  ) : (
                    patientFollowUps.map((f) => (
                      <div key={f.id} className="dir-feed-row">
                        <div>
                          <strong>{f.followUpType ?? 'Review visit'}</strong>
                          <span>
                            {f.actionSummary} · Due {f.dueDate}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="cal-btn-outline"
                          onClick={() => toggleFollowUp(f.id)}
                        >
                          {f.completed ? 'Done' : 'Mark Done'}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      <ModalDialog
        open={fuOpen}
        eyebrow="CREATE FOLLOW-UP"
        title={`Follow-Up · ${activePatient?.fullName ?? ''}`}
        onClose={() => setFuOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleSaveFollowUp}>
          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="fu-type">Type</label>
              <select
                id="fu-type"
                value={fuType}
                onChange={(e) =>
                  setFuType(e.target.value as NonNullable<FollowUpTask['followUpType']>)
                }
              >
                <option value="Review visit">Review visit</option>
                <option value="Test">Test</option>
                <option value="Phone call">Phone call</option>
              </select>
            </div>
            <div className="hb-modal-field">
              <label htmlFor="fu-due">Due Date</label>
              <input
                id="fu-due"
                type="date"
                value={fuDue}
                onChange={(e) => setFuDue(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="hb-modal-field">
            <label htmlFor="fu-act">Action to Complete</label>
            <textarea
              id="fu-act"
              rows={3}
              placeholder="Describe follow-up instruction..."
              value={fuSummary}
              onChange={(e) => setFuSummary(e.target.value)}
              required
            />
          </div>
          <div className="hb-modal-field">
            <label htmlFor="fu-owner">Assign To</label>
            <select
              id="fu-owner"
              value={fuOwner}
              onChange={(e) => setFuOwner(e.target.value)}
            >
              <option>Sarah Molefe · Reception</option>
              <option>Dr. Kabelo Dube · Clinician</option>
            </select>
          </div>
          <div className="mc2-modal-footer">
            <button type="button" className="cal-btn-outline" onClick={() => setFuOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="cal-btn-dark">
              Save Follow-Up
            </button>
          </div>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}

/* =========================================================
   3. PATIENT WORKSPACE (/patient)
      Exact VisionOS Frosted Glass (Hourglass Reference)
      — Zero colored dots, zero cartoon icon blobs, generous breathing room!
   ========================================================= */
const PATIENT_SPECIALTIES = [
  { id: 'General Care', label: 'General', icon: Plus },
  { id: 'Pediatrics', label: 'Pediatrics', icon: Baby },
  { id: 'Cardiology', label: 'Cardiology', icon: HeartPulse },
  { id: 'Internal Medicine', label: 'Internal Medicine', icon: Activity },
  { id: 'Orthopedics', label: 'Orthopedics', icon: Bone },
  { id: 'Neurology', label: 'Neurology', icon: Brain },
  { id: 'General Care-2', label: 'Follow-Up', icon: CalendarCheck },
  { id: 'Cardiology-2', label: 'Lab Review', icon: FileText },
  { id: 'General Care-3', label: 'Wellness', icon: ShieldCheck },
] as const;

export function PatientWorkspace() {
  const { user } = useAuth();
  const {
    doctors,
    appointments,
    followUps,
    isSlotTaken,
    bookAppointment,
    rescheduleAppointment,
    updateAppointmentStatus,
  } = useClinicStore();

  const activeUser = user?.role === 'patient' ? user : DEMO_USERS.patient;
  const [view, setView] = useState('my-overview');
  const [search, setSearch] = useState('');
  const [docSearch, setDocSearch] = useState('');
  const [queueDocId, setQueueDocId] = useState(doctors[0]?.id ?? 'doc-dube');
  const [historyOffset, setHistoryOffset] = useState(0);
  const [bookingLoading, setBookingLoading] = useState(false);

  const [bookStep, setBookStep] = useState<1 | 2 | 3>(1);
  const [clinicName, setClinicName] = useState<string>(CLINICS[0]);
  const [visitType, setVisitType] = useState('General Consultation');
  const [doctorId, setDoctorId] = useState(doctors[0].id);
  const [bookDate, setBookDate] = useState(TODAY_ISO);
  const [bookSlot, setBookSlot] = useState<TimeSlot>('10:00 AM');
  const [reason, setReason] = useState('');
  const [reminder, setReminder] = useState<'SMS' | 'Email'>('SMS');
  const [bookingMsg, setBookingMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [manageApt, setManageApt] = useState<ClinicAppointment | null>(null);
  const [moveDate, setMoveDate] = useState(TODAY_ISO);
  const [moveSlot, setMoveSlot] = useState<TimeSlot>('02:00 PM');
  const [manageMsg, setManageMsg] = useState<string | null>(null);

  const myVisits = appointments.filter((a) => a.patientId === 'PT-2026-001');
  const nextVisit =
    myVisits.find((a) => a.status === 'Checked In' || a.status === 'Scheduled') ?? myVisits[0];
  const nextDoc = doctors.find((d) => d.id === nextVisit?.doctorId) ?? doctors[0];
  const queueDoc = doctors.find((d) => d.id === queueDocId) ?? doctors[0];
  const queueDocApts = appointments.filter(
    (a) => a.doctorId === queueDoc.id && a.status !== 'Cancelled',
  );
  const myFollowUps = followUps.filter((f) => f.patientId === 'PT-2026-001');
  const isSpecialist = visitType.toLowerCase().includes('specialist');
  const chosenDoctor = doctors.find((d) => d.id === doctorId) ?? doctors[0];

  const filteredSpecialties = PATIENT_SPECIALTIES.filter((sp) =>
    !docSearch.trim()
      ? true
      : sp.label.toLowerCase().includes(docSearch.toLowerCase()) ||
        sp.id.toLowerCase().includes(docSearch.toLowerCase()),
  );

  const historyRows = [
    ...myVisits.map((apt) => ({
      id: apt.id,
      statusLabel: apt.status,
      title: apt.visitType,
      date: apt.date,
      apt,
    })),
    ...myFollowUps.map((f) => ({
      id: f.id,
      statusLabel: f.completed ? 'Follow-up Done' : 'Follow-up Due',
      title: f.actionSummary,
      date: f.dueDate,
      apt: undefined as ClinicAppointment | undefined,
    })),
  ];

  const pagedHistory = historyRows.slice(historyOffset, historyOffset + 4);

  function openBookingWithLoader(preselectDept?: string) {
    if (preselectDept) {
      const cleanDept = preselectDept.replace(/-\d+$/, '');
      const matchingDoc = doctors.find((d) => d.department === cleanDept);
      if (matchingDoc) setDoctorId(matchingDoc.id);
    }
    setBookingLoading(true);
    window.setTimeout(() => {
      setBookingLoading(false);
      setBookStep(1);
      setView('book');
    }, 1000);
  }

  function handleSelectView(nextView: string) {
    if (nextView === 'book' && view !== 'book') {
      openBookingWithLoader();
      return;
    }
    setView(nextView);
  }

  async function handleConfirmBooking(e: FormEvent) {
    e.preventDefault();
    const res = await bookAppointment({
      patientId: 'PT-2026-001',
      doctorId,
      clinicName,
      bookingChannel: 'Online',
      date: bookDate,
      timeSlot: bookSlot,
      visitType,
      reasonForRequest: isSpecialist ? reason : undefined,
      reminderChannel: reminder,
      requireApproval: isSpecialist,
    });
    if (!res.ok) {
      setBookingMsg({ type: 'err', text: res.error ?? 'Slot unavailable.' });
      return;
    }
    setBookingMsg({
      type: 'ok',
      text: isSpecialist
        ? `Specialist request submitted for ${bookDate} at ${bookSlot}.`
        : `Appointment confirmed for ${bookDate} at ${bookSlot} with ${chosenDoctor.name}.`,
    });
    setBookStep(1);
    setView('my-overview');
  }

  function handleMoveAppointment() {
    if (!manageApt) return;
    const res = rescheduleAppointment(manageApt.id, { date: moveDate, timeSlot: moveSlot });
    if (!res.ok) {
      setManageMsg(res.error ?? 'Target slot is already taken.');
      return;
    }
    setManageApt(null);
    setManageMsg(null);
    setBookingMsg({ type: 'ok', text: `Rescheduled visit to ${moveDate} at ${moveSlot}.` });
  }

  return (
    <WorkspaceShell
      role="patient"
      activeView={view}
      onSelectView={handleSelectView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search appointments..."
      glassTheme
    >
      <BookingTransitionOverlay
        open={bookingLoading}
        label="Checking live clinician availability..."
      />

      {view === 'my-overview' && (
        <div className="vg-dashboard">
          <div className="vg-main">
            <h1 className="vg-welcome">Welcome, {activeUser.fullName.split(' ')[0]}</h1>

            {bookingMsg && (
              <div className={`cal-toast ${bookingMsg.type === 'err' ? 'is-error' : ''}`}>
                <span>{bookingMsg.text}</span>
                <button type="button" onClick={() => setBookingMsg(null)}>
                  Dismiss
                </button>
              </div>
            )}

            {/* Signature Frosted Appointment Hero Card */}
            <section className="vg-hero-card" aria-label="Upcoming appointment">
              <img
                src="/assets/login-doctor.jpg"
                alt={nextDoc.name}
                className="vg-hero-portrait"
              />
              <div className="vg-hero-top">
                <span className="vg-hero-label">Your Appointment</span>
                <h2 className="vg-hero-doc">{nextDoc.name}</h2>
              </div>

              <div className="vg-hero-pillbar">
                <span className="vg-hero-pillitem">
                  <Calendar size={14} />
                  <span>
                    {nextVisit
                      ? `Wednesday, 21 Oct 2026 · ${nextVisit.timeSlot}`
                      : 'No visit scheduled'}
                  </span>
                </span>
                <span className="vg-hero-pillitem">
                  <Ticket size={14} />
                  <span>
                    {nextVisit ? `${nextVisit.roomCode} · ${nextVisit.id}` : 'Ready to book'}
                  </span>
                </span>
              </div>
            </section>

            {/* 6 Circular Frosted Glass Quick-Action Buttons */}
            <div className="vg-quick-row">
              <button type="button" className="vg-quick-item" onClick={() => openBookingWithLoader()}>
                <span className="vg-quick-circle">
                  <CalendarPlus size={19} strokeWidth={1.65} />
                </span>
                <span>Book</span>
              </button>
              <button
                type="button"
                className="vg-quick-item"
                onClick={() => document.getElementById('vg-queue-panel')?.scrollIntoView({ behavior: 'smooth' })}
              >
                <span className="vg-quick-circle">
                  <Ticket size={19} strokeWidth={1.65} />
                </span>
                <span>My Queue</span>
              </button>
              <button
                type="button"
                className="vg-quick-item"
                onClick={() => {
                  if (nextVisit) {
                    setManageApt(nextVisit);
                    setMoveDate(nextVisit.date);
                    setMoveSlot(nextVisit.timeSlot);
                  }
                }}
              >
                <span className="vg-quick-circle">
                  <CalendarCheck size={19} strokeWidth={1.65} />
                </span>
                <span>Reschedule</span>
              </button>
              <button
                type="button"
                className="vg-quick-item"
                onClick={() => document.getElementById('vg-find-doc')?.focus()}
              >
                <span className="vg-quick-circle">
                  <Stethoscope size={19} strokeWidth={1.65} />
                </span>
                <span>Doctors</span>
              </button>
              <button type="button" className="vg-quick-item" onClick={() => openBookingWithLoader('Cardiology')}>
                <span className="vg-quick-circle">
                  <Clock size={19} strokeWidth={1.65} />
                </span>
                <span>Schedule</span>
              </button>
              <button
                type="button"
                className="vg-quick-item"
                onClick={() => {
                  if (nextVisit) {
                    setManageApt(nextVisit);
                    setMoveDate(nextVisit.date);
                    setMoveSlot(nextVisit.timeSlot);
                  }
                }}
              >
                <span className="vg-quick-circle">
                  <MoreHorizontal size={19} strokeWidth={1.65} />
                </span>
                <span>More</span>
              </button>
            </div>

            {/* Bottom 2-Column Glass Cards — Clean Photo Thumbnails & ZERO Colored Dots */}
            <div className="vg-bottom-grid">
              <div className="vg-subcol">
                <div className="vg-subhead">
                  <h3>Clinic Prep</h3>
                </div>
                <div className="vg-glass-panel vg-tips-list">
                  <div className="vg-tip-row">
                    <img src="/assets/dashboard-clinic-hero.jpg" alt="" className="vg-tip-photo" />
                    <div>
                      <strong>Bring Your Identity Document</strong>
                      <p>Keep your Omang or ID ready at reception for quick arrival check-in.</p>
                    </div>
                  </div>
                  <div className="vg-tip-row">
                    <img src="/assets/login-doctor.jpg" alt="" className="vg-tip-photo" />
                    <div>
                      <strong>Arrive 10 Minutes Early</strong>
                      <p>Allow time for vitals and confirmation ahead of your scheduled slot.</p>
                    </div>
                  </div>
                  <div className="vg-tip-row">
                    <img src="/assets/hero-blue-scrubs.jpg" alt="" className="vg-tip-photo" />
                    <div>
                      <strong>Automated Visit Reminders</strong>
                      <p>SMS and email alerts notify you ahead of any upcoming follow-ups.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="vg-subcol">
                <div className="vg-subhead">
                  <h3>Visits &amp; History</h3>
                  <div className="vg-subarrows">
                    <button
                      type="button"
                      aria-label="Previous"
                      disabled={historyOffset === 0}
                      onClick={() => setHistoryOffset((v) => Math.max(0, v - 2))}
                    >
                      <ArrowLeft size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next"
                      disabled={historyOffset + 4 >= historyRows.length}
                      onClick={() => setHistoryOffset((v) => v + 2)}
                    >
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
                <div className="vg-glass-panel vg-history-list">
                  {pagedHistory.map((row) => (
                    <button
                      key={row.id}
                      type="button"
                      className="vg-history-row"
                      onClick={() => {
                        if (row.apt && row.apt.status !== 'Completed' && row.apt.status !== 'Cancelled') {
                          setManageApt(row.apt);
                          setMoveDate(row.apt.date);
                          setMoveSlot(row.apt.timeSlot);
                        }
                      }}
                    >
                      <div className="vg-history-main">
                        <span className="vg-history-label">{row.statusLabel}</span>
                        <strong>{row.title}</strong>
                      </div>
                      <span className="vg-history-date">{row.date}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <aside className="vg-right-rail">
            <div className="vg-rail-top">
              <h2>Find a doctor</h2>
              <div className="vg-rail-search">
                <input
                  id="vg-find-doc"
                  type="search"
                  placeholder="Search specialty..."
                  value={docSearch}
                  onChange={(e) => setDocSearch(e.target.value)}
                />
                <Search size={15} />
              </div>

              <div className="vg-spec-grid">
                {filteredSpecialties.map((sp) => {
                  const IconComp = sp.icon;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      className="vg-spec-tile"
                      onClick={() => openBookingWithLoader(sp.id)}
                    >
                      <IconComp size={18} strokeWidth={1.6} />
                      <span>{sp.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div id="vg-queue-panel" className="vg-rail-queue">
              <h3>Appointment queue</h3>
              <div className="vg-queue-select-wrap">
                <span className="vg-queue-dept">{queueDoc.department}</span>
                <select
                  aria-label="Select clinician queue"
                  value={queueDocId}
                  onChange={(e) => setQueueDocId(e.target.value)}
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} className="vg-queue-chev" />
              </div>

              <div className="vg-queue-metrics">
                <div className="vg-qtile">
                  <span>Queue</span>
                  <strong>{queueDoc.room.slice(-3)}</strong>
                </div>
                <div className="vg-qtile">
                  <span>Slots</span>
                  <strong>
                    {Math.min(2, queueDocApts.length)} of {Math.max(queueDocApts.length, 6)}
                  </strong>
                </div>
                <div className="vg-qtile">
                  <span>ETA</span>
                  <strong>{nextVisit?.timeSlot.replace(/\s+[AP]M$/, '') ?? '09:00'}</strong>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {view === 'book' && (
        <div className="dir-page">
          <div className="dir-header">
            <h1>Book an Appointment</h1>
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setView('my-overview')}
            >
              Back to Overview
            </button>
          </div>

          <div className="mc2-booking-split">
            <form className="clean-card" onSubmit={handleConfirmBooking}>
              <div className="mc2-wizard-steps">
                <button
                  type="button"
                  className={bookStep === 1 ? 'is-active' : bookStep > 1 ? 'is-done' : ''}
                  onClick={() => setBookStep(1)}
                >
                  1. Details
                </button>
                <button
                  type="button"
                  className={bookStep === 2 ? 'is-active' : bookStep > 2 ? 'is-done' : ''}
                  onClick={() => setBookStep(2)}
                >
                  2. Time Slot
                </button>
                <button
                  type="button"
                  className={bookStep === 3 ? 'is-active' : ''}
                  onClick={() => setBookStep(3)}
                >
                  3. Confirm
                </button>
              </div>

              {bookStep === 1 && (
                <div className="hb-form-grid">
                  <div className="hb-two-col">
                    <div className="hb-modal-field">
                      <label htmlFor="pt-clinic">Clinic</label>
                      <select
                        id="pt-clinic"
                        value={clinicName}
                        onChange={(e) => setClinicName(e.target.value)}
                      >
                        {CLINICS.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="hb-modal-field">
                      <label htmlFor="pt-type">Appointment Type</label>
                      <select
                        id="pt-type"
                        value={visitType}
                        onChange={(e) => setVisitType(e.target.value)}
                      >
                        <option>General Consultation</option>
                        <option>Routine Heart Checkup</option>
                        <option>Follow-up Review</option>
                        <option>Specialist Consultation (Approval)</option>
                      </select>
                    </div>
                  </div>
                  <div className="hb-two-col">
                    <div className="hb-modal-field">
                      <label htmlFor="pt-doc">Clinician</label>
                      <select
                        id="pt-doc"
                        value={doctorId}
                        onChange={(e) => setDoctorId(e.target.value)}
                      >
                        {doctors.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} — {d.department}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="hb-modal-field">
                      <label htmlFor="pt-rem">Reminder</label>
                      <select
                        id="pt-rem"
                        value={reminder}
                        onChange={(e) => setReminder(e.target.value as 'SMS' | 'Email')}
                      >
                        <option value="SMS">SMS Alert</option>
                        <option value="Email">Email Reminder</option>
                      </select>
                    </div>
                  </div>
                  {isSpecialist && (
                    <div className="hb-modal-field">
                      <label htmlFor="pt-reason">Reason for Specialist Request</label>
                      <textarea
                        id="pt-reason"
                        rows={2}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Briefly describe reason for referral..."
                      />
                    </div>
                  )}
                  <div className="mc2-modal-footer">
                    <button type="button" className="cal-btn-dark" onClick={() => setBookStep(2)}>
                      Choose Time →
                    </button>
                  </div>
                </div>
              )}

              {bookStep === 2 && (
                <div className="hb-form-grid">
                  <div className="mc2-date-strip">
                    {ACTIVE_WEEK_DATES.map((d) => (
                      <button
                        key={d.iso}
                        type="button"
                        className={`mc2-date-tile ${bookDate === d.iso ? 'is-selected' : ''}`}
                        onClick={() => setBookDate(d.iso)}
                      >
                        <span>{d.short}</span>
                        <strong>{d.dayNum}</strong>
                      </button>
                    ))}
                  </div>
                  <div className="mc2-slot-grid">
                    {CLINIC_TIME_SLOTS.map((s) => {
                      const taken = isSlotTaken(doctorId, bookDate, s);
                      return (
                        <button
                          key={s}
                          type="button"
                          disabled={taken}
                          className={`mc2-slot-pill ${bookSlot === s && !taken ? 'is-selected' : ''} ${
                            taken ? 'is-taken' : ''
                          }`}
                          onClick={() => setBookSlot(s)}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mc2-modal-footer">
                    <button type="button" className="cal-btn-outline" onClick={() => setBookStep(1)}>
                      Back
                    </button>
                    <button type="button" className="cal-btn-dark" onClick={() => setBookStep(3)}>
                      Review →
                    </button>
                  </div>
                </div>
              )}

              {bookStep === 3 && (
                <div className="hb-form-grid">
                  <div className="clean-note-box">
                    <span>{isSpecialist ? 'PENDING APPROVAL' : 'READY TO CONFIRM'}</span>
                    <p>
                      <strong>{visitType}</strong> with {chosenDoctor.name} at {clinicName} on{' '}
                      {bookDate} at {bookSlot}.
                    </p>
                  </div>
                  <div className="mc2-modal-footer">
                    <button type="button" className="cal-btn-outline" onClick={() => setBookStep(2)}>
                      Change Time
                    </button>
                    <button type="submit" className="cal-btn-dark">
                      {isSpecialist ? 'Submit Request' : 'Confirm Booking'}
                    </button>
                  </div>
                </div>
              )}
            </form>

            <aside className="clean-card">
              <span className="mc2-eyebrow-sm">VISIT SUMMARY</span>
              <div className="mc2-review-rows">
                <div><span>Clinic</span><strong>{clinicName}</strong></div>
                <div><span>Clinician</span><strong>{chosenDoctor.name}</strong></div>
                <div><span>Date</span><strong>{bookDate}</strong></div>
                <div><span>Time</span><strong>{bookSlot}</strong></div>
              </div>
            </aside>
          </div>
        </div>
      )}

      <ModalDialog
        open={Boolean(manageApt)}
        eyebrow="MANAGE VISIT"
        title={manageApt ? `${manageApt.visitType} · ${manageApt.date}` : ''}
        onClose={() => setManageApt(null)}
      >
        {manageApt && (
          <div className="hb-form-grid">
            {manageMsg && <div className="hb-alert hb-alert--error">{manageMsg}</div>}
            <div className="hb-two-col">
              <div className="hb-modal-field">
                <label htmlFor="mv-date">New Date</label>
                <select id="mv-date" value={moveDate} onChange={(e) => setMoveDate(e.target.value)}>
                  {ACTIVE_WEEK_DATES.map((d) => (
                    <option key={d.iso} value={d.iso}>
                      {d.label}, Oct 2026
                    </option>
                  ))}
                </select>
              </div>
              <div className="hb-modal-field">
                <label htmlFor="mv-slot">Free Slot</label>
                <select
                  id="mv-slot"
                  value={moveSlot}
                  onChange={(e) => setMoveSlot(e.target.value as TimeSlot)}
                >
                  {CLINIC_TIME_SLOTS.map((s) => {
                    const taken = isSlotTaken(manageApt.doctorId, moveDate, s, manageApt.id);
                    return (
                      <option key={s} value={s} disabled={taken}>
                        {s} {taken ? '(Occupied)' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
            <div className="mc2-modal-footer">
              <button
                type="button"
                className="hb-btn-danger-soft"
                onClick={() => {
                  updateAppointmentStatus(manageApt.id, 'Cancelled', 'Cancelled by patient');
                  setManageApt(null);
                }}
              >
                <XCircle size={13} /> Cancel Visit
              </button>
              <button type="button" className="cal-btn-dark" onClick={handleMoveAppointment}>
                Confirm New Time
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </WorkspaceShell>
  );
}

/* =========================================================
   4. PRACTICE MANAGER WORKSPACE (/manager)
      Exact Clean White Analytics Reference (Lease Analysis Overview Style)
      — Generous whitespace, minimal table, 2x2 status cards, bubble scatter chart!
   ========================================================= */
export function ManagerWorkspace() {
  const { appointments, doctors } = useClinicStore();
  const [view, setView] = useState('overview');
  const [search, setSearch] = useState('');
  const [scopeTab, setScopeTab] = useState<'all' | 'outpatient' | 'specialist'>('all');
  const [rangeTab, setRangeTab] = useState<'yearly' | 'monthly' | 'weekly'>('monthly');

  const total = appointments.length;
  const completed = appointments.filter((a) => a.status === 'Completed').length;
  const activeCount = appointments.filter(
    (a) => a.status === 'Scheduled' || a.status === 'Checked In',
  ).length;
  const pending = appointments.filter((a) => a.status === 'Pending').length;
  const cancelled = appointments.filter((a) => a.status === 'Cancelled').length;
  const attendancePct = total ? Math.round(((completed + activeCount) / total) * 100) : 0;

  const scatterPoints = [
    { x: 10, y: 38, r: 11, blue: false, label: '42 visits' },
    { x: 20, y: 74, r: 7, blue: false, label: '58 visits' },
    { x: 28, y: 28, r: 7, blue: true, label: '64 visits' },
    { x: 37, y: 66, r: 7, blue: false, label: '52 visits' },
    { x: 45, y: 50, r: 6, blue: false, label: '48 visits' },
    { x: 52, y: 62, r: 12, blue: false, label: '76 visits', tip: '76 Visits' },
    { x: 52, y: 18, r: 7, blue: true, label: '71 attended' },
    { x: 64, y: 18, r: 6, blue: false, label: '39 visits' },
    { x: 74, y: 68, r: 7, blue: false, label: '62 visits' },
    { x: 83, y: 54, r: 7, blue: false, label: '55 visits' },
    { x: 90, y: 80, r: 7, blue: false, label: '68 visits' },
    { x: 90, y: 18, r: 7, blue: true, label: '61 attended' },
    { x: 96, y: 50, r: 12, blue: false, label: '72 visits' },
  ];

  function exportCsv() {
    const rows = [
      ['Metric', 'Value'],
      ['Total Bookings', String(total)],
      ['Completed', String(completed)],
      ['Active Scheduled', String(activeCount)],
      ['Pending', String(pending)],
      ['Cancelled', String(cancelled)],
      ['Attendance Rate', `${attendancePct}%`],
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meditrack-clinic-analytics.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <WorkspaceShell
      role="manager"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search clinic reports..."
    >
      <div className="mgr-page">
        {/* Top 2-Column Clean White Analytics Row (Exact Lease Status Reference) */}
        <div className="mgr-top-grid">
          <section className="clean-card mgr-table-card">
            <div className="mgr-card-head">
              <div className="mgr-inline-tabs">
                <button
                  type="button"
                  className={scopeTab === 'all' ? 'is-active' : ''}
                  onClick={() => setScopeTab('all')}
                >
                  All Clinics
                </button>
                <button
                  type="button"
                  className={scopeTab === 'outpatient' ? 'is-active' : ''}
                  onClick={() => setScopeTab('outpatient')}
                >
                  Outpatient
                </button>
                <button
                  type="button"
                  className={scopeTab === 'specialist' ? 'is-active' : ''}
                  onClick={() => setScopeTab('specialist')}
                >
                  Specialist
                </button>
              </div>
              <div className="mgr-icon-pair">
                <button type="button" aria-label="Export CSV" onClick={exportCsv}>
                  <Download size={14} />
                </button>
                <button type="button" aria-label="Expand report" onClick={() => setView('reports')}>
                  <ArrowUpRight size={14} />
                </button>
              </div>
            </div>

            <table className="mgr-clean-table">
              <thead>
                <tr>
                  <th>Clinic Activity</th>
                  <th>Outpatient</th>
                  <th>Specialist</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Appointments Booked</td>
                  <td>{Math.max(total - pending, 0)}</td>
                  <td>{pending}</td>
                  <td><strong>{total}</strong></td>
                </tr>
                <tr>
                  <td>Attendance Rate</td>
                  <td>{attendancePct}%</td>
                  <td>91%</td>
                  <td><strong>{attendancePct}%</strong></td>
                </tr>
                <tr>
                  <td>Slot Utilisation</td>
                  <td>78%</td>
                  <td>72%</td>
                  <td><strong>76%</strong></td>
                </tr>
                <tr>
                  <td>Cancelled / Missed</td>
                  <td>{cancelled}</td>
                  <td>0</td>
                  <td><strong>{cancelled}</strong></td>
                </tr>
              </tbody>
            </table>
          </section>

          <section className="clean-card mgr-status-card">
            <div className="mgr-card-head">
              <h2>Appointment Status</h2>
              <MoreHorizontal size={16} className="mgr-muted-icon" />
            </div>

            <div className="mgr-mini-grid">
              <div className="mgr-mini-card">
                <div className="mgr-mini-top">
                  <span>Total Visits</span>
                  <ArrowUpRight size={14} />
                </div>
                <strong>{total}</strong>
                <span className="mgr-mini-sub">Since Last Week</span>
              </div>

              <div className="mgr-mini-card">
                <div className="mgr-mini-top">
                  <span>Completed</span>
                  <ArrowUpRight size={14} />
                </div>
                <strong>{completed}</strong>
                <span className="mgr-mini-sub">Since Last Week</span>
              </div>

              <div className="mgr-mini-card">
                <div className="mgr-mini-top">
                  <span>Pending Review</span>
                  <ArrowUpRight size={14} />
                </div>
                <strong>{pending}</strong>
                <span className="mgr-mini-sub">Awaiting Reception</span>
              </div>

              <div className="mgr-mini-card">
                <div className="mgr-mini-top">
                  <span>Cancellations</span>
                  <ArrowUpRight size={14} />
                </div>
                <strong>{cancelled}</strong>
                <span className="mgr-mini-sub">Since Last Week</span>
              </div>
            </div>
          </section>
        </div>

        {/* Full-Width Clinic Activity Overview Scatter Chart (Exact Reference) */}
        <section className="clean-card mgr-chart-card">
          <div className="mgr-chart-head">
            <h2>Clinic Activity Overview</h2>
            <div className="mgr-legend">
              <span><i className="is-blue" /> Attended</span>
              <span><i className="is-gray" /> Booked</span>
            </div>
            <div className="mgr-range-seg">
              <button
                type="button"
                className={rangeTab === 'yearly' ? 'is-active' : ''}
                onClick={() => setRangeTab('yearly')}
              >
                Yearly
              </button>
              <button
                type="button"
                className={rangeTab === 'monthly' ? 'is-active' : ''}
                onClick={() => setRangeTab('monthly')}
              >
                Monthly
              </button>
              <button
                type="button"
                className={rangeTab === 'weekly' ? 'is-active' : ''}
                onClick={() => setRangeTab('weekly')}
              >
                Weekly
              </button>
            </div>
          </div>

          <div className="mgr-scatter-wrap">
            <div className="mgr-y-axis">
              <span>100</span>
              <span>75</span>
              <span>50</span>
              <span>25</span>
              <span>0</span>
            </div>
            <div className="mgr-scatter-canvas">
              {scatterPoints.map((pt, idx) => (
                <div
                  key={idx}
                  className={`mgr-bubble ${pt.blue ? 'is-blue' : ''}`}
                  style={{
                    left: `${pt.x}%`,
                    bottom: `${pt.y}%`,
                    width: `${pt.r * 2}px`,
                    height: `${pt.r * 2}px`,
                  }}
                  title={pt.label}
                >
                  {pt.tip && <span className="mgr-bubble-tip">{pt.tip}</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Fine Tick-Mark Scrubber */}
          <div className="mgr-scrubber">
            <div className="mgr-scrubber-ticks" aria-hidden="true">
              {Array.from({ length: 44 }).map((_, i) => (
                <span key={i} />
              ))}
              <div className="mgr-scrubber-pill">30 Days</div>
            </div>
            <div className="mgr-x-labels">
              <span>May</span>
              <span>Jun</span>
              <span>Jul</span>
              <span>Aug</span>
              <span>Sep</span>
              <span>Oct</span>
            </div>
          </div>
        </section>

        {/* Bottom Clean Clinician Utilisation Strip (Exact Overdue Dates Strip Style) */}
        <section className="clean-card mgr-strip-card">
          <strong>Clinician Load</strong>
          <div className="mgr-strip-pills">
            {doctors.map((doc) => {
              const count = appointments.filter((a) => a.doctorId === doc.id).length;
              return (
                <span key={doc.id} className="mgr-strip-pill">
                  {doc.name} · {count} visits
                </span>
              );
            })}
          </div>
        </section>
      </div>
    </WorkspaceShell>
  );
}

/* =========================================================
   5. SYSTEM ADMINISTRATOR WORKSPACE (/admin)
      Clean, Minimal, Zero Hero, Generous Spacing
   ========================================================= */
export function AdminWorkspace() {
  const { staffAccounts, addStaffMember, toggleStaffActive } = useClinicStore();
  const [view, setView] = useState('staff');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffAccount['role']>('Reception');
  const [department, setDepartment] = useState('Central Community Clinic');

  const filteredStaff = staffAccounts.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.role.toLowerCase().includes(q)
    );
  });

  function handleAddStaff(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    addStaffMember(fullName, email, role, department);
    setFullName('');
    setEmail('');
    setAddOpen(false);
  }

  return (
    <WorkspaceShell
      role="admin"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search staff accounts..."
    >
      <div className="dir-page">
        <div className="dir-header">
          <h1>{view === 'security' ? 'Access Control' : 'Staff Accounts'}</h1>
          <button type="button" className="cal-btn-dark" onClick={() => setAddOpen(true)}>
            <UserPlus size={14} /> Add Staff Member
          </button>
        </div>

        <section className="clean-card">
          {view === 'staff' ? (
            <table className="mgr-clean-table">
              <thead>
                <tr>
                  <th>Staff Member</th>
                  <th>Clinic</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <strong>{s.fullName}</strong>
                      <div className="dir-sub-txt">{s.email}</div>
                    </td>
                    <td>{s.department}</td>
                    <td>{s.role}</td>
                    <td>{s.active ? 'Active' : 'Deactivated'}</td>
                    <td>
                      <button
                        type="button"
                        className="cal-btn-outline"
                        onClick={() => toggleStaffActive(s.id)}
                      >
                        {s.active ? 'Deactivate' : 'Reactivate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="mgr-clean-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Schedule Access</th>
                  <th>Clinical Records</th>
                  <th>Reports</th>
                </tr>
              </thead>
              <tbody>
                <tr><td><strong>Patient</strong></td><td>Own visits</td><td>Restricted</td><td>None</td></tr>
                <tr><td><strong>Reception</strong></td><td>Full calendar &amp; outreach</td><td>Restricted</td><td>Daily counts</td></tr>
                <tr><td><strong>Clinician</strong></td><td>Assigned schedule</td><td>Full read / write</td><td>Own patients</td></tr>
                <tr><td><strong>Manager</strong></td><td>Read-only roster</td><td>Restricted</td><td>Aggregate analytics</td></tr>
                <tr><td><strong>Administrator</strong></td><td>None</td><td>Restricted</td><td>Account audit</td></tr>
              </tbody>
            </table>
          )}
        </section>
      </div>

      <ModalDialog
        open={addOpen}
        eyebrow="STAFF PROVISIONING"
        title="Add Staff Member"
        onClose={() => setAddOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleAddStaff}>
          <div className="hb-modal-field">
            <label htmlFor="stf-name">Full Name</label>
            <input
              id="stf-name"
              type="text"
              placeholder="Dr. Thato Motsumi"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>
          <div className="hb-modal-field">
            <label htmlFor="stf-email">Staff Email</label>
            <input
              id="stf-email"
              type="email"
              placeholder="name@mediclinic.bw"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="stf-role">Role</label>
              <select
                id="stf-role"
                value={role}
                onChange={(e) => setRole(e.target.value as StaffAccount['role'])}
              >
                <option value="Reception">Reception</option>
                <option value="Clinician">Clinician</option>
                <option value="Manager">Manager</option>
                <option value="Administrator">Administrator</option>
              </select>
            </div>
            <div className="hb-modal-field">
              <label htmlFor="stf-dept">Clinic</label>
              <select
                id="stf-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              >
                {CLINICS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mc2-modal-footer">
            <button type="button" className="cal-btn-outline" onClick={() => setAddOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="cal-btn-dark">
              Create Staff Account
            </button>
          </div>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}
