# ADR-005: Enforce 5-Role RBAC and Conflict-Free Scheduling Rules

- **Status:** Accepted
- **Date:** 2026-12
- **Deciders:** Product Owner, Security & Full-Stack Team

## Context
Community clinics handle confidential patient health information alongside high-volume front-desk scheduling. Exposing diagnoses to receptionists, managers, or administrators violates healthcare privacy requirements, while unvalidated bookings cause double-booked clinicians and missed follow-ups.

## Decision
We enforce **strict 5-Role Access Control** across UI routes and API endpoints, paired with explicit scheduling business rules:
1. **Clinical Data Isolation:** Only `clinician` can read or write diagnoses and `ClinicalRecord` entries. Reception sees non-clinical contact/scheduling data; Managers see aggregate numbers only; Admins manage staff accounts only (excluding patient role).
2. **Conflict Prevention:** Overlapping `(doctorId, date, timeSlot)` bookings and bookings for clinicians marked `On Leave` are blocked automatically.
3. **Audit Accountability:** Declining a pending request requires a rejection reason; patient cancellations capture a structured reason and flag cancellations within 24 hours as late cancellations.
4. **Linked Follow-Up Closure:** Booking a review from an open follow-up links `linkedFollowUpId` and automatically completes the follow-up task.

## Alternatives Considered
- **Shared Staff Dashboard (2 Roles: Staff vs. Patient):** Simpler to build, but fails clinical confidentiality and CET3007 enterprise governance requirements.

## Consequences
- **Positive:** Clear audit trail, strict patient confidentiality, zero double-booking, seamless front-desk to clinician handoff.
- **Trade-off:** Requires role-specific views and authorization checks on every new endpoint.
