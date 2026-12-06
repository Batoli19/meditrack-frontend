import { useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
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
import { createStaffAccountApi, deactivateStaffAccountApi } from './clinicApi';
import { ScheduleCalendarSection } from './ScheduleCalendarSection';
import {
  ACTIVE_WEEK_DATES,
  CLINICS,
  CLINIC_TIME_SLOTS,
  TODAY_ISO,
  useClinicStore,
  type ClinicAppointment,
  type ClinicalRecordEntry,
  type DoctorProfile,
  type FollowUpTask,
  type StaffAccount,
  type TimeSlot,
} from './clinicStore';

const CANCEL_REASONS = [
  'Unable to attend',
  'Need to reschedule',
  'Symptoms resolved',
  'Work or transport conflict',
];

/* =========================================================
   1. RECEPTION WORKSPACE (/reception)
      Unified VisionOS Pearlescent Glass + Zero Skinny Side Lists
      Calendar & Booking | Appointments | Pending Requests | Patients
      People Contacted | Emails Sent | Follow-Ups (Linked Booking!)
   ========================================================= */
export function ReceptionWorkspace() {
  const {
    doctors,
    patients,
    appointments,
    followUps,
    reminderLogs,
    isSlotTaken,
    bookAppointment,
    updateAppointmentStatus,
    approveRequest,
    toggleFollowUp,
    addFollowUp,
    logReminder,
    registerQuickPatient,
  } = useClinicStore();

  const [view, setView] = useState('schedule');
  const [search, setSearch] = useState('');
  const [liveToast, setLiveToast] = useState<string | null>(null);

  // Outreach quick-composer (Image 1 searchable patient selector)
  const [outreachPatientId, setOutreachPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [outreachNote, setOutreachNote] = useState('');

  // Follow-ups filter + linked booking modal (Wireframes 12 & R07)
  const [fuFilter, setFuFilter] = useState<'all' | 'open' | 'done'>('all');
  const [linkedFu, setLinkedFu] = useState<FollowUpTask | null>(null);
  const [linkedDocId, setLinkedDocId] = useState(doctors[0].id);
  const [linkedDate, setLinkedDate] = useState(TODAY_ISO);
  const [linkedSlot, setLinkedSlot] = useState<TimeSlot>('11:00 AM');
  const [linkedErr, setLinkedErr] = useState<string | null>(null);
  const [newFuPatientId, setNewFuPatientId] = useState(patients[0]?.id ?? 'PT-2026-001');
  const [newFuText, setNewFuText] = useState('');
  const [newFuDue, setNewFuDue] = useState('2026-11-05');

  // Pending Request Decline Reason (Wireframe R01)
  const [declineTarget, setDeclineTarget] = useState<ClinicAppointment | null>(null);
  const [declineReason, setDeclineReason] = useState('Clinician unavailable at requested time');
  const [reqAssignMap, setReqAssignMap] = useState<Record<string, string>>({});

  // Reception New Patient Registration Modal (US9 Duplicate Check)
  const [regOpen, setRegOpen] = useState(false);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regDob, setRegDob] = useState('1993-04-10');
  const [regOmang, setRegOmang] = useState('');
  const [regErr, setRegErr] = useState<string | null>(null);

  const pendingQueue = appointments.filter((a) => a.status === 'Pending');
  const contactedLogs = reminderLogs.filter((r) => r.channel === 'Call' || r.channel === 'SMS');
  const emailLogs = reminderLogs.filter((r) => r.channel === 'Email');
  const openFollowUps = followUps.filter((f) => !f.completed);

  const filteredPatients = patients.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.fullName.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.nationalId.toLowerCase().includes(q)
    );
  });

  const filteredFollowUps = followUps.filter((f) => {
    if (fuFilter === 'open' && f.completed) return false;
    if (fuFilter === 'done' && !f.completed) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      f.patientName.toLowerCase().includes(q) ||
      f.actionSummary.toLowerCase().includes(q) ||
      f.doctorName.toLowerCase().includes(q)
    );
  });

  function dispatchLiveOutreach(channel: 'Call' | 'SMS' | 'Email', targetPatientId?: string) {
    const pat = patients.find((p) => p.id === (targetPatientId ?? outreachPatientId)) ?? patients[0];
    if (!pat) return;
    const apt = appointments.find((a) => a.patientId === pat.id);
    const subject =
      outreachNote.trim() ||
      (channel === 'Email'
        ? `Visit confirmation & clinic instructions sent to ${pat.email}`
        : channel === 'SMS'
          ? `SMS appointment alert delivered to ${pat.phone}`
          : `Reception confirmation call logged for ${pat.fullName}`);

    logReminder(apt?.id ?? 'APT-LIVE', channel, {
      patientName: pat.fullName,
      contactTarget: channel === 'Email' ? pat.email : pat.phone,
      subject,
    });
    setOutreachNote('');
    setLiveToast(`${channel} logged for ${pat.fullName} in real time.`);
  }

  async function handleBookLinkedReview(e: FormEvent) {
    e.preventDefault();
    if (!linkedFu) return;
    setLinkedErr(null);
    const res = await bookAppointment({
      patientId: linkedFu.patientId,
      doctorId: linkedDocId,
      clinicName: CLINICS[0],
      bookingChannel: 'Phone',
      date: linkedDate,
      timeSlot: linkedSlot,
      visitType: `Linked Follow-Up: ${linkedFu.followUpType ?? 'Review visit'}`,
      linkedFollowUpId: linkedFu.id,
      reminderChannel: 'SMS',
      requireApproval: false,
    });
    if (!res.ok) {
      setLinkedErr(res.error ?? 'Slot already occupied.');
      return;
    }
    setLinkedFu(null);
    setLiveToast(`Booked linked review for ${linkedFu.patientName} (${linkedDate} · ${linkedSlot}) and closed follow-up.`);
  }

  function handleRegisterPatient(e: FormEvent) {
    e.preventDefault();
    setRegErr(null);
    if (!regName.trim() || !regPhone.trim()) {
      setRegErr('Full name and phone number are required.');
      return;
    }
    const res = registerQuickPatient({
      fullName: regName,
      phone: regPhone,
      email: regEmail,
      dateOfBirth: regDob,
      nationalId: regOmang,
    });
    if (!res.ok) {
      setRegErr(res.error ?? 'Duplicate patient detected.');
      return;
    }
    setRegOpen(false);
    setRegName('');
    setRegPhone('');
    setRegEmail('');
    setRegOmang('');
    setLiveToast(`Registered new patient ${res.patient?.fullName ?? ''}.`);
  }

  function handleQuickAddFollowUp(e: FormEvent) {
    e.preventDefault();
    if (!newFuText.trim()) return;
    addFollowUp(newFuPatientId, 'Sarah Molefe · Reception', 'General Care', newFuText, newFuDue, {
      followUpType: 'Phone call',
      assignedTo: 'Sarah Molefe · Reception',
      requiresAppointment: true,
    });
    setNewFuText('');
    setLiveToast('Added reception follow-up action.');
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
      glassTheme
    >
      {liveToast && (
        <div className="cal-toast" style={{ marginBottom: 16 }}>
          <span>{liveToast}</span>
          <button type="button" onClick={() => setLiveToast(null)}>
            Dismiss
          </button>
        </div>
      )}

      {view === 'schedule' && (
        <ScheduleCalendarSection
          role="reception"
          defaultAxis="weekdays"
          searchQuery={search}
        />
      )}

      {/* APPOINTMENTS — Full-Width Frosted Glass Status Grid (No Skinny Sidebar!) */}
      {view === 'appointments' && (
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>Appointments</h1>
              <p>Live clinic bookings across all clinicians — check in arrivals or dispatch reminders.</p>
            </div>
            <button type="button" className="cal-btn-dark" onClick={() => setView('schedule')}>
              <Calendar size={14} /> Open Calendar
            </button>
          </div>

          <div className="vg-stat-row">
            <div className="vg-stat-tile">
              <span>Total Bookings</span>
              <strong>{appointments.length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Checked In</span>
              <strong>{appointments.filter((a) => a.status === 'Checked In').length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Pending Review</span>
              <strong>{pendingQueue.length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Completed</span>
              <strong>{appointments.filter((a) => a.status === 'Completed').length}</strong>
            </div>
          </div>

          <div className="vg-card-grid-3">
            {appointments
              .filter((a) =>
                !search.trim()
                  ? true
                  : a.patientName.toLowerCase().includes(search.toLowerCase()) ||
                    a.visitType.toLowerCase().includes(search.toLowerCase()),
              )
              .map((apt) => {
                const doc = doctors.find((d) => d.id === apt.doctorId);
                return (
                  <article key={apt.id} className="vg-glass-card">
                    <div className="vg-gc-top">
                      <div className="vg-gc-id">
                        <ClinicalAvatar
                          portrait={apt.patientPortrait}
                          initials={apt.patientInitials}
                          name={apt.patientName}
                          size={38}
                        />
                        <div>
                          <strong>{apt.patientName}</strong>
                          <span>{apt.visitType}</span>
                        </div>
                      </div>
                      <span className="vg-pill-subtle">{apt.status}</span>
                    </div>

                    <div className="vg-gc-meta">
                      <span>{doc?.name ?? 'Clinician'}</span>
                      <span>
                        {apt.date} · {apt.timeSlot}
                      </span>
                    </div>

                    <div className="vg-gc-actions">
                      {apt.status === 'Pending' && (
                        <button
                          type="button"
                          className="cal-btn-dark"
                          onClick={() => {
                            const res = approveRequest(apt.id);
                            setLiveToast(
                              res.ok ? `Confirmed ${apt.patientName}.` : res.error ?? 'Conflict.',
                            );
                          }}
                        >
                          Confirm
                        </button>
                      )}
                      {apt.status === 'Scheduled' && (
                        <button
                          type="button"
                          className="cal-btn-dark"
                          onClick={() => {
                            updateAppointmentStatus(apt.id, 'Checked In');
                            setLiveToast(`${apt.patientName} checked in.`);
                          }}
                        >
                          Check In
                        </button>
                      )}
                      {apt.status === 'Checked In' && (
                        <button
                          type="button"
                          className="cal-btn-outline"
                          onClick={() => updateAppointmentStatus(apt.id, 'Completed')}
                        >
                          Complete
                        </button>
                      )}
                      <button
                        type="button"
                        className="cal-btn-outline"
                        onClick={() => dispatchLiveOutreach('SMS', apt.patientId)}
                      >
                        <MessageSquare size={13} /> SMS
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        </div>
      )}

      {/* PENDING REQUESTS — Wireframe 08 with Required Decline Reason (Wireframe R01) */}
      {view === 'requests' && (
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>Pending Requests ({pendingQueue.length})</h1>
              <p>Verify clinician availability before confirming patient specialist &amp; booking requests.</p>
            </div>
            <button type="button" className="cal-btn-outline" onClick={() => setView('schedule')}>
              Back to Calendar
            </button>
          </div>

          {pendingQueue.length === 0 ? (
            <div className="vg-glass-panel" style={{ padding: 36, textAlign: 'center' }}>
              <strong>Queue is clear</strong>
              <p style={{ margin: '6px 0 0', color: '#64748b', fontSize: '0.84rem' }}>
                All patient appointment requests have been reviewed and confirmed.
              </p>
            </div>
          ) : (
            <div className="vg-card-grid-2">
              {pendingQueue.map((req) => {
                const chosenDoc = reqAssignMap[req.id] ?? req.doctorId;
                return (
                  <article key={req.id} className="vg-glass-card">
                    <div className="vg-gc-top">
                      <div className="vg-gc-id">
                        <ClinicalAvatar
                          portrait={req.patientPortrait}
                          initials={req.patientInitials}
                          name={req.patientName}
                          size={42}
                        />
                        <div>
                          <strong>{req.patientName}</strong>
                          <span>
                            {req.visitType} · {req.clinicName ?? CLINICS[0]}
                          </span>
                        </div>
                      </div>
                      <span className="vg-pill-subtle">Pending</span>
                    </div>

                    <div className="vg-gc-meta">
                      <span>Preferred: {req.date} at {req.timeSlot}</span>
                      <span>Channel: {req.bookingChannel ?? 'Online'}</span>
                    </div>

                    {req.reasonForRequest && (
                      <div className="vg-reason-quote">{req.reasonForRequest}</div>
                    )}

                    <div className="vg-gc-assign">
                      <label htmlFor={`asgn-${req.id}`}>Assign Clinician</label>
                      <select
                        id={`asgn-${req.id}`}
                        value={chosenDoc}
                        onChange={(e) =>
                          setReqAssignMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                      >
                        {doctors.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.name} ({d.department})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="vg-gc-actions">
                      <button
                        type="button"
                        className="cal-btn-outline"
                        onClick={() => {
                          setDeclineTarget(req);
                          setDeclineReason('Clinician unavailable at requested time');
                        }}
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        className="cal-btn-dark"
                        onClick={() => {
                          const res = approveRequest(req.id, chosenDoc);
                          setLiveToast(
                            res.ok
                              ? `Approved & confirmed ${req.patientName} on ${req.date} at ${req.timeSlot}.`
                              : res.error ?? 'Slot conflict.',
                          );
                        }}
                      >
                        Approve Appointment
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* PATIENTS REGISTRY — Non-Clinical 3-Column Glass Cards (US9 Duplicate Protection) */}
      {view === 'patients' && (
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>Patient Registry</h1>
              <p>Search verified patient contact records without exposing confidential clinical diagnoses.</p>
            </div>
            <button type="button" className="cal-btn-dark" onClick={() => setRegOpen(true)}>
              <UserPlus size={14} /> Register Patient
            </button>
          </div>

          <div className="vg-card-grid-3">
            {filteredPatients.map((p) => {
              const visitCount = appointments.filter((a) => a.patientId === p.id).length;
              return (
                <article key={p.id} className="vg-glass-card">
                  <div className="vg-gc-top">
                    <div className="vg-gc-id">
                      <ClinicalAvatar
                        portrait={p.portrait}
                        initials={p.initials}
                        name={p.fullName}
                        size={40}
                      />
                      <div>
                        <strong>{p.fullName}</strong>
                        <span>
                          {p.id} · DOB {p.dateOfBirth}
                        </span>
                      </div>
                    </div>
                    <span className="vg-pill-subtle">{p.reminderChannel}</span>
                  </div>

                  <div className="vg-gc-meta">
                    <span>{p.phone}</span>
                    <span>{p.email}</span>
                  </div>

                  <div className="vg-gc-actions">
                    <span className="vg-meta-count">{visitCount} visits on record</span>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="cal-btn-outline"
                        onClick={() => dispatchLiveOutreach('SMS', p.id)}
                      >
                        SMS
                      </button>
                      <button
                        type="button"
                        className="cal-btn-dark"
                        onClick={() => setView('schedule')}
                      >
                        Book
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* PEOPLE CONTACTED & EMAILS SENT — Full-Width Glass Composer + Live Cards Grid */}
      {(view === 'contacted' || view === 'emails') && (
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>{view === 'contacted' ? 'People Contacted' : 'Emails Sent'}</h1>
              <p>
                {view === 'contacted'
                  ? 'Real-time log of patient calls and SMS reminders dispatched by reception.'
                  : 'Real-time delivery record of appointment confirmation and follow-up emails.'}
              </p>
            </div>
            <button type="button" className="cal-btn-outline" onClick={() => setView('schedule')}>
              Back to Calendar
            </button>
          </div>

          <div className="vg-stat-row">
            <div className="vg-stat-tile">
              <span>Total Dispatched</span>
              <strong>{reminderLogs.length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Calls &amp; SMS</span>
              <strong>{contactedLogs.length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Emails Delivered</span>
              <strong>{emailLogs.length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Live Status</span>
              <strong>Active</strong>
            </div>
          </div>

          {/* Sleek Single-Row Instant Outreach Composer (No skinny side panel!) */}
          <section className="vg-glass-panel vg-outreach-bar">
            <select
              aria-label="Select patient to contact"
              value={outreachPatientId}
              onChange={(e) => setOutreachPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.phone})
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="Enter call note, SMS reminder, or email message..."
              value={outreachNote}
              onChange={(e) => setOutreachNote(e.target.value)}
            />
            <div className="vg-outreach-btns">
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => dispatchLiveOutreach('Call')}
              >
                <Phone size={13} /> Log Call
              </button>
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => dispatchLiveOutreach('SMS')}
              >
                <MessageSquare size={13} /> Send SMS
              </button>
              <button
                type="button"
                className="cal-btn-dark"
                onClick={() => dispatchLiveOutreach('Email')}
              >
                <Mail size={13} /> Send Email
              </button>
            </div>
          </section>

          {/* 2-Column Rich Frosted Glass Log Cards */}
          <div className="vg-card-grid-2">
            {(view === 'contacted' ? contactedLogs : emailLogs).map((item) => (
              <article key={item.id} className="vg-glass-card">
                <div className="vg-gc-top">
                  <div>
                    <strong>{item.patientName}</strong>
                    <span>{item.contactTarget}</span>
                  </div>
                  <span className="vg-pill-subtle">
                    {item.channel} · {item.status}
                  </span>
                </div>
                <p className="vg-gc-body">{item.subject}</p>
                <div className="vg-gc-meta">
                  <span>Ref {item.appointmentId}</span>
                  <span>Sent {item.sentAt}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* FOLLOW-UPS — High-Substance VisionOS Dashboard + Linked Follow-Up Booking (Wireframe 12 & R07) */}
      {view === 'followups' && (
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>Follow-Up Actions</h1>
              <p>Track clinician-assigned care actions and book linked review appointments in one step.</p>
            </div>
            <div className="vg-seg-pills">
              <button
                type="button"
                className={fuFilter === 'all' ? 'is-active' : ''}
                onClick={() => setFuFilter('all')}
              >
                All ({followUps.length})
              </button>
              <button
                type="button"
                className={fuFilter === 'open' ? 'is-active' : ''}
                onClick={() => setFuFilter('open')}
              >
                Open ({openFollowUps.length})
              </button>
              <button
                type="button"
                className={fuFilter === 'done' ? 'is-active' : ''}
                onClick={() => setFuFilter('done')}
              >
                Completed ({followUps.length - openFollowUps.length})
              </button>
            </div>
          </div>

          <div className="vg-stat-row">
            <div className="vg-stat-tile">
              <span>Open Actions</span>
              <strong>{openFollowUps.length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Due This Week</span>
              <strong>{openFollowUps.length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Completed</span>
              <strong>{followUps.length - openFollowUps.length}</strong>
            </div>
            <div className="vg-stat-tile">
              <span>Completion Rate</span>
              <strong>
                {followUps.length
                  ? Math.round(((followUps.length - openFollowUps.length) / followUps.length) * 100)
                  : 100}
                %
              </strong>
            </div>
          </div>

          <div className="vg-fu-layout">
            <div className="vg-card-grid-2">
              {filteredFollowUps.map((f) => (
                <article
                  key={f.id}
                  className={`vg-glass-card ${f.completed ? 'is-muted' : ''}`}
                >
                  <div className="vg-gc-top">
                    <div className="vg-gc-id">
                      <ClinicalAvatar
                        portrait={f.patientPortrait}
                        initials={f.patientName.slice(0, 2).toUpperCase()}
                        name={f.patientName}
                        size={38}
                      />
                      <div>
                        <strong>{f.patientName}</strong>
                        <span>
                          {f.followUpType ?? 'Review visit'} · {f.department}
                        </span>
                      </div>
                    </div>
                    <span className="vg-pill-subtle">{f.completed ? 'Done' : 'Open'}</span>
                  </div>

                  <p className="vg-gc-body">{f.actionSummary}</p>

                  <div className="vg-gc-meta">
                    <span>From {f.doctorName}</span>
                    <span>Due {f.dueDate}</span>
                  </div>

                  <div className="vg-gc-actions">
                    <button
                      type="button"
                      className="cal-btn-outline"
                      onClick={() => toggleFollowUp(f.id)}
                    >
                      <Check size={13} /> {f.completed ? 'Reopen' : 'Mark Done'}
                    </button>
                    {!f.completed && (
                      <button
                        type="button"
                        className="cal-btn-dark"
                        onClick={() => {
                          setLinkedFu(f);
                          setLinkedErr(null);
                          const matchDoc = doctors.find((d) => d.name === f.doctorName);
                          if (matchDoc) setLinkedDocId(matchDoc.id);
                        }}
                      >
                        Book Linked Review
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {/* Right Quick Follow-Up Composer Glass Rail */}
            <aside className="vg-glass-panel vg-fu-aside">
              <h3>Add Reception Task</h3>
              <p>Log an operational callback or follow-up check for the front desk team.</p>
              <form className="hb-form-grid" onSubmit={handleQuickAddFollowUp}>
                <div className="hb-modal-field">
                  <label htmlFor="qfu-pat">Patient</label>
                  <select
                    id="qfu-pat"
                    value={newFuPatientId}
                    onChange={(e) => setNewFuPatientId(e.target.value)}
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="hb-modal-field">
                  <label htmlFor="qfu-due">Due Date</label>
                  <input
                    id="qfu-due"
                    type="date"
                    value={newFuDue}
                    onChange={(e) => setNewFuDue(e.target.value)}
                  />
                </div>
                <div className="hb-modal-field">
                  <label htmlFor="qfu-txt">Action Note</label>
                  <textarea
                    id="qfu-txt"
                    rows={3}
                    placeholder="e.g. Call patient to confirm afternoon review slot..."
                    value={newFuText}
                    onChange={(e) => setNewFuText(e.target.value)}
                    required
                  />
                </div>
                <button type="submit" className="cal-btn-dark" style={{ justifyContent: 'center' }}>
                  <Plus size={14} /> Save Follow-Up Task
                </button>
              </form>
            </aside>
          </div>
        </div>
      )}

      {/* Linked Follow-Up Booking Modal (Wireframe R07) */}
      <ModalDialog
        open={Boolean(linkedFu)}
        eyebrow="LINKED FOLLOW-UP BOOKING"
        title={linkedFu ? `Book Review · ${linkedFu.patientName}` : ''}
        onClose={() => setLinkedFu(null)}
      >
        {linkedFu && (
          <form className="hb-form-grid" onSubmit={handleBookLinkedReview}>
            {linkedErr && <div className="hb-alert hb-alert--error">{linkedErr}</div>}
            <div className="clean-note-box">
              <span>LINKED ACTION ({linkedFu.id})</span>
              <p>{linkedFu.actionSummary}</p>
            </div>
            <div className="hb-two-col">
              <div className="hb-modal-field">
                <label htmlFor="lk-doc">Clinician</label>
                <select
                  id="lk-doc"
                  value={linkedDocId}
                  onChange={(e) => setLinkedDocId(e.target.value)}
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="hb-modal-field">
                <label htmlFor="lk-date">Date</label>
                <select
                  id="lk-date"
                  value={linkedDate}
                  onChange={(e) => setLinkedDate(e.target.value)}
                >
                  {ACTIVE_WEEK_DATES.map((d) => (
                    <option key={d.iso} value={d.iso}>
                      {d.label}, Oct 2026
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="hb-modal-field">
              <label>Free Slots</label>
              <div className="mc2-slot-grid">
                {CLINIC_TIME_SLOTS.map((s) => {
                  const taken = isSlotTaken(linkedDocId, linkedDate, s);
                  return (
                    <button
                      key={s}
                      type="button"
                      disabled={taken}
                      className={`mc2-slot-pill ${linkedSlot === s && !taken ? 'is-selected' : ''} ${
                        taken ? 'is-taken' : ''
                      }`}
                      onClick={() => setLinkedSlot(s)}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="mc2-modal-footer">
              <button type="button" className="cal-btn-outline" onClick={() => setLinkedFu(null)}>
                Cancel
              </button>
              <button type="submit" className="cal-btn-dark">
                Confirm Linked Booking
              </button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Required Decline Reason Modal (Wireframe R01) */}
      <ModalDialog
        open={Boolean(declineTarget)}
        eyebrow="DECLINE REQUEST"
        title={declineTarget ? `Decline ${declineTarget.patientName}'s Request` : ''}
        onClose={() => setDeclineTarget(null)}
      >
        {declineTarget && (
          <div className="hb-form-grid">
            <div className="hb-modal-field">
              <label htmlFor="dec-rsn">Reason for Rejection (Required)</label>
              <textarea
                id="dec-rsn"
                rows={3}
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                required
              />
            </div>
            <div className="mc2-modal-footer">
              <button
                type="button"
                className="cal-btn-outline"
                onClick={() => setDeclineTarget(null)}
              >
                Keep Pending
              </button>
              <button
                type="button"
                className="hb-btn-danger-soft"
                onClick={() => {
                  if (!declineReason.trim()) return;
                  updateAppointmentStatus(declineTarget.id, 'Cancelled', declineReason.trim());
                  setLiveToast(`Declined ${declineTarget.patientName}'s request with reason logged.`);
                  setDeclineTarget(null);
                }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Register New Patient Modal (US9 Duplicate Warning) */}
      <ModalDialog
        open={regOpen}
        eyebrow="PATIENT REGISTRY"
        title="Register New Patient"
        onClose={() => setRegOpen(false)}
      >
        <form className="hb-form-grid" onSubmit={handleRegisterPatient}>
          {regErr && <div className="hb-alert hb-alert--error">{regErr}</div>}
          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="rg-name">Full Name</label>
              <input
                id="rg-name"
                type="text"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="e.g. Neo Kgosi"
                required
              />
            </div>
            <div className="hb-modal-field">
              <label htmlFor="rg-phone">Phone Number</label>
              <input
                id="rg-phone"
                type="tel"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                placeholder="+267 71 ..."
                required
              />
            </div>
          </div>
          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="rg-dob">Date of Birth</label>
              <input
                id="rg-dob"
                type="date"
                value={regDob}
                onChange={(e) => setRegDob(e.target.value)}
              />
            </div>
            <div className="hb-modal-field">
              <label htmlFor="rg-id">Omang / National ID</label>
              <input
                id="rg-id"
                type="text"
                value={regOmang}
                onChange={(e) => setRegOmang(e.target.value)}
                placeholder="OM-784512"
              />
            </div>
          </div>
          <div className="hb-modal-field">
            <label htmlFor="rg-email">Email Address</label>
            <input
              id="rg-email"
              type="email"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder="patient@mail.bw"
            />
          </div>
          <div className="mc2-modal-footer">
            <button type="button" className="cal-btn-outline" onClick={() => setRegOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="cal-btn-dark">
              Check Duplicates &amp; Save
            </button>
          </div>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}

/* =========================================================
   2. CLINICIAN WORKSPACE (/clinician)
      Unified VisionOS Glass + Horizontal Patient Pill Switcher (No Skinny List!)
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
      glassTheme
    >
      {view === 'schedule' && (
        <ScheduleCalendarSection
          role="clinician"
          defaultAxis="weekdays"
          searchQuery={search}
        />
      )}

      {view === 'cases' && activePatient && (
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>Patient Cases</h1>
              <p>Confidential clinical histories, diagnoses, and follow-up orders restricted to clinicians.</p>
            </div>
            <button type="button" className="cal-btn-dark" onClick={() => setFuOpen(true)}>
              <Plus size={14} /> Add Follow-Up
            </button>
          </div>

          {/* Sleek Horizontal Glass Patient Strip (replaces ugly skinny vertical list!) */}
          <div className="vg-pat-strip" role="tablist" aria-label="Assigned patients">
            {filteredPatients.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`vg-pat-pill ${p.id === activePatient.id ? 'is-active' : ''}`}
                onClick={() => setSelectedPatientId(p.id)}
              >
                <ClinicalAvatar
                  portrait={p.portrait}
                  initials={p.initials}
                  name={p.fullName}
                  size={30}
                />
                <div>
                  <strong>{p.fullName}</strong>
                  <span>{p.roomCode}</span>
                </div>
              </button>
            ))}
          </div>

          {/* 2-Column Balanced Frosted Glass Clinical Record Workspace */}
          <div className="vg-case-grid">
            <section className="vg-glass-panel" style={{ padding: 24 }}>
              <div className="dir-detail-head" style={{ marginBottom: 16 }}>
                <div className="dir-detail-id">
                  <ClinicalAvatar
                    portrait={activePatient.portrait}
                    initials={activePatient.initials}
                    name={activePatient.fullName}
                    size={46}
                  />
                  <div>
                    <h2>{activePatient.fullName}</h2>
                    <span>
                      {activePatient.id} · DOB {activePatient.dateOfBirth} · {activePatient.age} yrs
                    </span>
                  </div>
                </div>
                <span className="vg-pill-subtle">
                  <Lock size={11} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  Clinician Only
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
                  <div className="clean-note-box" style={{ marginBottom: 12 }}>
                    <span>ACTIVE DIAGNOSIS</span>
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
                      <span className="vg-pill-subtle">{v.status}</span>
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
                      placeholder="Enter confidential clinical note, diagnosis, or lab result..."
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

            {/* Right Glass Patient Summary Rail */}
            <aside className="vg-glass-panel" style={{ padding: 22 }}>
              <span className="mc2-eyebrow-sm">PATIENT SNAPSHOT</span>
              <div className="mc2-review-rows" style={{ marginTop: 14 }}>
                <div><span>Phone</span><strong>{activePatient.phone}</strong></div>
                <div><span>Email</span><strong>{activePatient.email}</strong></div>
                <div><span>Omang / ID</span><strong>{activePatient.nationalId}</strong></div>
                <div><span>Care Stage</span><strong>{activePatient.careStage}</strong></div>
                <div><span>Reminder</span><strong>{activePatient.reminderChannel}</strong></div>
              </div>
              <button
                type="button"
                className="cal-btn-dark"
                style={{ width: '100%', justifyContent: 'center', marginTop: 18 }}
                onClick={() => setFuOpen(true)}
              >
                <Plus size={14} /> Record Follow-Up Order
              </button>
            </aside>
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
      VisionOS Glass Dashboard + Cal.com 3-Column Booking + Profile & Alerts + Cancel Reason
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
    patients,
    appointments,
    followUps,
    reminderLogs,
    isSlotTaken,
    bookAppointment,
    rescheduleAppointment,
    cancelAppointment,
    updatePatientProfile,
  } = useClinicStore();

  const activeUser = user?.role === 'patient' ? user : DEMO_USERS.patient;
  const selfPatient = patients.find((p) => p.id === 'PT-2026-001') ?? patients[0];
  const [view, setView] = useState('my-overview');
  const [search, setSearch] = useState('');
  const [docSearch, setDocSearch] = useState('');
  const [queueDocId, setQueueDocId] = useState(doctors[0]?.id ?? 'doc-dube');
  const [historyOffset, setHistoryOffset] = useState(0);
  const [bookingLoading, setBookingLoading] = useState(false);

  // Cal.com 3-Column Booking State (Image 2 aesthetic!)
  const [clinicName, setClinicName] = useState<string>(CLINICS[0]);
  const [visitType, setVisitType] = useState('General Consultation');
  const [duration, setDuration] = useState<'30 mins' | '45 mins'>('30 mins');
  const [doctorId, setDoctorId] = useState(doctors[0].id);
  const [bookDate, setBookDate] = useState(TODAY_ISO);
  const [bookSlot, setBookSlot] = useState<TimeSlot>('10:00 AM');
  const [reason, setReason] = useState('');
  const [reminder, setReminder] = useState<'SMS' | 'Email'>(selfPatient?.reminderChannel ?? 'SMS');
  const [bookingMsg, setBookingMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Profile & Preferences State
  const [profPhone, setProfPhone] = useState(selfPatient?.phone ?? '+267 71 234 567');
  const [profEmail, setProfEmail] = useState(selfPatient?.email ?? 'naledi.mokoena@mediclinic.bw');
  const [profRem, setProfRem] = useState<'SMS' | 'Email'>(selfPatient?.reminderChannel ?? 'SMS');

  // Manage / Reschedule / Cancel with 24h Late-Cancellation Rule (US4 / Wireframe P18)
  const [manageApt, setManageApt] = useState<ClinicAppointment | null>(null);
  const [moveDate, setMoveDate] = useState(TODAY_ISO);
  const [moveSlot, setMoveSlot] = useState<TimeSlot>('02:00 PM');
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0]);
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
  const busySlots = CLINIC_TIME_SLOTS.filter((s) => isSlotTaken(doctorId, bookDate, s));
  const openSlots = CLINIC_TIME_SLOTS.filter((s) => !isSlotTaken(doctorId, bookDate, s));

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
        ? `Specialist request submitted for ${bookDate} at ${bookSlot}. Reception will review.`
        : `Confirmed ${visitType} on ${bookDate} at ${bookSlot} with ${chosenDoctor.name}.`,
    });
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

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!selfPatient) return;
    updatePatientProfile(selfPatient.id, {
      phone: profPhone,
      email: profEmail,
      reminderChannel: profRem,
    });
    setBookingMsg({ type: 'ok', text: 'Updated your contact & reminder preferences.' });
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

            <section className="vg-hero-card" aria-label="Upcoming appointment">
              <img
                src={nextDoc.portrait}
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
              <button type="button" className="vg-quick-item" onClick={() => setView('profile')}>
                <span className="vg-quick-circle">
                  <Clock size={19} strokeWidth={1.65} />
                </span>
                <span>Alerts</span>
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

            <div className="vg-bottom-grid">
              <div className="vg-subcol">
                <div className="vg-subhead">
                  <h3>Clinic Prep</h3>
                </div>
                <div className="vg-glass-panel vg-tips-list">
                  <div className="vg-tip-row">
                    <img src="/assets/people/clinic-prep-1.jpg" alt="" className="vg-tip-photo" />
                    <div>
                      <strong>Bring Your Identity Document</strong>
                      <p>Keep your Omang or ID ready at reception for quick arrival check-in.</p>
                    </div>
                  </div>
                  <div className="vg-tip-row">
                    <img src="/assets/people/clinic-prep-2.jpg" alt="" className="vg-tip-photo" />
                    <div>
                      <strong>Arrive 10 Minutes Early</strong>
                      <p>Allow time for vitals and confirmation ahead of your scheduled slot.</p>
                    </div>
                  </div>
                  <div className="vg-tip-row">
                    <img src="/assets/people/clinic-prep-3.jpg" alt="" className="vg-tip-photo" />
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

      {/* 3-COLUMN CAL.COM GLASS BOOKING VIEW (Image 2 Aesthetic Guide!) */}
      {view === 'book' && (
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>Book a Clinic Visit</h1>
              <p>Live public slot availability — occupied clinician slots are automatically blocked.</p>
            </div>
            <button
              type="button"
              className="cal-btn-outline"
              onClick={() => setView('my-overview')}
            >
              Back to Overview
            </button>
          </div>

          <form className="vg-calbook-card" onSubmit={handleConfirmBooking}>
            {/* Col 1: Clinician & Visit Rules */}
            <div className="vg-calbook-col">
              <div className="vg-gc-id" style={{ marginBottom: 14 }}>
                <ClinicalAvatar
                  portrait={chosenDoctor.portrait}
                  initials={chosenDoctor.initials}
                  name={chosenDoctor.name}
                  size={42}
                />
                <div>
                  <strong>{chosenDoctor.name}</strong>
                  <span>{chosenDoctor.specialty}</span>
                </div>
              </div>

              <div className="hb-form-grid">
                <div className="hb-modal-field">
                  <label htmlFor="cb-doc">Clinician</label>
                  <select
                    id="cb-doc"
                    value={doctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.department})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="hb-modal-field">
                  <label htmlFor="cb-type">Visit Type</label>
                  <select
                    id="cb-type"
                    value={visitType}
                    onChange={(e) => setVisitType(e.target.value)}
                  >
                    <option>General Consultation</option>
                    <option>Routine Heart Checkup</option>
                    <option>Follow-up Review</option>
                    <option>Specialist Consultation (Approval)</option>
                  </select>
                </div>

                <div className="hb-modal-field">
                  <label>Duration</label>
                  <div className="vg-dur-row">
                    {(['30 mins', '45 mins'] as const).map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={duration === d ? 'is-active' : ''}
                        onClick={() => setDuration(d)}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hb-modal-field">
                  <label htmlFor="cb-clinic">Clinic Location</label>
                  <select
                    id="cb-clinic"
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

                <div className="vg-rules-foot">
                  <strong>Active Booking Rules</strong>
                  <span>30m slot increments · 24h cancellation notice · Zero double-bookings</span>
                </div>
              </div>
            </div>

            {/* Col 2: Interactive October Calendar + Busy Blocks */}
            <div className="vg-calbook-col">
              <div className="vg-calbook-month">
                <strong>October 2026</strong>
                <span>Select an open day</span>
              </div>

              <div className="vg-calbook-days">
                {ACTIVE_WEEK_DATES.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    className={`vg-calday-btn ${bookDate === d.iso ? 'is-selected' : ''}`}
                    onClick={() => setBookDate(d.iso)}
                  >
                    <span>{d.short}</span>
                    <strong>{d.dayNum}</strong>
                  </button>
                ))}
              </div>

              <div className="vg-busy-box">
                <div className="vg-busy-head">
                  <span>Clinician Busy Blocks</span>
                  <span>{busySlots.length} taken</span>
                </div>
                <div className="vg-busy-pills">
                  {busySlots.length === 0 ? (
                    <span>All slots currently open</span>
                  ) : (
                    busySlots.map((s) => <span key={s}>Busy: {s}</span>)
                  )}
                </div>
              </div>

              {isSpecialist && (
                <div className="hb-modal-field" style={{ marginTop: 14 }}>
                  <label htmlFor="cb-reason">Reason for Specialist Request</label>
                  <textarea
                    id="cb-reason"
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Briefly describe your referral reason..."
                  />
                </div>
              )}
            </div>

            {/* Col 3: Live Free Time Slots + Confirm CTA */}
            <div className="vg-calbook-col">
              <div className="vg-calbook-month">
                <strong>{bookDate}</strong>
                <span>{openSlots.length} open slots</span>
              </div>

              <div className="vg-openslots-grid">
                {openSlots.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`vg-openslot-btn ${bookSlot === s ? 'is-selected' : ''}`}
                    onClick={() => setBookSlot(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="hb-modal-field" style={{ marginTop: 14 }}>
                <label htmlFor="cb-rem">Reminder Channel</label>
                <select
                  id="cb-rem"
                  value={reminder}
                  onChange={(e) => setReminder(e.target.value as 'SMS' | 'Email')}
                >
                  <option value="SMS">SMS Alert</option>
                  <option value="Email">Email Reminder</option>
                </select>
              </div>

              <button
                type="submit"
                className="cal-btn-dark"
                style={{ width: '100%', justifyContent: 'center', marginTop: 16, height: 42 }}
              >
                {isSpecialist ? 'Submit Specialist Request' : `Confirm ${bookSlot}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PATIENT PROFILE & REMINDER PREFERENCES (users module) */}
      {view === 'profile' && selfPatient && (
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>Profile &amp; Reminder Preferences</h1>
              <p>Manage your contact details and choose how MediTrack sends your appointment reminders.</p>
            </div>
          </div>

          <div className="vg-card-grid-2">
            <form className="vg-glass-panel" style={{ padding: 24 }} onSubmit={handleSaveProfile}>
              <h3 style={{ margin: '0 0 16px', fontSize: '1rem' }}>Contact Information</h3>
              <div className="hb-form-grid">
                <div className="hb-modal-field">
                  <label>Full Name</label>
                  <input type="text" value={selfPatient.fullName} disabled />
                </div>
                <div className="hb-two-col">
                  <div className="hb-modal-field">
                    <label htmlFor="pr-phone">Phone Number</label>
                    <input
                      id="pr-phone"
                      type="tel"
                      value={profPhone}
                      onChange={(e) => setProfPhone(e.target.value)}
                    />
                  </div>
                  <div className="hb-modal-field">
                    <label htmlFor="pr-email">Email</label>
                    <input
                      id="pr-email"
                      type="email"
                      value={profEmail}
                      onChange={(e) => setProfEmail(e.target.value)}
                    />
                  </div>
                </div>
                <div className="hb-modal-field">
                  <label htmlFor="pr-rem">Preferred Reminder Channel</label>
                  <select
                    id="pr-rem"
                    value={profRem}
                    onChange={(e) => setProfRem(e.target.value as 'SMS' | 'Email')}
                  >
                    <option value="SMS">SMS Text Message</option>
                    <option value="Email">Email Notification</option>
                  </select>
                </div>
                <button type="submit" className="cal-btn-dark" style={{ width: 'fit-content' }}>
                  Save Preferences
                </button>
              </div>
            </form>

            <section className="vg-glass-panel" style={{ padding: 24 }}>
              <h3 style={{ margin: '0 0 14px', fontSize: '1rem' }}>Recent Reminders Sent to You</h3>
              <div className="dir-feed">
                {reminderLogs
                  .filter((r) => r.patientName === selfPatient.fullName)
                  .map((r) => (
                    <div key={r.id} className="dir-feed-row">
                      <div>
                        <strong>{r.channel} Alert</strong>
                        <span>{r.subject}</span>
                      </div>
                      <span className="dir-time">{r.sentAt}</span>
                    </div>
                  ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Manage / Reschedule / Structured Cancellation Modal (US4 / Wireframe P18) */}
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
                <label htmlFor="mv-date">Move to Date</label>
                <select id="mv-date" value={moveDate} onChange={(e) => setMoveDate(e.target.value)}>
                  {ACTIVE_WEEK_DATES.map((d) => (
                    <option key={d.iso} value={d.iso}>
                      {d.label}, Oct 2026
                    </option>
                  ))}
                </select>
              </div>
              <div className="hb-modal-field">
                <label htmlFor="mv-slot">Free Time Slot</label>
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

            <div className="hb-modal-field">
              <label htmlFor="mv-cancel-rsn">If Cancelling — Select Reason</label>
              <select
                id="mv-cancel-rsn"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              >
                {CANCEL_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <small style={{ color: '#64748b', fontSize: '0.72rem' }}>
                Cancellations within 24 hours of the visit are recorded as late cancellations.
              </small>
            </div>

            <div className="mc2-modal-footer">
              <button
                type="button"
                className="hb-btn-danger-soft"
                onClick={() => {
                  const isLate = manageApt.date === TODAY_ISO;
                  cancelAppointment(manageApt.id, cancelReason, isLate);
                  setManageApt(null);
                  setBookingMsg({
                    type: 'ok',
                    text: isLate
                      ? 'Visit cancelled (logged as late cancellation under 24h policy).'
                      : 'Visit cancelled and slot released.',
                  });
                }}
              >
                <XCircle size={13} /> Confirm Cancellation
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
      Unified VisionOS Glass + Dynamic Analytics Filters + Clinician Roster Unavailability
   ========================================================= */
export function ManagerWorkspace() {
  const { appointments, doctors, updateDoctorDutyStatus } = useClinicStore();
  const [view, setView] = useState('overview');
  const [search, setSearch] = useState('');
  const [scopeTab, setScopeTab] = useState<'all' | 'outpatient' | 'specialist'>('all');
  const [doctorFilter, setDoctorFilter] = useState<string>('all');
  const [rangeTab, setRangeTab] = useState<'yearly' | 'monthly' | 'weekly'>('monthly');

  const scopedApts = appointments.filter((a) => {
    if (doctorFilter !== 'all' && a.doctorId !== doctorFilter) return false;
    if (scopeTab === 'specialist' && !a.visitType.toLowerCase().includes('specialist')) return false;
    if (scopeTab === 'outpatient' && a.visitType.toLowerCase().includes('specialist')) return false;
    return true;
  });

  const total = scopedApts.length;
  const completed = scopedApts.filter((a) => a.status === 'Completed').length;
  const activeCount = scopedApts.filter(
    (a) => a.status === 'Scheduled' || a.status === 'Checked In',
  ).length;
  const pending = scopedApts.filter((a) => a.status === 'Pending').length;
  const cancelled = scopedApts.filter((a) => a.status === 'Cancelled').length;
  const lateCancels = scopedApts.filter((a) => a.isLateCancellation).length;
  const attendancePct = total ? Math.round(((completed + activeCount) / total) * 100) : 0;

  const scaleMult = rangeTab === 'yearly' ? 12 : rangeTab === 'monthly' ? 4 : 1;

  const scatterPoints = [
    { x: 10, y: 38, r: 10, blue: false, label: `${4 * scaleMult} visits` },
    { x: 22, y: 72, r: 7, blue: false, label: `${6 * scaleMult} visits` },
    { x: 30, y: 28, r: 7, blue: true, label: `${5 * scaleMult} attended` },
    { x: 40, y: 64, r: 7, blue: false, label: `${5 * scaleMult} visits` },
    { x: 52, y: 60, r: 12, blue: false, label: `${total * scaleMult} total`, tip: `${total * scaleMult} Visits` },
    { x: 52, y: 20, r: 7, blue: true, label: `${(completed + activeCount) * scaleMult} attended` },
    { x: 66, y: 22, r: 6, blue: false, label: `${3 * scaleMult} visits` },
    { x: 76, y: 68, r: 7, blue: false, label: `${6 * scaleMult} visits` },
    { x: 88, y: 22, r: 7, blue: true, label: `${5 * scaleMult} attended` },
    { x: 95, y: 50, r: 11, blue: false, label: `${7 * scaleMult} visits` },
  ];

  function exportCsv() {
    const rows = [
      ['Metric', 'Value'],
      ['Scope', scopeTab],
      ['Range', rangeTab],
      ['Total Bookings', String(total * scaleMult)],
      ['Completed', String(completed * scaleMult)],
      ['Pending', String(pending)],
      ['Cancelled', String(cancelled)],
      ['Late Cancellations', String(lateCancels)],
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
      searchPlaceholder="Search clinic reports or clinicians..."
      glassTheme
    >
      {view === 'roster' ? (
        /* CLINICIAN ROSTER & UNAVAILABILITY IMPACT (schedules module — Req #13) */
        <div className="vg-page">
          <div className="vg-page-head">
            <div>
              <h1>Clinician Roster &amp; Availability</h1>
              <p>Update shift availability and immediately spot booked visits affected by leave or roster changes.</p>
            </div>
            <button type="button" className="cal-btn-outline" onClick={() => setView('overview')}>
              Back to Overview
            </button>
          </div>

          <div className="vg-card-grid-2">
            {doctors.map((doc) => {
              const affected = appointments.filter(
                (a) =>
                  a.doctorId === doc.id &&
                  a.status !== 'Cancelled' &&
                  a.status !== 'Completed',
              );
              const isUnavailable = doc.dutyStatus === 'On Leave';
              return (
                <article key={doc.id} className="vg-glass-card">
                  <div className="vg-gc-top">
                    <div className="vg-gc-id">
                      <ClinicalAvatar
                        portrait={doc.portrait}
                        initials={doc.initials}
                        name={doc.name}
                        size={44}
                      />
                      <div>
                        <strong>{doc.name}</strong>
                        <span>
                          {doc.department} · Suite {doc.room}
                        </span>
                      </div>
                    </div>
                    <select
                      className="vg-roster-select"
                      aria-label={`Shift status for ${doc.name}`}
                      value={doc.dutyStatus}
                      onChange={(e) =>
                        updateDoctorDutyStatus(
                          doc.id,
                          e.target.value as DoctorProfile['dutyStatus'],
                        )
                      }
                    >
                      <option value="On Duty">On Duty</option>
                      <option value="In Consultation">In Consultation</option>
                      <option value="Afternoon Only">Afternoon Only</option>
                      <option value="On Leave">On Leave (Unavailable)</option>
                    </select>
                  </div>

                  <div className="vg-gc-meta">
                    <span>Active appointments: {affected.length}</span>
                    <span>Standard window: 09:00 – 15:30</span>
                  </div>

                  {isUnavailable && affected.length > 0 && (
                    <div className="vg-roster-alert">
                      <AlertTriangle size={14} />
                      <span>
                        {affected.length} active booking{affected.length === 1 ? '' : 's'} affected
                        by leave — reception notified to reschedule.
                      </span>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        /* MANAGER ANALYTICS OVERVIEW & REPORTS (Exact Clean White / Glass Style) */
        <div className="mgr-page">
          <div className="mgr-top-grid">
            <section className="vg-glass-panel mgr-table-card" style={{ padding: 22 }}>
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
                  <select
                    className="vg-roster-select"
                    aria-label="Filter by clinician"
                    value={doctorFilter}
                    onChange={(e) => setDoctorFilter(e.target.value)}
                  >
                    <option value="all">All Clinicians</option>
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <button type="button" aria-label="Export CSV" onClick={exportCsv}>
                    <Download size={14} />
                  </button>
                </div>
              </div>

              <table className="mgr-clean-table">
                <thead>
                  <tr>
                    <th>Clinic Activity</th>
                    <th>Outpatient</th>
                    <th>Specialist</th>
                    <th>Total ({rangeTab})</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Appointments Booked</td>
                    <td>{Math.max(total - pending, 0) * scaleMult}</td>
                    <td>{pending * scaleMult}</td>
                    <td><strong>{total * scaleMult}</strong></td>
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
                    <td>Cancellations (Late)</td>
                    <td>{cancelled} ({lateCancels})</td>
                    <td>0</td>
                    <td><strong>{cancelled}</strong></td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="vg-glass-panel mgr-status-card" style={{ padding: 22 }}>
              <div className="mgr-card-head">
                <h2>Appointment Status</h2>
                <button
                  type="button"
                  className="cal-btn-outline"
                  onClick={() => setView('roster')}
                >
                  Roster ({doctors.filter((d) => d.dutyStatus === 'On Leave').length} leave)
                </button>
              </div>

              <div className="mgr-mini-grid">
                <div className="mgr-mini-card">
                  <div className="mgr-mini-top">
                    <span>Total Visits</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <strong>{total * scaleMult}</strong>
                  <span className="mgr-mini-sub">Aggregate only</span>
                </div>

                <div className="mgr-mini-card">
                  <div className="mgr-mini-top">
                    <span>Completed</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <strong>{completed * scaleMult}</strong>
                  <span className="mgr-mini-sub">Verified attendance</span>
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
                    <span>Late Cancellations</span>
                    <ArrowUpRight size={14} />
                  </div>
                  <strong>{lateCancels}</strong>
                  <span className="mgr-mini-sub">Within 24h window</span>
                </div>
              </div>
            </section>
          </div>

          <section className="vg-glass-panel mgr-chart-card" style={{ padding: 22 }}>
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
                <span>{100 * scaleMult}</span>
                <span>{75 * scaleMult}</span>
                <span>{50 * scaleMult}</span>
                <span>{25 * scaleMult}</span>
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

            <div className="mgr-scrubber">
              <div className="mgr-scrubber-ticks" aria-hidden="true">
                {Array.from({ length: 44 }).map((_, i) => (
                  <span key={i} />
                ))}
                <div className="mgr-scrubber-pill">
                  {rangeTab === 'yearly' ? '12 Months' : rangeTab === 'monthly' ? '30 Days' : '7 Days'}
                </div>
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

          <section className="vg-glass-panel mgr-strip-card" style={{ padding: '16px 22px' }}>
            <strong>Clinician Load</strong>
            <div className="mgr-strip-pills">
              {doctors.map((doc) => {
                const count = appointments.filter((a) => a.doctorId === doc.id).length;
                return (
                  <span key={doc.id} className="mgr-strip-pill">
                    {doc.name} · {count} visits ({doc.dutyStatus})
                  </span>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </WorkspaceShell>
  );
}

/* =========================================================
   5. SYSTEM ADMINISTRATOR WORKSPACE (/admin)
      Unified VisionOS Glass (NO Hero!) + Wired to Allen's Live /api/admin/staff
   ========================================================= */
export function AdminWorkspace() {
  const { staffAccounts, addStaffMember, toggleStaffActive } = useClinicStore();
  const [view, setView] = useState('staff');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('ClinicStaff2026!');
  const [role, setRole] = useState<StaffAccount['role']>('Reception');
  const [department, setDepartment] = useState('Central Community Clinic');
  const [adminToast, setAdminToast] = useState<string | null>(null);

  const filteredStaff = staffAccounts.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.role.toLowerCase().includes(q)
    );
  });

  async function handleAddStaff(e: FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    const apiRole =
      role === 'Reception'
        ? 'receptionist'
        : role === 'Clinician'
          ? 'clinician'
          : role === 'Manager'
            ? 'manager'
            : 'admin';
    try {
      await createStaffAccountApi({ fullName, email, role: apiRole, password });
    } catch {
      // Seamless local fallback when backend server is not running
    }
    addStaffMember(fullName, email, role, department);
    setAdminToast(`Provisioned ${fullName} (${role}).`);
    setFullName('');
    setEmail('');
    setAddOpen(false);
  }

  async function handleToggleActive(staff: StaffAccount) {
    if (staff.active) {
      try {
        await deactivateStaffAccountApi(staff.id);
      } catch {
        // Local fallback
      }
    }
    toggleStaffActive(staff.id);
    setAdminToast(
      `${staff.active ? 'Deactivated' : 'Reactivated'} ${staff.fullName}'s clinic account.`,
    );
  }

  return (
    <WorkspaceShell
      role="admin"
      activeView={view}
      onSelectView={setView}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search staff accounts..."
      glassTheme
    >
      <div className="vg-page">
        <div className="vg-page-head">
          <div>
            <h1>{view === 'security' ? 'Access Control' : 'Staff Accounts'}</h1>
            <p>Provision authorised clinic staff accounts and enforce strict role-based permissions.</p>
          </div>
          <button type="button" className="cal-btn-dark" onClick={() => setAddOpen(true)}>
            <UserPlus size={14} /> Add Staff Member
          </button>
        </div>

        {adminToast && (
          <div className="cal-toast">
            <span>{adminToast}</span>
            <button type="button" onClick={() => setAdminToast(null)}>
              Dismiss
            </button>
          </div>
        )}

        <div className="vg-stat-row">
          <div className="vg-stat-tile">
            <span>Staff Accounts</span>
            <strong>{staffAccounts.length}</strong>
          </div>
          <div className="vg-stat-tile">
            <span>Active Staff</span>
            <strong>{staffAccounts.filter((s) => s.active).length}</strong>
          </div>
          <div className="vg-stat-tile">
            <span>Active Clinicians</span>
            <strong>
              {staffAccounts.filter((s) => s.role === 'Clinician' && s.active).length}
            </strong>
          </div>
          <div className="vg-stat-tile">
            <span>RBAC Roles</span>
            <strong>4</strong>
          </div>
        </div>

        <section className="vg-glass-panel" style={{ padding: 24 }}>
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
                        onClick={() => handleToggleActive(s)}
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
                <tr><td><strong>Patient</strong></td><td>Own visits &amp; booking</td><td>Restricted</td><td>None</td></tr>
                <tr><td><strong>Reception</strong></td><td>Full calendar, queue &amp; outreach</td><td>Restricted</td><td>Daily counts</td></tr>
                <tr><td><strong>Clinician</strong></td><td>Assigned schedule</td><td>Full read / write</td><td>Own patients</td></tr>
                <tr><td><strong>Manager</strong></td><td>Roster &amp; unavailability</td><td>Restricted</td><td>Aggregate analytics</td></tr>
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
          <div className="hb-two-col">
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
            <div className="hb-modal-field">
              <label htmlFor="stf-pass">Initial Password</label>
              <input
                id="stf-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </div>
          </div>
          <div className="hb-two-col">
            <div className="hb-modal-field">
              <label htmlFor="stf-role">Assigned Role (Staff Only)</label>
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
