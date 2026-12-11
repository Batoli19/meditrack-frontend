# Patient interface review

This pass updates patient content, layout and preview interactions. It does not
complete production authentication, database integration or notification delivery.

## Screens

- **Overview:** the hero says "Welcome back, [first name]", with no separate welcome section. It uses
  the supplied doctor portrait and a more translucent glass surface, followed by
  upcoming appointments and pending requests. Search filters these appointments.
  The queue, doctor sidebar, clinic preparation, specialties and visit-history
  sections have been removed from this overview.
- Upcoming appointment cards have a direct **Reschedule** button opening the
  date/time dialog. The existing attendance status remains visible; only reception
  controls check-in.
- **Book Visit:** a matching full hero uses the supplied coat image and the title
  "Book a visit". Its image moves to the left and the heading/action move to the
  right when switching from Overview. The transition is disabled for reduced
  motion. The booking form appears directly below it.
  Select a clinic using the dropdown inside that form, then select a
  clinician, date and time. **Review appointment** opens a summary of the patient,
  clinic, clinician, visit type, date and time. **Back to edit** preserves selections
  without saving an appointment. Only **Confirm booking request** creates a pending
  request through the existing store. Reception must confirm it. Sending disables
  the actions; errors stay in the dialog. Taken times cannot be selected, and
  changing a clinic, clinician or date clears the selected time.
- **Profile & Alerts:** edit contact details and choose dashboard and/or email
  reminders. Dashboard preferences affect the reminder list and notification
  bell after saving. Email preferences are saved only in the current preview
  session; no email is sent by this interface.
- **Patient settings:** the sidebar settings button and avatar open account
  settings with Profile & Alerts and Log out. Patient settings contain no role
  switcher. This interface restriction does not implement backend authorization.
- Settings, review and rescheduling dialogs share the glass styling. The
  notification bell opens a black animated panel. Success messages appear in a
  floating black pill and dismiss after 6.8 seconds, or immediately using their
  close button. Reduced-motion preferences disable these animations.
- Patient pages and dialogs omit decorative labels, slogans, repeated instructions
  and explanatory captions. Form labels, selected appointment details, statuses
  and actionable errors remain. Email controls set a preference; actual email
  delivery is still not connected.

## Data boundaries

- Clinic selection is already stated in the supplied functional requirements.
  The existing three clinic names are retained.
- The current store has no clinic-to-clinician roster. The selected clinician is
  a preference. Clinic-specific authoritative availability remains backend work.
- Patient booking and rescheduling use a full calendar based on today's local
  date. Users can navigate across months and years; past dates and elapsed times
  are disabled. Changing the selected date clears the selected time. Dates remain
  `YYYY-MM-DD` strings through the existing booking and rescheduling actions.
  Other role fixtures have not been altered.
- Patient identity still uses the existing preview fixture. This change does
  not claim authenticated ownership or production authorization.
- The existing appointment API still accepts a single legacy reminder channel.
  New preview preferences are optional fields on the local patient record. The
  backend must enforce both preferences before any real notification delivery
  is enabled; an appointment's legacy channel is not proof of consent.
- Existing cancellation and rescheduling store actions are retained. The
  previous unagreed 24-hour cancellation-policy wording is removed from patient
  content. No backend cancellation policy was changed.

## Implementation

Patient rendering now lives in `src/features/patient/PatientWorkspace.tsx`.
Patient styles are scoped to that workspace and the `is-patient` shell class.
Other role workspaces remain in `PersonaWorkspaces.tsx`. The shared shell accepts
optional notification content so the patient bell shows the patient's reminders.

Clinic selection uses the existing list of clinic names. The map, sample pins,
map-specific styles and Leaflet dependencies were removed at the user's request.

## Backend connection points

The calendar is a controlled `AppointmentCalendar` component used for both booking
and rescheduling. It accepts a date, minimum date and change callback. Date selection
does not depend on demo appointments or the old October fixture week.

| UI data/action | Current connection | Backend work still needed |
| --- | --- | --- |
| Clinic, clinician, visit type, date, time | Controlled form values passed to `bookAppointment` | Supply clinics and clinician rosters from the API |
| Review and confirm | Sends one request with `requireApproval: true` | Server validation, authenticated patient ownership and persistence |
| Appointment date | ISO date string, for example `2027-01-14` | Validate in the clinic's timezone and against its booking rules |
| Available times | Existing store time list and local conflict checks | Return authoritative slots for the selected clinic, clinician and date |
| Reschedule | Existing store action receives appointment ID, date and time | Connect `rescheduleAppointmentApi`; recheck availability on the server |
| Contact details and reminder choices | Existing local patient state | Save preferences to the patient profile; connect notification delivery |

The existing `clinicApi.ts` already defines create, reschedule and profile calls.
However, `ClinicStoreProvider` currently fetches/creates appointments only in
development mode, falls back to local state on errors, and initializes demo users
and schedules. This UI change does not certify that store as live-ready. Allen's
integration needs to replace those fixtures/fallbacks and wire the existing API
actions; a successful local interaction is not proof of a database write.

## Images

- `public/assets/patient/doctor-portrait.jpg`: user's `images (8).jfif`.
- `public/assets/patient/clinic-coat.jpg`: user's `images (11).jfif`.
- `public/assets/patient/doctor-cutout.png`: background-removal edit of the
  supplied doctor portrait, prepared with the image tool for the hero.
- `public/assets/patient/booking-coat-cutout.png`: background-removal edit of the
  supplied coat photograph, prepared with the image tool for the booking hero.

The screenshots supplied by the user are layout references, not embedded UI.
The original photographs' creator and licence were not supplied.

## Verification — 11 December 2026

- TypeScript and the Vite production build passed.
- Five date tests passed using Node 24 with `node tests/patient-dates.test.ts`:
  month alignment, leap years, year rollover, local date keys, elapsed times and
  invalid date/time rejection.
- Browser checks verified the current December calendar, past-date blocking,
  next-year navigation, arrow-key selection and clearing the time after a date
  change. A 14 January 2027 request appeared correctly in the review and was
  created as pending; rescheduling moved it to 15 January at 09:00.
- The mirrored booking hero was inspected at desktop and narrow widths. Its
  computed transition is 650ms. Profile fields remained usable after the copy
  cleanup. The local test appointment was cleared by reloading the preview.
- The new review flow was checked in the local browser: review remained disabled
  without a time; selected details appeared correctly; Back to edit preserved
  the choices and left the two existing appointments unchanged; confirming then
  added exactly one pending request, increasing the appointment count to three.
- The booking hero, review dialog, black reminders panel and account settings
  were inspected. Escape closed reminders. Desktop layout was checked at 1440px
  as well as the narrower in-app preview.
- Local browser checks passed for appointment search, clinic selection through
  the dropdown, time-selection reset, pending-request
  creation, required email validation, reminder preferences and cancellation.
- Screens were inspected at desktop and smaller widths, with no horizontal
  overflow at 390, 768 and 1024 pixels. The mobile sidebar closes fully.
- Reception, clinician, manager and administrator routes still rendered their
  own workspaces. No browser runtime errors were recorded during these checks.
- These are local preview checks. Live email delivery,
  production authorization and backend persistence were not verified by them.
