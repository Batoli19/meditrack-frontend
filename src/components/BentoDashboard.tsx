import { useState, type FormEvent } from 'react';
import { Icon, type IconName } from './Icons';
import { ModalDialog } from './ModalDialog';
import { PersonAvatar, type AvatarPersona } from './PersonAvatar';
import { WorkspaceShell, type TopPillTab } from './WorkspaceShell';
import { useAuth } from '../features/auth/AuthContext';
import { DEMO_USERS, type UserRole } from '../features/auth/authTypes';

export type BarVariant = 'purple' | 'green' | 'sky';

export interface TimelineBarItem {
  id: string;
  label: string;
  statusLabel: string;
  variant: BarVariant;
  icon: IconName;
  startCol: number; // 1..16
  endCol: number;   // 2..17 (exclusive CSS grid end)
  details?: string;
}

export interface TimelinePersonRow {
  id: string;
  name: string;
  subtitle: string;
  persona: AvatarPersona;
  bars: TimelineBarItem[];
}

export interface EventCardItem {
  id: string;
  title: string;
  description: string;
  timeRange: string;
  dateLabel: string;
  badge?: string;
  extraCount: string;
  featured?: boolean;
}

export interface QuadCardItem {
  id: string;
  name: string;
  subtitle: string;
  persona: AvatarPersona;
  done: number;
  total: number;
  unitLabel?: string;
}

export interface QuickActionChip {
  id: string;
  label: string;
  icon: IconName;
  targetTab?: string;
  replyText?: string;
}

export interface RoleBentoConfig {
  role: UserRole;
  topTabs: TopPillTab[];
  primaryActionLabel: string;
  primaryModalTitle: string;
  primaryItemFieldLabel: string;
  teamCountLabel: string;
  timelineTitle: string;
  peopleColumnLabel: string;
  rows: TimelinePersonRow[];
  eventsTitle: string;
  events: EventCardItem[];
  peekEvent: { title: string; subtitle: string };
  quadTitle: string;
  quadItems: QuadCardItem[];
  quickActions: QuickActionChip[];
  reportSummary: Array<{ metric: string; value: string; note: string }>;
}

const DAYS_HEADER: Array<{ day: string; num: number; weekend?: boolean; today?: boolean }> = [
  { day: 'Mon', num: 1 },
  { day: 'Tue', num: 2 },
  { day: 'Wed', num: 3 },
  { day: 'Thu', num: 4 },
  { day: 'Fri', num: 5 },
  { day: 'Sat', num: 6, weekend: true },
  { day: 'Sun', num: 7, weekend: true },
  { day: 'Mon', num: 8 },
  { day: 'Tue', num: 9, today: true },
  { day: 'Wed', num: 10 },
  { day: 'Thu', num: 11 },
  { day: 'Fri', num: 12 },
  { day: 'Sat', num: 13, weekend: true },
  { day: 'Sun', num: 14, weekend: true },
  { day: 'Mon', num: 15 },
  { day: 'Tue', num: 16 },
];

const DATE_RANGES = ['December 15, 2026', 'November 30, 2026', 'January 12, 2027'];

export function BentoDashboard({ config }: { config: RoleBentoConfig }) {
  const { user } = useAuth();
  const activeUser = user && user.role === config.role ? user : DEMO_USERS[config.role];
  const firstName = activeUser.fullName.replace(/^Dr\.?\s+/i, '').split(' ')[0] || 'Guest';

  const [activeTab, setActiveTab] = useState<string>(config.topTabs[0]?.id ?? 'dashboard');
  const [dateIdx, setDateIdx] = useState(0);
  const [filterMode, setFilterMode] = useState<'all' | 'confirmed' | 'pending'>('all');
  const [searchFilter, setSearchFilter] = useState('');
  const [rows, setRows] = useState<TimelinePersonRow[]>(config.rows);
  const [quadItems, setQuadItems] = useState<QuadCardItem[]>(config.quadItems);

  const [selectedBar, setSelectedBar] = useState<{
    rowName: string;
    bar: TimelineBarItem;
  } | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newRowId, setNewRowId] = useState<string>(config.rows[0]?.id ?? '');
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newStartDay, setNewStartDay] = useState('10');

  const [promptText, setPromptText] = useState('');
  const [assistantReply, setAssistantReply] = useState<string | null>(null);

  const visibleRows = rows.filter((row) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      row.name.toLowerCase().includes(q) ||
      row.subtitle.toLowerCase().includes(q) ||
      row.bars.some((b) => b.label.toLowerCase().includes(q))
    );
  });

  function filterBars(bars: TimelineBarItem[]): TimelineBarItem[] {
    if (filterMode === 'all') return bars;
    if (filterMode === 'pending') {
      return bars.filter((b) => b.statusLabel.toLowerCase().includes('pending'));
    }
    return bars.filter((b) => !b.statusLabel.toLowerCase().includes('pending'));
  }

  function cycleFilter() {
    setFilterMode((prev) =>
      prev === 'all' ? 'confirmed' : prev === 'confirmed' ? 'pending' : 'all',
    );
  }

  function approveSelectedBar() {
    if (!selectedBar) return;
    setRows((prev) =>
      prev.map((row) => ({
        ...row,
        bars: row.bars.map((b) =>
          b.id === selectedBar.bar.id
            ? { ...b, variant: 'green', statusLabel: 'Approved', icon: 'check' }
            : b,
        ),
      })),
    );
    setSelectedBar(null);
  }

  function handleAddSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newItemLabel.trim()) return;
    const start = Math.min(14, Math.max(1, Number(newStartDay) || 10));
    const newBar: TimelineBarItem = {
      id: `bar-${Date.now()}`,
      label: newItemLabel.trim(),
      statusLabel: config.role === 'patient' ? 'Pending' : 'Confirmed',
      variant: config.role === 'patient' ? 'sky' : 'purple',
      icon: config.role === 'patient' ? 'heart' : 'calendar',
      startCol: start,
      endCol: Math.min(17, start + 3),
      details: 'Added locally in frontend preview memory.',
    };

    setRows((prev) =>
      prev.map((row) => (row.id === newRowId ? { ...row, bars: [...row.bars, newBar] } : row)),
    );
    setNewItemLabel('');
    setAddModalOpen(false);
    setActiveTab(config.topTabs[0]?.id ?? 'dashboard');
  }

  function advanceQuadTask(id: string) {
    setQuadItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, done: item.done >= item.total ? item.done : item.done + 1 }
          : item,
      ),
    );
  }

  function handlePromptSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!promptText.trim()) return;
    setAssistantReply(
      `Preview helper (${activeUser.roleLabel}): "${promptText.trim()}" noted — connect backend API to execute live clinic actions.`,
    );
    setPromptText('');
  }

  return (
    <WorkspaceShell
      role={config.role}
      topTabs={config.topTabs}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      primaryActionLabel={config.primaryActionLabel}
      onPrimaryAction={() => setAddModalOpen(true)}
      teamCountLabel={config.teamCountLabel}
      onSearchQuery={setSearchFilter}
    >
      {activeTab === config.topTabs[0]?.id ? (
        <>
          {/* TOP FULL-WIDTH TIMELINE BENTO CARD (Matches Planned Absences in Image 1) */}
          <section className="bento-timeline-card" aria-labelledby="timeline-heading">
            <div className="bento-card-header">
              <h1 id="timeline-heading" className="bento-card-title">
                {config.timelineTitle}
              </h1>

              <div className="bento-header-controls">
                <button
                  type="button"
                  className="bento-chip-btn"
                  onClick={() => setDateIdx((i) => (i + 1) % DATE_RANGES.length)}
                >
                  <Icon name="calendar" size={13} />
                  <span>{DATE_RANGES[dateIdx]}</span>
                  <Icon name="chevronDown" size={13} />
                </button>

                <button
                  type="button"
                  className={`bento-chip-btn ${filterMode !== 'all' ? 'is-active' : ''}`}
                  onClick={cycleFilter}
                >
                  <Icon name="sliders" size={13} />
                  <span>
                    {filterMode === 'all'
                      ? 'Filter'
                      : filterMode === 'confirmed'
                        ? 'Confirmed'
                        : 'Pending'}
                  </span>
                </button>

                <button
                  type="button"
                  className="bento-chip-btn"
                  onClick={() => setActiveTab(config.topTabs[1]?.id ?? activeTab)}
                >
                  <Icon name="arrowUpRight" size={13} />
                  <span>View all</span>
                </button>
              </div>
            </div>

            <div className="bento-timeline-scroll">
              <div className="bento-timeline-matrix">
                <div className="bento-timeline-head">
                  <span className="bento-timeline-people-label">{config.peopleColumnLabel}</span>
                  <div className="bento-timeline-days" aria-hidden="true">
                    {DAYS_HEADER.map((d) => (
                      <div
                        key={d.num}
                        className={`bento-day-col ${d.weekend ? 'is-weekend' : ''} ${d.today ? 'is-today' : ''}`}
                      >
                        <span>{d.day}</span>
                        <strong>{d.num}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                {visibleRows.map((row) => (
                  <div key={row.id} className="bento-timeline-row">
                    <div className="bento-person-card">
                      <PersonAvatar persona={row.persona} name={row.name} size={34} />
                      <div className="bento-person-card__meta">
                        <strong>{row.name}</strong>
                        <span>{row.subtitle}</span>
                      </div>
                    </div>

                    <div className="bento-row-track">
                      {DAYS_HEADER.map((d) => (
                        <div
                          key={d.num}
                          className={`bento-track-cell ${d.weekend ? 'is-weekend' : ''}`}
                          style={{ gridColumn: `${d.num} / ${d.num + 1}`, gridRow: 1 }}
                          aria-hidden="true"
                        />
                      ))}

                      <div className="bento-today-line" aria-hidden="true" />

                      {filterBars(row.bars).map((bar) => (
                        <button
                          key={bar.id}
                          type="button"
                          className={`bento-bar-pill bento-bar-pill--${bar.variant}`}
                          style={{
                            gridColumn: `${bar.startCol} / ${bar.endCol}`,
                            gridRow: 1,
                          }}
                          onClick={() => setSelectedBar({ rowName: row.name, bar })}
                        >
                          <span className="bento-bar-pill__left">
                            <span className="bento-bar-pill__icon">
                              <Icon name={bar.icon} size={13} />
                            </span>
                            <span>{bar.label}</span>
                          </span>
                          <span className="bento-bar-pill__badge">{bar.statusLabel}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* BOTTOM 3-COLUMN BENTO GRID (Matches Future Events + Onboarding + Welcome Orb) */}
          <div className="bento-bottom-grid">
            {/* Column 1: Upcoming Visits / Events */}
            <section className="bento-subcard" aria-labelledby="events-heading">
              <div className="bento-card-header">
                <h2 id="events-heading" className="bento-card-subtitle">
                  {config.eventsTitle}
                </h2>
                <button
                  type="button"
                  className="bento-chip-btn"
                  onClick={() => setActiveTab(config.topTabs[1]?.id ?? activeTab)}
                >
                  <Icon name="arrowUpRight" size={13} />
                  <span>View all</span>
                </button>
              </div>

              <div className="bento-events-stack">
                {config.events.map((ev) => (
                  <article
                    key={ev.id}
                    className={`bento-event-box ${ev.featured ? 'bento-event-box--gold' : ''}`}
                  >
                    <div className="bento-event-box__top">
                      <strong>{ev.title}</strong>
                      {ev.badge && <span className="bento-event-box__soon">• {ev.badge}</span>}
                    </div>
                    <p className="bento-event-box__desc">{ev.description}</p>

                    <div className="bento-event-box__meta">
                      <div className="bento-event-chips">
                        <span className="bento-meta-pill">
                          <Icon name="clock" size={12} />
                          <span>{ev.timeRange}</span>
                        </span>
                        <span className="bento-meta-pill">
                          <Icon name="calendar" size={12} />
                          <span>{ev.dateLabel}</span>
                        </span>
                      </div>

                      <div className="bento-mini-avatars" aria-hidden="true">
                        <PersonAvatar persona="ava" name="Care team" size={24} />
                        <PersonAvatar persona="noah" name="Clinician" size={24} />
                        <span className="bento-mini-avatars__count">{ev.extraCount}</span>
                      </div>
                    </div>
                  </article>
                ))}

                <div className="bento-event-peek" aria-hidden="true">
                  <strong>{config.peekEvent.title}</strong>
                  <p>{config.peekEvent.subtitle}</p>
                </div>
              </div>
            </section>

            {/* Column 2: 2x2 Care / Follow-ups / Onboarding */}
            <section className="bento-subcard" aria-labelledby="quad-heading">
              <div className="bento-card-header">
                <h2 id="quad-heading" className="bento-card-subtitle">
                  {config.quadTitle}
                </h2>
                <button
                  type="button"
                  className="bento-chip-btn"
                  onClick={() => setActiveTab(config.topTabs[2]?.id ?? activeTab)}
                >
                  <Icon name="arrowUpRight" size={13} />
                  <span>View all</span>
                </button>
              </div>

              <div className="bento-quad-grid">
                {quadItems.map((item) => {
                  const isComplete = item.done >= item.total;
                  return (
                    <div key={item.id} className="bento-quad-item">
                      <PersonAvatar persona={item.persona} name={item.name} size={42} />
                      <strong>{item.name}</strong>
                      <span>{item.subtitle}</span>
                      <button
                        type="button"
                        className={`bento-task-pill ${isComplete ? 'is-complete' : ''}`}
                        onClick={() => advanceQuadTask(item.id)}
                        title="Click to update task progress in preview"
                      >
                        <Icon name="clipboard" size={12} />
                        <span>
                          {item.done}/{item.total} {item.unitLabel ?? 'tasks done'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Column 3: Glowing Blue Orb Assistant & Quick Actions */}
            <section
              className="bento-subcard bento-assistant-card"
              aria-labelledby="assistant-heading"
            >
              <div className="bento-orb-wrap" aria-hidden="true">
                <div className="bento-orb" />
              </div>

              <div className="bento-assistant-greeting">
                <h2 id="assistant-heading">
                  Welcome, {firstName}
                  <br />
                  What can I help with today?
                </h2>

                <div className="bento-quick-pills">
                  {config.quickActions.map((qa) => (
                    <button
                      key={qa.id}
                      type="button"
                      className="bento-quick-pill"
                      onClick={() => {
                        if (qa.id === 'primary') {
                          setAddModalOpen(true);
                        } else if (qa.targetTab) {
                          setActiveTab(qa.targetTab);
                        } else if (qa.replyText) {
                          setAssistantReply(qa.replyText);
                        }
                      }}
                    >
                      <Icon name={qa.icon} size={13} />
                      <span>{qa.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ width: '100%' }}>
                {assistantReply && (
                  <div className="bento-assistant-reply" role="status">
                    {assistantReply}
                  </div>
                )}

                <form className="bento-prompt-box" onSubmit={handlePromptSubmit}>
                  <div className="bento-prompt-box__top">
                    <input
                      id="clinic-assistant-input"
                      type="text"
                      maxLength={300}
                      className="bento-prompt-box__input"
                      placeholder="Ask me anything"
                      aria-label="Ask clinic workspace assistant"
                      value={promptText}
                      onChange={(e) => setPromptText(e.target.value)}
                    />
                    <button
                      type="submit"
                      className="bento-send-btn"
                      aria-label="Send quick prompt"
                    >
                      <Icon name="send" size={14} />
                    </button>
                  </div>

                  <div className="bento-prompt-box__bottom">
                    <div className="bento-prompt-tools">
                      <button
                        type="button"
                        className="bento-tool-chip"
                        onClick={() => setAddModalOpen(true)}
                      >
                        <Icon name="paperclip" size={11} />
                        <span>Attach file</span>
                      </button>
                      <button
                        type="button"
                        className="bento-tool-chip"
                        onClick={() => setAddModalOpen(true)}
                      >
                        <Icon name="image" size={11} />
                        <span>Create</span>
                      </button>
                      <button
                        type="button"
                        className="bento-tool-chip"
                        aria-label="Voice note placeholder"
                        onClick={() =>
                          setAssistantReply('Voice dictation preview is disabled offline.')
                        }
                      >
                        <Icon name="mic" size={11} />
                      </button>
                    </div>
                    <span className="bento-char-count">{promptText.length}/300</span>
                  </div>
                </form>
              </div>
            </section>
          </div>
        </>
      ) : activeTab === config.topTabs[1]?.id ? (
        /* Tab 2 Directory / Full Schedule View */
        <section className="bento-table-card">
          <div className="bento-card-header">
            <h1 className="bento-card-title">{config.topTabs[1]?.label}</h1>
            <button
              type="button"
              className="bento-chip-btn"
              onClick={() => setActiveTab(config.topTabs[0].id)}
            >
              ← Back to Dashboard
            </button>
          </div>

          <table className="bento-data-table">
            <thead>
              <tr>
                <th>{config.peopleColumnLabel}</th>
                <th>Role / Specialty</th>
                <th>Scheduled Activity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) =>
                r.bars.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <strong>{r.name}</strong>
                    </td>
                    <td>{r.subtitle}</td>
                    <td>
                      {b.label} (Dec {b.startCol} – Dec {b.endCol - 1})
                    </td>
                    <td>
                      <span
                        className={`bento-status-tag ${
                          b.statusLabel.toLowerCase().includes('pending')
                            ? 'bento-status-tag--pending'
                            : b.variant === 'purple'
                              ? 'bento-status-tag--approved'
                              : 'bento-status-tag--confirmed'
                        }`}
                      >
                        • {b.statusLabel}
                      </span>
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </section>
      ) : (
        /* Tab 3 Reports / Follow-up Summary View */
        <section className="bento-table-card">
          <div className="bento-card-header">
            <h1 className="bento-card-title">{config.topTabs[2]?.label}</h1>
            <button
              type="button"
              className="bento-chip-btn"
              onClick={() => setActiveTab(config.topTabs[0].id)}
            >
              ← Back to Dashboard
            </button>
          </div>

          <div className="bento-bottom-grid" style={{ marginTop: 8 }}>
            {config.reportSummary.map((stat) => (
              <div key={stat.metric} className="bento-event-box">
                <span style={{ fontSize: 12, color: '#64748b' }}>{stat.metric}</span>
                <strong style={{ display: 'block', fontSize: 28, margin: '6px 0' }}>
                  {stat.value}
                </strong>
                <p className="bento-event-box__desc">{stat.note}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Timeline Item Details / Approval Modal */}
      <ModalDialog
        open={Boolean(selectedBar)}
        eyebrow="SCHEDULE ITEM"
        title={selectedBar ? `${selectedBar.bar.label} · ${selectedBar.rowName}` : ''}
        onClose={() => setSelectedBar(null)}
      >
        {selectedBar && (
          <>
            <p>
              <strong>Status:</strong> {selectedBar.bar.statusLabel} · Days Dec{' '}
              {selectedBar.bar.startCol} to Dec {selectedBar.bar.endCol - 1}, 2026.
            </p>
            {selectedBar.bar.details && <p>{selectedBar.bar.details}</p>}
            {selectedBar.bar.statusLabel.toLowerCase().includes('pending') &&
              config.role !== 'patient' && (
                <button
                  type="button"
                  className="auth-primary-btn"
                  onClick={approveSelectedBar}
                >
                  Approve & Confirm Slot
                </button>
              )}
          </>
        )}
      </ModalDialog>

      {/* Primary Add / Book Modal */}
      <ModalDialog
        open={addModalOpen}
        eyebrow="FRONTEND PREVIEW ACTION"
        title={config.primaryModalTitle}
        onClose={() => setAddModalOpen(false)}
      >
        <form className="bento-form-stack" onSubmit={handleAddSubmit}>
          <div className="bento-form-field">
            <label htmlFor="add-row-person">{config.peopleColumnLabel}</label>
            <select
              id="add-row-person"
              value={newRowId}
              onChange={(e) => setNewRowId(e.target.value)}
            >
              {rows.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.subtitle})
                </option>
              ))}
            </select>
          </div>

          <div className="bento-form-field">
            <label htmlFor="add-item-label">{config.primaryItemFieldLabel}</label>
            <input
              id="add-item-label"
              type="text"
              required
              placeholder="e.g. General Consultation / Review Visit"
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
            />
          </div>

          <div className="bento-form-field">
            <label htmlFor="add-start-day">Start Day (December 1 – 14)</label>
            <input
              id="add-start-day"
              type="number"
              min={1}
              max={14}
              value={newStartDay}
              onChange={(e) => setNewStartDay(e.target.value)}
            />
          </div>

          <button type="submit" className="auth-primary-btn">
            Add to Timeline
          </button>
        </form>
      </ModalDialog>
    </WorkspaceShell>
  );
}
