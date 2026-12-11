# Reception interface

## Calendar

- Reception has five sections: Calendar & Booking, Check-ins, People Contacted, Emails and Follow-Ups.
- The calendar opens on the current week, Monday to Sunday. Week and Month are the two reception views. Previous, Today and Next navigate real dates.
- Month shows up to three appointments per day. Date and remaining-count buttons open the corresponding week.
- Clinician, clinic, labelled status colours and search filter the appointments. Clear filters resets the selections.
- Patients opens the searchable directory and registration form. Book visit carries the selected patient into the booking form.
- Requests opens the pending queue inside the calendar. Declining a request requires a reason.
- Appointment cards show the patient and time. Hover or keyboard focus reveals clinician, status and room without expanding the calendar row.
- Narrow screens scroll inside the calendar so columns remain readable.

## Appointment details

Selecting an appointment opens a glass dialog with the date, time, clinician, clinic, room and channel. Reception can confirm pending requests, check in scheduled appointments and open the rescheduling form. These actions use the existing clinic store.

Log call, SMS and Email open a review dialog before saving. It shows the patient, destination, method and note/message. Cancel creates no record; confirming saves one record. Blank notes and missing patient contact details cannot be saved. New records have Logged status. SMS/email delivery is not connected, and the dialog labels this explicitly. The existing remove action remains available. Booking and rescheduling use the store's slot conflict checks.

The dialog traps focus through the native dialog element, closes with Escape and restores focus to its trigger. Each dialog has its own accessible title identifier, including when a confirmation opens over another dialog. Motion is reduced when the browser requests reduced motion.

## Check-ins, contact history and follow-ups

- Check-ins lists scheduled and checked-in appointments for a selected date, with Expected and Checked in filters. Reception can check a patient in or undo an accidental check-in.
- People Contacted contains calls and SMS logs; Emails contains email logs. Compact rows open the full record. There are no delivery statistics claiming that messages were sent.
- Follow-Ups uses Open, Completed and All filters. Rows open action details; reception can complete/reopen tasks, review contact, or book a linked visit. Adding a follow-up opens a form instead of a permanent sidebar. Booking dates use a date picker.
- Brief success notifications dismiss automatically; errors remain available to read.

## Status colours

| Status | Colour |
| --- | --- |
| Scheduled / expected | Lavender |
| Pending / open follow-up | Amber |
| Checked in | Teal |
| Completed | Green |
| Cancelled | Rose |
| Overdue follow-up | Red-orange |

Calendar cards, filters and detail badges use the same colour tokens. Text labels remain present so colour is not the only status indicator. The calendar's colour key also acts as a filter.

## Implementation

- `src/features/clinic/ScheduleCalendarSection.tsx`: shared reception/clinician calendar, with reception booking controls and appointment details.
- `src/features/clinic/ReceptionWorkspace.tsx`: reception navigation, arrivals, contact history and follow-ups.
- `src/features/clinic/ContactReviewDialog.tsx`: contact review and the single confirmed logging action.
- `src/features/clinic/PatientDirectoryDialog.tsx`: patient lookup and registration from the calendar.
- `src/features/clinic/staff.css`: shared staff glass surfaces, calendar and status colours, plus reception cards and dialogs.
- `src/features/clinic/calendarDates.ts`: shared local-date helpers used by both patient and reception calendars.
- `src/components/ModalDialog.tsx`: shared dialog focus restoration.

## Verification and limits

The TypeScript/Vite build and six calendar-date tests pass. Local browser checks covered the weekly default, monthly navigation, status filtering, contact review from appointments, blank-note prevention, cancellation leaving history unchanged, confirmation adding exactly one email log, booking to check-in/undo, linked follow-up booking moving to Completed, patient lookup, and the decline-reason dialog. Desktop and 390px layouts were inspected. Earlier checks also covered keyboard appointment details, rescheduling fields, Escape and focus restoration.

The existing appointment fixtures are dated October 2026; they were used for visual inspection without changing their dates. Current-month views can therefore be empty. This is a frontend change using the existing data layer. Live backend persistence, message delivery and production deployment were not validated as part of this UI work.
