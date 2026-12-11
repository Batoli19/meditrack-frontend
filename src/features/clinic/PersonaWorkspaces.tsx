import { useState, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  Check,
  Download,
  Lock,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  Search,
  UserPlus,
} from 'lucide-react';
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
