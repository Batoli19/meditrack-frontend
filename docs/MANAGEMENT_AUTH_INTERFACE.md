# Manager, administrator and sign-in interfaces

## Manager

- Overview, roster and reports share the staff glass surfaces and status colours.
- Appointment totals, status bars, clinician counts and daily reports come from the loaded appointments. Clinic, clinician, date and search filters apply to the report and CSV export.
- Roster availability changes use the existing clinic store. An unavailable clinician with upcoming appointments shows the number needing rescheduling; changing availability does not send a notification or move appointments.
- Empty results and invalid date ranges have explicit states. Reports contain counts, not medical records.

## Administrator

- Staff cards have search, role and active-status filters. Account creation and deactivation use matching glass dialogs.
- Deactivation requires confirmation. Pending requests disable repeated submission. API errors remain visible and do not create a local success state.
- Initial passwords start blank. The access table is a role reference, not evidence of server permission enforcement. Reactivation is disabled because no endpoint is connected.

## Login and registration

- Both pages use the same lavender/blue background, translucent panels, fields and buttons as the portals. Existing photography is retained.
- Login validates email format. Password help uses the shared glass dialog.
- Existing role preview sign-in and registration remain preview flows. A Preview label identifies this. Google sign-in is disabled and labelled Not connected.

## Verification

- TypeScript and the production build pass.
- Six date tests and three manager-report tests pass, covering report aggregation, inclusive date/clinic/clinician filters and empty results.
- Browser checks covered manager filters and CSV export, roster changes, staff filtering, cancelling deactivation, empty create-account validation, login validation and preview routing.
- Desktop and 390px manager, admin and login layouts were inspected. Registration and account dialogs were checked visually. The downloaded filtered CSV matched the displayed three appointment rows.

## Integration still required

The production preview uses the existing sample clinic store; ordinary store changes reset on reload. Manager counts describe that loaded data, not live clinic activity. Staff mutations call the existing API, but the local staff list and newly generated local identifiers still need mapping to server accounts. Real staff account creation/deactivation was not exercised during these visual checks. Backend authentication, server role enforcement, persistence, live roster synchronisation and hosted deployment were not verified by this UI work.
