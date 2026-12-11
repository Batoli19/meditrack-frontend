# Clinician interface

## Screens

- Calendar opens on the current week. Week and Month use the same date navigation, clinic filter and status colours as reception. Returning from Patient Cases keeps the selected period.
- Appointment details show visit information, an editable visit note and Open patient case. Complete visit is available for checked-in appointments. Reception handles booking, rescheduling and check-in.
- Patient Cases is a searchable card grid with All, Follow-ups and Overdue filters. Cards open a patient page with Overview, Records and Follow-ups.
- Records include diagnoses, histories, test results and notes attached to appointments. New records use the current date.
- Follow-ups include instructions, due date, department, staff assignment and whether an appointment is required. Open, Completed and All filters support completing and reopening tasks.
- Contact actions use the existing review dialog. SMS/email actions record logs only; delivery is not connected.

## Styling and implementation

`ClinicianWorkspace.tsx` owns case selection, records, follow-up forms and the clinician appointment dialog. `ScheduleCalendarSection.tsx` supplies the shared calendar. `staff.css` provides shared glass surfaces and status colours; `clinician.css` adds patient cards and case layouts. Hover and press motion respect reduced-motion preferences. Dialogs use the shared native dialog component.

## Checked locally

- Weekly default, month navigation and appointment details.
- Blank-note prevention, saving a visit note and completing a checked-in visit.
- Patient search and empty results; creating a clinical record with the current date.
- Follow-up creation, staff assignment, completion and reopening.
- The changed visit status and new follow-up also appear in reception in the same session.
- Desktop and 390px layouts, including the follow-up dialog.

## Existing integration limits

This work uses the existing clinic store. The preview uses sample data and in-memory mutations, so reloading resets changes. The existing clinician calendar filter still selects `doc-dube`; real account-to-clinician mapping and server-side patient access remain backend integration work. Cross-session persistence, live multi-user synchronisation and message delivery were not verified. Existing October appointment fixtures were retained.
