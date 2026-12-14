import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Building2,
  Calendar,
  ChevronRight,
  Clock,
  HelpCircle,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Minus,
  Phone,
  Play,
  Plus,
  Search,
  Settings,
  SquarePen,
  User,
  X,
} from 'lucide-react';
import { MediTrackLogo } from '../../components/BrandLogo';
import { BookingTransitionOverlay } from '../../components/BookingTransitionOverlay';
import { useRouter } from '../../components/router';
import { CookieSettingsButton } from '../../components/CookiePreferences';

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'How does MediTrack prevent double-bookings?',
    answer:
      'Every appointment slot is checked against the selected health care specialist’s live rota before confirmation. When reception drags a visit to a new time or books a walk-in, the schedule desk blocks overlapping slots automatically.',
  },
  {
    question: 'Who can see my private medical diagnosis and clinical notes?',
    answer:
      'Strict role-based access control (RBAC) restricts medical diagnoses and consultation notes to licensed health care specialists only. Receptionists see scheduling details, Practice Managers see aggregate metrics, and Patients see only their own visits.',
  },
  {
    question: 'How do SMS, call, and email reminders work?',
    answer:
      'From any appointment card on the Schedule Desk, reception can open the focus view and trigger an SMS, phone call, or email reminder in one click so patients arrive prepared and no-shows stay low.',
  },
  {
    question: 'Can receptionists reschedule appointments quickly?',
    answer:
      'Yes. Receptionists can drag and drop any appointment block across health care specialist columns or time slots on the live Schedule Desk, with instant conflict validation and zero page reloads.',
  },
  {
    question: 'What do Practice Managers and Administrators see?',
    answer:
      'Practice Managers get an executive Overview and Reports workspace tracking clinic utilization, completion rates, and health care specialist load. Administrators manage staff accounts and role permissions without viewing patient medical notes.',
  },
  {
    question: 'Is MediTrack ready for both patients and clinic staff?',
    answer:
      'Yes. Patients sign in to view their own visits and request new appointments, while Receptionists, Health care specialists, Managers, and Administrators each get a dedicated workspace tailored to their daily workflow.',
  },
];

const QUICK_PROMPTS: { label: string; reply: string }[] = [
  {
    label: 'Book a checkup',
    reply:
      'Dr. Kabelo Dube (Cardiology) and Dr. Amara Ndlovu (Family Medicine) have open slots tomorrow at 09:00 and 11:00.',
  },
  {
    label: "What's private?",
    reply:
      'Only your assigned health care specialist can view or edit medical diagnoses and clinical notes. Reception sees booking times only.',
  },
  {
    label: 'Clinic hours',
    reply:
      'Central Community Clinic is open Mon–Fri, 08:00–17:00, with automated SMS & call reminders before every visit.',
  },
];

const CLINIC_SLOT_BARS = [
  { day: 'M', h: 10, offset: 2, strong: false },
  { day: 'T', h: 13, offset: 3, strong: false },
  { day: 'W', h: 15, offset: 4, strong: true },
  { day: 'T', h: 12, offset: 3, strong: false },
  { day: 'F', h: 14, offset: 4, strong: false },
];

function FourPointStar({ size = 16, color = 'currentColor' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden="true">
      <path d="M12 2C12.55 7.6 16.4 11.45 22 12C16.4 12.55 12.55 16.4 12 22C11.45 16.4 7.6 12.55 2 12C7.6 11.45 11.45 7.6 12 2Z" />
    </svg>
  );
}

export function LandingPage() {
  const { navigate } = useRouter();
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  // Collapsed pill ("Ask Naledi · Clinic Guide") is the default hero state
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [assistantFocused, setAssistantFocused] = useState<boolean>(false);
  const [bookingLoading, setBookingLoading] = useState<boolean>(false);
  const [promptInput, setPromptInput] = useState<string>('');
  const [assistantReply, setAssistantReply] = useState<string | null>(null);
  const assistantInputRef = useRef<HTMLInputElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  function triggerBookingNav(target: string) {
    setBookingLoading(true);
    window.setTimeout(() => {
      setBookingLoading(false);
      navigate(target);
    }, 1000);
  }

  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleAskSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = promptInput.trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    if (lower.includes('private') || lower.includes('privacy') || lower.includes('note')) {
      setAssistantReply(QUICK_PROMPTS[1].reply);
    } else if (lower.includes('hour') || lower.includes('open') || lower.includes('time')) {
      setAssistantReply(QUICK_PROMPTS[2].reply);
    } else {
      setAssistantReply(
        `Checked today’s live clinic rota for "${trimmed}" — next open slot is 10:00 AM with Dr. Lerato Moagi.`,
      );
    }
    setPromptInput('');
  }

  function focusHeroAssistant() {
    setAssistantOpen(true);
    setAssistantFocused(true);
    heroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => {
      assistantInputRef.current?.focus();
    }, 420);
    window.setTimeout(() => {
      setAssistantFocused(false);
    }, 1800);
  }

  return (
    <div className="ml-page">
      <BookingTransitionOverlay
        open={bookingLoading}
        label="Opening MediTrack booking portal..."
      />
      {/* ====================================================================
          1. ELECTRIC AZURE BLUE HERO (Haptici-Inspired Editorial Canvas)
         ==================================================================== */}
      <div className="ml-hero-outer">
        <section ref={heroRef} className="ml-hero" aria-label="MediTrack Hero">
          {/* Exact Delicate White Orbital Arc Curves matching Haptici reference */}
          <svg
            className="ml-hero-arcs"
            viewBox="0 0 1440 810"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="80" cy="-20" r="425" stroke="rgba(255,255,255,0.52)" strokeWidth="1" />
            <circle cx="775" cy="705" r="565" stroke="rgba(255,255,255,0.44)" strokeWidth="1" />
          </svg>

          <header
            className="ml-nav"
            onKeyDown={(event) => {
              if (event.key === 'Escape' && menuOpen) {
                setMenuOpen(false);
                menuButtonRef.current?.focus();
              }
            }}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) setMenuOpen(false);
            }}
          >
            <a
              href="/"
              className="ml-brand-lockup"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <MediTrackLogo variant="light" iconSize={26} fontSize="1.18rem" />
            </a>

            <button
              ref={menuButtonRef}
              type="button"
              className="ml-nav-toggle"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="homepage-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

            <div
              id="homepage-navigation"
              className={`ml-nav-right-group${menuOpen ? ' is-open' : ''}`}
              onClick={(event) => {
                if ((event.target as HTMLElement).closest('button')) setMenuOpen(false);
              }}
            >
              <nav className="ml-nav-links" aria-label="Primary navigation">
                <button type="button" className="ml-nav-link" onClick={() => scrollToSection('schedule-desk')}>
                  HOME ▾
                </button>
                <button type="button" className="ml-nav-link" onClick={() => scrollToSection('schedule-desk')}>
                  DOCTORS
                </button>
                <button type="button" className="ml-nav-link" onClick={() => scrollToSection('records')}>
                  CLINICS
                </button>
                <button type="button" className="ml-nav-link" onClick={() => navigate('/demo')}>
                  Try demo
                </button>
                <button type="button" className="ml-nav-link" onClick={() => navigate('/login')}>
                  LOGIN
                </button>
              </nav>

              <span className="ml-nav-divider" aria-hidden="true" />

              <button
                type="button"
                className="ml-nav-icon-btn"
                aria-label="Open Reception Schedule"
                onClick={() => navigate('/reception')}
              >
                <Calendar size={17} />
              </button>

              <button type="button" className="ml-nav-cta" onClick={() => triggerBookingNav('/patient')}>
                <span>Book an Appointment</span>
                <span className="ml-nav-cta-dot" aria-hidden="true">
                  <Play size={11} fill="currentColor" />
                </span>
              </button>
            </div>
          </header>

          <div className="ml-hero-mid">
            <button
              type="button"
              className="ml-hero-kicker"
              onClick={() => scrollToSection('schedule-desk')}
            >
              <span>EMERGENCY CARE</span>
              <ArrowDownRight size={15} />
            </button>

            <p className="ml-hero-mid-copy">
              Access Conflict-Free Clinic Healthcare From The Comfort Of Your Home. Our Platform
              Connects You With Certified Clinic Specialists For Scheduled Consultations,
              Role-Locked Records, And Automated Reminders.
            </p>
          </div>

          <div className="ml-hero-wordmark-row">
            <h1 className="ml-hero-giant-word">MediTrack</h1>
          </div>

          <button
            type="button"
            className="ml-hero-glass-pill"
            onClick={() => triggerBookingNav('/patient')}
          >
            <span className="ml-hero-pill-avatars" aria-hidden="true">
              <img src="/assets/login-doctor.jpg" alt="" className="ml-hero-pill-photo" />
              <span className="ml-hero-pill-user">
                <User size={17} />
              </span>
            </span>
            <span className="ml-hero-pill-label">FIND SPECIALIST</span>
            <span className="ml-hero-pill-arrow" aria-hidden="true">
              <ArrowUpRight size={17} />
            </span>
          </button>

          {/* Expandable Ask Naledi modal-drawer ONLY when triggered from FAQ */}
          {assistantOpen && (
            <div className="ml-assistant-position">
              <aside
                className={`ml-assistant-shell${assistantFocused ? ' is-focused' : ''}`}
                aria-label="Clinic Care Guide"
              >
                <div className="ml-assistant-card">
                  <div className="ml-assistant-head">
                    <div className="ml-assistant-id">
                      <img
                        src="/assets/login-doctor.jpg"
                        alt="Naledi, Clinic Care Guide"
                        className="ml-assistant-avatar"
                      />
                      <div>
                        <div className="ml-assistant-name">Naledi</div>
                        <div className="ml-assistant-role">Clinic Care Guide</div>
                      </div>
                    </div>
                    <div className="ml-assistant-actions">
                      <button
                        type="button"
                        className="ml-assistant-new"
                        onClick={() => {
                          setAssistantReply(null);
                          setPromptInput('');
                        }}
                      >
                        <SquarePen size={10} />
                        New Session
                      </button>
                      <button
                        type="button"
                        className="ml-assistant-close"
                        aria-label="Minimize guide"
                        onClick={() => setAssistantOpen(false)}
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>

                  <div className="ml-assistant-lower">
                    <div className="ml-assistant-copy">
                      <FourPointStar size={16} color="#3b86ff" />
                      <h2 className="ml-assistant-heading">
                        I can help you
                        <br />
                        plan your visit.
                      </h2>
                      <p className="ml-assistant-sub">
                        Ask what your appointment includes
                      </p>
                    </div>

                    {assistantReply && (
                      <div className="ml-assistant-reply">{assistantReply}</div>
                    )}

                    <div className="ml-assistant-chips">
                      {QUICK_PROMPTS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          className="ml-assistant-chip"
                          onClick={() => setAssistantReply(item.reply)}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    <form className="ml-assistant-form" onSubmit={handleAskSubmit}>
                      <input
                        ref={assistantInputRef}
                        type="text"
                        className="ml-assistant-input"
                        placeholder="My morning slot needs rescheduling"
                        value={promptInput}
                        onChange={(e) => setPromptInput(e.target.value)}
                      />
                      <button type="submit" className="ml-assistant-send" aria-label="Send question">
                        <ChevronRight size={14} />
                      </button>
                    </form>
                  </div>
                </div>

                <div className="ml-assistant-footer">
                  <span>Next step</span>
                  <button
                    type="button"
                    className="ml-assistant-next"
                    onClick={() => navigate('/register')}
                  >
                    Book your clinic visit
                    <ChevronRight size={12} />
                  </button>
                </div>
              </aside>
            </div>
          )}
        </section>
      </div>

      {/* ====================================================================
          2. MEDITRACK SYSTEM CALENDAR SHOWCASE (Body Section)
         ==================================================================== */}
      <section id="schedule-desk" className="ml-section">
        <div className="ml-flow-header">
          <div>
            <div className="ml-eyebrow">THE SCHEDULE DESK</div>
            <h2 className="ml-display-h2">
              A connected visit,
              <span className="ml-display-muted">not a paper queue.</span>
            </h2>
          </div>
          <p className="ml-flow-intro">
            Drag-and-drop health care specialist columns, instant clash protection, 3D hover details, and
            one-click SMS, call, or email reminders in one unified desk.
          </p>
        </div>

        <div className="ml-calendar-mat">
          <div className="ml-calendar-window" aria-label="MediTrack System Schedule Calendar">
            <div className="ml-window-chrome">
              <div className="ml-window-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="ml-window-url">meditrack.bw / reception / schedule-desk</div>
              <button
                type="button"
                className="ml-window-open-btn"
                onClick={() => navigate('/reception')}
              >
                Open Full Desk
                <ChevronRight size={12} />
              </button>
            </div>

            <div className="ml-sys-shell">
              {/* Authentic MediTrack System Sidebar */}
              <aside className="ml-sys-sidebar" aria-hidden="true">
                <div className="ml-sys-sidebar-top">
                  <div className="ml-sys-brand-row">
                    <MediTrackLogo variant="dark" iconSize={22} fontSize="0.98rem" />
                  </div>
                  <div className="ml-sys-nav">
                    <button
                      type="button"
                      className="ml-sys-nav-item is-active"
                      onClick={() => navigate('/reception')}
                    >
                      <Calendar size={15} />
                      <span>Schedule Desk</span>
                    </button>
                    <button
                      type="button"
                      className="ml-sys-nav-item"
                      onClick={() => navigate('/reception')}
                    >
                      <Clock size={15} />
                      <span>Appointments</span>
                    </button>
                  </div>
                </div>

                <div className="ml-sys-nav-bottom">
                  <button
                    type="button"
                    className="ml-sys-nav-item"
                    onClick={() => navigate('/reception')}
                  >
                    <Settings size={15} />
                    <span>Settings</span>
                  </button>
                  <button
                    type="button"
                    className="ml-sys-nav-item"
                    onClick={() => navigate('/reception')}
                  >
                    <HelpCircle size={15} />
                    <span>Help Center</span>
                  </button>
                  <button
                    type="button"
                    className="ml-sys-nav-item"
                    onClick={() => navigate('/login')}
                  >
                    <LogOut size={15} />
                    <span>Log out</span>
                  </button>
                </div>
              </aside>

              {/* Authentic MediTrack System Calendar */}
              <div className="ml-sys-main">
                <div className="ml-sys-topbar">
                  <div className="ml-sys-search">
                    <Search size={13} />
                    <span>Search schedule, patient, or health care specialist...</span>
                  </div>
                  <div className="ml-sys-topbar-right">
                    <span className="ml-sys-bell">
                      <Bell size={14} />
                    </span>
                    <span className="ml-sys-initials">SM</span>
                  </div>
                </div>

                <div className="ml-sys-canvas">
                  <a href="/login">View my appointments</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          3. HAND-HELD SILVER IPHONE 15 PRO SHOWCASE (100% MediTrack Mobile UI)
         ==================================================================== */}
      <section id="records" className="ml-records-band">
        <div className="ml-records-inner">
          <h2 className="ml-serif-h2">
            All your clinic visits
            <br />
            in one place
          </h2>
          <p className="ml-records-sub">
            MediTrack brings your booked slots, health care specialist follow-ups, and dashboard or email reminders
            together, so you can manage every visit without the chaos.
          </p>

          <div className="ml-records-ctas">
            <button
              type="button"
              className="ml-store-btn"
              onClick={() => navigate('/patient')}
            >
              <span>Patient Portal</span>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.115 1.85-1.01 2.96 1.07.08 2.16-.53 2.83-1.34Z" />
              </svg>
            </button>
            <span className="ml-records-or">Or</span>
            <button
              type="button"
              className="ml-store-btn"
              onClick={() => navigate('/login')}
            >
              <span>Staff Desk</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M3.6 2.4c-.3.3-.5.8-.5 1.4v16.4c0 .6.2 1.1.5 1.4l.1.1 9.2-9.2v-.2L3.7 2.3l-.1.1zm12.3 12.4-3.1-3.1v-.2l3.1-3.1.1.1 3.6 2.1c1 .6 1 1.5 0 2.1l-3.7 2.1zm-.1.8L12.6 12.4 3.4 21.6c.3.4.9.4 1.6 0l10.8-6zm0-7.2L5 2.4c-.7-.4-1.3-.4-1.6 0l9.2 9.2 3.2-3.2z" />
              </svg>
            </button>
          </div>

          {/* Studio Hand Holding Brushed Silver iPhone 15 Pro */}
          <div className="ml-hand-phone-stage">
            <img
              src="/assets/iphone-15-hand.jpg"
              alt="Hand holding silver iPhone 15 showing MediTrack patient visits"
              className="ml-hand-phone-img"
            />

            {/* Precision-mapped Retina MediTrack iOS Screen */}
            <div className="ml-iphone-screen-overlay">
              <div>
                <div className="ml-ios-statusbar">
                  <span>9:41</span>
                  <span className="ml-ios-status-icons" aria-hidden="true">
                    <svg width="11" height="8" viewBox="0 0 16 11" fill="currentColor">
                      <rect x="0" y="7" width="2.5" height="4" rx="0.8" />
                      <rect x="4" y="5" width="2.5" height="6" rx="0.8" />
                      <rect x="8" y="2.5" width="2.5" height="8.5" rx="0.8" />
                      <rect x="12" y="0" width="2.5" height="11" rx="0.8" />
                    </svg>
                    <svg width="14" height="8" viewBox="0 0 22 11" fill="currentColor">
                      <rect x="0.5" y="0.5" width="18" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
                      <rect x="2" y="2" width="14" height="7" rx="1.2" />
                      <rect x="19.5" y="3.5" width="1.8" height="4" rx="0.9" />
                    </svg>
                  </span>
                </div>

                <div className="ml-ios-navbar">
                  <Menu size={10} strokeWidth={1.8} />
                  <MediTrackLogo variant="dark" iconSize={13} fontSize="0.66rem" />
                  <Plus size={10} strokeWidth={1.8} />
                </div>
              </div>

              <div className="ml-ios-thread">
                <div className="ml-ios-msg-user">
                  Hey Naledi, is my morning clinic visit confirmed &amp; which suite?
                </div>

                <div className="ml-ios-msg-bot">
                  Confirmed — you&apos;re booked <strong>Today at 09:00 AM</strong> with{' '}
                  <strong>Dr. Kabelo Dube</strong> in Suite 2A. SMS reminder sent.
                </div>

                <div className="ml-ios-vitals-card">
                  <div className="ml-ios-vitals-top">
                    <span className="ml-ios-vitals-badge">
                      <i />
                      Next Clinic Visit
                    </span>
                    <span style={{ color: '#a8a29e', fontWeight: 400 }}>Suite 2A &rsaquo;</span>
                  </div>
                  <div className="ml-ios-vitals-row">
                    <div>
                      <div className="ml-ios-vitals-num">09:00 AM</div>
                      <div className="ml-ios-vitals-sub">Dr. Kabelo Dube &middot; Cardiology</div>
                    </div>
                    <div className="ml-ios-candles" aria-hidden="true">
                      {CLINIC_SLOT_BARS.map((bar, idx) => (
                        <div key={`${bar.day}-${idx}`} className="ml-ios-candle">
                          <div
                            className={`ml-ios-candle-stick${bar.strong ? ' is-strong' : ''}`}
                            style={{ height: `${bar.h}px`, marginBottom: `${bar.offset}px` }}
                          />
                          <span>{bar.day}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="ml-ios-mini-pill-row">
                  <span>
                    <strong>SMS &amp; Call Alert</strong> &middot; Active
                  </span>
                  <span style={{ color: '#16a34a', fontWeight: 600 }}>Checked In</span>
                </div>
              </div>

              <div>
                <div className="ml-ios-composer">
                  <span>+ &nbsp; Reschedule or ask Naledi</span>
                  <span className="ml-ios-wave">
                    <ChevronRight size={8} />
                  </span>
                </div>

                <div className="ml-ios-keyboard" aria-hidden="true">
                  <div className="ml-ios-krow">
                    {['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'].map((k) => (
                      <span key={k} className="ml-ios-k">
                        {k}
                      </span>
                    ))}
                  </div>
                  <div className="ml-ios-krow" style={{ padding: '0 7px' }}>
                    {['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'].map((k) => (
                      <span key={k} className="ml-ios-k">
                        {k}
                      </span>
                    ))}
                  </div>
                  <div className="ml-ios-krow">
                    <span className="ml-ios-k is-fn">&uarr;</span>
                    {['z', 'x', 'c', 'v', 'b', 'n', 'm'].map((k) => (
                      <span key={k} className="ml-ios-k">
                        {k}
                      </span>
                    ))}
                    <span className="ml-ios-k is-fn">&#x232B;</span>
                  </div>
                  <div className="ml-ios-krow">
                    <span className="ml-ios-k is-fn">ABC</span>
                    <span className="ml-ios-k is-space">space</span>
                    <span className="ml-ios-k is-return">&#x21B5;</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          4. MINIMALIST EDITORIAL FAQ + ASK NALEDI
         ==================================================================== */}
      <section id="faq" className="ml-section">
        <div className="ml-faq-grid">
          <div className="ml-faq-left">
            <div>
              <div className="ml-eyebrow">FAQ</div>
              <h2 className="ml-display-h2">
                Questions,
                <span className="ml-display-muted">answered.</span>
              </h2>
              <p className="ml-faq-sub">
                Still unsure? Our reception team and physicians reply within one business day.
              </p>
            </div>

            <div className="ml-ask-card">
              <div className="ml-ask-card-top">
                <img
                  src="/assets/login-doctor.jpg"
                  alt="Naledi Clinic Guide"
                  className="ml-ask-avatar"
                />
                <FourPointStar size={18} color="#ffffff" />
              </div>
              <h3 className="ml-ask-title">Ask Naledi</h3>
              <p className="ml-ask-desc">
                Our clinic guide answers in seconds, and hands off to reception when it matters.
              </p>
              <button type="button" className="ml-ask-btn" onClick={focusHeroAssistant}>
                Start a chat
                <ChevronRight size={12} />
              </button>
            </div>
          </div>

          <div className="ml-faq-list">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={item.question} className={`ml-faq-item${isOpen ? ' is-open' : ''}`}>
                  <button
                    type="button"
                    className="ml-faq-trigger"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                  >
                    <span className="ml-faq-q">{item.question}</span>
                    <span className="ml-faq-icon" aria-hidden="true">
                      {isOpen ? <Minus size={13} /> : <Plus size={13} />}
                    </span>
                  </button>
                  {isOpen && <div className="ml-faq-a">{item.answer}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ====================================================================
          4.5. DUAL-PHONE DOCTOR SHOWCASE BAND (Mednexa-Inspired, Azure Palette)
         ==================================================================== */}
      <section className="ml-dualphone-band" aria-label="MediTrack Mobile Experience">
        <div className="ml-dualphone-stage">
          {/* Giant Gradient Watermark Behind Bottom of Phones */}
          <div className="ml-dualphone-watermark" aria-hidden="true">
            MediTrack
          </div>

          <div className="ml-dualphone-pair">
            {/* LEFT SILVER IPHONE 15 PRO: Patient Home + Live Clinic Doctors */}
            <div className="ml-ip15-frame ml-ip15-frame--left">
              <span className="ml-ip15-btn ml-ip15-btn--action" aria-hidden="true" />
              <span className="ml-ip15-btn ml-ip15-btn--volup" aria-hidden="true" />
              <span className="ml-ip15-btn ml-ip15-btn--voldown" aria-hidden="true" />
              <span className="ml-ip15-btn ml-ip15-btn--power" aria-hidden="true" />
              <div className="ml-ip15-bezel">
                <div className="ml-mphone">
                  <div className="ml-mphone-status">
                    <span>9:41</span>
                    <span className="ml-mphone-island">
                      <i className="ml-mphone-lens" />
                    </span>
                    <span className="ml-mphone-sig">5G</span>
                  </div>

                  <div className="ml-mphone-head">
                    <div className="ml-mphone-user">
                      <img
                        src="/assets/people/pat-naledi.jpg"
                        alt="Naledi Mokoena"
                        className="ml-mphone-uav"
                      />
                      <div>
                        <strong>Oct 21, Wed</strong>
                        <span>Care plan active</span>
                      </div>
                    </div>
                    <div className="ml-mphone-hicons">
                      <Search size={13} />
                      <Bell size={13} />
                    </div>
                  </div>

                  <h3 className="ml-mphone-greet">
                    Good morning,
                    <br />
                    Naledi.
                  </h3>

                  <div className="ml-mphone-tabs">
                    <span className="is-active">All</span>
                    <span>Cardiology</span>
                    <span>Pediatrics</span>
                  </div>

                  <div className="ml-mphone-secrow">
                    <strong>Available Health care specialists</strong>
                    <span>4 on duty</span>
                  </div>

                  <div className="ml-mphone-doclist">
                    <div className="ml-mphone-doccard">
                      <img
                        src="/assets/people/doc-dube.jpg"
                        alt="Dr. Kabelo Dube"
                        className="ml-mphone-docav"
                      />
                      <div className="ml-mphone-docinfo">
                        <strong>Dr. Kabelo Dube</strong>
                        <span>Cardiology · Suite H00104</span>
                      </div>
                      <button
                        type="button"
                        className="ml-mphone-callbtn"
                        aria-label="Book with Dr. Kabelo Dube"
                        onClick={() => triggerBookingNav('/patient')}
                      >
                        <Phone size={11} />
                      </button>
                    </div>

                    <div className="ml-mphone-doccard">
                      <img
                        src="/assets/people/doc-moagi.jpg"
                        alt="Dr. Lerato Moagi"
                        className="ml-mphone-docav"
                      />
                      <div className="ml-mphone-docinfo">
                        <strong>Dr. Lerato Moagi</strong>
                        <span>Pediatrics · Suite H00108</span>
                      </div>
                      <button
                        type="button"
                        className="ml-mphone-callbtn"
                        aria-label="Book with Dr. Lerato Moagi"
                        onClick={() => triggerBookingNav('/patient')}
                      >
                        <Phone size={11} />
                      </button>
                    </div>
                  </div>

                  <div className="ml-mphone-dock">
                    <span className="ml-mphone-dock-active">Home</span>
                    <Calendar size={13} />
                    <Mail size={13} />
                    <User size={13} />
                  </div>
                  <div className="ml-mphone-homebar" aria-hidden="true" />
                </div>
              </div>
            </div>

            {/* RIGHT SILVER IPHONE 15 PRO: Doctor Profile + Live Slot Picker + Floating Card */}
            <div className="ml-mphone-wrap-right">
              <div className="ml-ip15-frame">
                <span className="ml-ip15-btn ml-ip15-btn--action" aria-hidden="true" />
                <span className="ml-ip15-btn ml-ip15-btn--volup" aria-hidden="true" />
                <span className="ml-ip15-btn ml-ip15-btn--voldown" aria-hidden="true" />
                <span className="ml-ip15-btn ml-ip15-btn--power" aria-hidden="true" />
                <div className="ml-ip15-bezel">
                  <div className="ml-mphone ml-mphone--right">
                    <div className="ml-mphone-status">
                      <span>9:41</span>
                      <span className="ml-mphone-island">
                        <i className="ml-mphone-lens" />
                      </span>
                      <span className="ml-mphone-sig">5G</span>
                    </div>

                    <div className="ml-mphone-profbar">
                      <ChevronRight size={13} style={{ transform: 'rotate(180deg)' }} />
                      <span>Doctor Profile</span>
                      <span>&hellip;</span>
                    </div>

                    <div className="ml-mphone-docbanner">
                      <div className="ml-mphone-docbanner-copy">
                        <strong>
                          Dr. Amara
                          <br />
                          Ndlovu
                        </strong>
                        <span>Family Physician</span>
                        <small>Central Community Clinic · 4.9 ★</small>
                      </div>
                      <img
                        src="/assets/people/doc-ndlovu.jpg"
                        alt="Dr. Amara Ndlovu"
                        className="ml-mphone-docbanner-img"
                      />
                    </div>

                    <div className="ml-mphone-feeline">
                      <div>
                        <strong>Free</strong> <span>community clinic visit</span>
                      </div>
                      <div className="ml-mphone-feeicons">
                        <span><Mail size={11} /></span>
                        <span><Phone size={11} /></span>
                      </div>
                    </div>

                    <div className="ml-mphone-pickhead">
                      <strong>Pick a day</strong>
                      <span>Oct 2026</span>
                    </div>
                    <div className="ml-mphone-days">
                      <span><em>Mon</em><b>19</b></span>
                      <span><em>Tue</em><b>20</b></span>
                      <span className="is-active"><em>Wed</em><b>21</b></span>
                      <span><em>Thu</em><b>22</b></span>
                      <span><em>Fri</em><b>23</b></span>
                    </div>

                    <div className="ml-mphone-pickhead">
                      <strong>Pick a time</strong>
                      <span>Free slots</span>
                    </div>
                    <div className="ml-mphone-times">
                      <span>09:00</span>
                      <span className="is-active">10:00</span>
                      <span>11:00</span>
                      <span>14:00</span>
                    </div>

                    <button
                      type="button"
                      className="ml-mphone-confirm"
                      onClick={() => triggerBookingNav('/patient')}
                    >
                      Confirm appointment
                    </button>
                    <div className="ml-mphone-homebar" aria-hidden="true" />
                  </div>
                </div>
              </div>

              {/* Floating Pop-Out Live Clinic Card */}
              <div className="ml-mphone-popcard">
                <div className="ml-mphone-pophead">
                  <strong>Slot confirmed · SMS active</strong>
                  <Calendar size={12} />
                </div>
                <div className="ml-mphone-popdoc">
                  <img src="/assets/people/doc-ndlovu.jpg" alt="" />
                  <div>
                    <strong>Dr. Amara Ndlovu</strong>
                    <span>General Care · 10:00 AM</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ====================================================================
          5. PURE BLACK ARCHITECTURAL FOOTER
         ==================================================================== */}
      <footer className="ml-footer">
        <div className="ml-footer-inner">
          <div className="ml-footer-grid">
            <div>
              <div className="ml-footer-brand">
                <MediTrackLogo variant="light" iconSize={38} fontSize="2rem" />
              </div>
              <p className="ml-footer-blurb">
                Central Community Clinic Portal Offers Conflict-Free Scheduling, Automated
                Reminders, And Role-Based Clinical Care Designed Around Patient Privacy.
              </p>
              <div className="ml-footer-socials">
                <a href="#schedule-desk" className="ml-footer-social" aria-label="Facebook">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2C6.477 2 2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12c0-5.523-4.477-10-10-10Z" />
                  </svg>
                </a>
                <a href="#records" className="ml-footer-social" aria-label="X">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
                  </svg>
                </a>
                <a href="#faq" className="ml-footer-social" aria-label="Instagram">
                  <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
                <a href="#faq" className="ml-footer-social" aria-label="YouTube">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
                  </svg>
                </a>
                <a href="#faq" className="ml-footer-social" aria-label="TikTok">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.298 0 .593.047.87.14V9.4a6.34 6.34 0 0 0-.87-.06A6.34 6.34 0 0 0 3.13 15.7a6.34 6.34 0 0 0 10.86 4.43A6.3 6.3 0 0 0 15.82 15.7V8.81a8.26 8.26 0 0 0 4.77 1.52V6.88c-.34 0-.67-.06-1-.19Z" />
                  </svg>
                </a>
              </div>
            </div>

            <div>
              <h4 className="ml-footer-col-title">SERVICES</h4>
              <ul className="ml-footer-links">
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => navigate('/reception')}>
                    Schedule Desk
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => navigate('/clinician')}>
                    Health care specialist Workspace
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => navigate('/patient')}>
                    Patient Booking
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => navigate('/manager')}>
                    Practice Analytics
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => navigate('/admin')}>
                    View All Workspaces
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => navigate('/register')}>
                    Book Now
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="ml-footer-col-title">CLINIC INFO</h4>
              <ul className="ml-footer-links">
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => scrollToSection('schedule-desk')}>
                    About
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => scrollToSection('schedule-desk')}>
                    Schedule Desk
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => scrollToSection('records')}>
                    Patient Portal
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => scrollToSection('faq')}>
                    Privacy &amp; RBAC
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => scrollToSection('faq')}>
                    FAQS
                  </button>
                </li>
                <li>
                  <button type="button" className="ml-footer-link" onClick={() => navigate('/login')}>
                    Contact
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="ml-footer-col-title">VISIT US</h4>
              <ul className="ml-footer-visit">
                <li>
                  <MapPin size={14} />
                  <span>Plot 4820, Central Clinic Road</span>
                </li>
                <li>
                  <Building2 size={14} />
                  <span>Gaborone, Botswana 00267</span>
                </li>
                <li>
                  <Phone size={14} />
                  <span>(267) 390-4820</span>
                </li>
                <li>
                  <Mail size={14} />
                  <span>care@meditrack.bw</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="ml-footer-bottom">
            <span>&copy; 2026 MediTrack Central Community Clinic // Site Design</span>
            <CookieSettingsButton className="ml-footer-link" />
          </div>
        </div>
      </footer>
    </div>
  );
}
