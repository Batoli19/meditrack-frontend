# MediTrack Frontend → Backend API Contracts

**Prepared for:** Backend & Database Implementation (`meditrack-backend`)  
**Frontend Client:** [`src/features/clinic/clinicApi.ts`](./src/features/clinic/clinicApi.ts)  
**Base URL:** `VITE_API_BASE_URL` (defaults to `http://127.0.0.1:3000/api`)

All protected endpoints should validate the Supabase JWT Bearer token (`Authorization: Bearer <token>`) and enforce the CET3007 role-based access control matrix below.

---

## 1. Role-Based Access Matrix (Strict Enforcement)

| Role | Appointments & Schedule | Clinical Records | Follow-Ups | Reports | Staff Provisioning |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `patient` | Own appointments, self-booking, own reschedule/cancel | **Forbidden (403)** | Read own | **Forbidden (403)** | **Forbidden (403)** |
| `receptionist` | Full calendar, walk-in/phone booking, approve/decline requests, outreach reminders | **Forbidden (403)** | Read, complete, book linked follow-up, add reception task | Daily counts only | **Forbidden (403)** |
| `clinician` | Assigned schedule only | **Full read/write** | Create & complete for assigned patients | Own counts only | **Forbidden (403)** |
| `manager` | Roster & unavailability status | **Forbidden (403)** | Aggregate counts only | **Full aggregate analytics** | **Forbidden (403)** |
| `admin` | **Forbidden (403)** | **Forbidden (403)** | **Forbidden (403)** | Audit metadata only | **Full staff CRUD (excluding patient role)** |

---

## 2. Appointments Module (`src/modules/appointments`)

### `GET /api/appointments`
Returns appointments scoped to the caller's role (all for reception, assigned clinician for clinician, own for patient).
- **Response (`200`):**
```json
{
  "appointments": [
    {
      "id": "APT-205",
      "patientId": "PT-2026-001",
      "patientName": "Naledi Mokoena",
      "patientInitials": "NM",
      "doctorId": "doc-dube",
      "department": "Cardiology",
      "roomCode": "H00104",
      "clinicName": "Central Community Clinic",
      "bookingChannel": "Online",
      "date": "2026-10-21",
      "timeSlot": "09:00 AM",
      "visitType": "Routine Heart Checkup",
      "reasonForRequest": null,
      "linkedFollowUpId": null,
      "reminderChannel": "SMS",
      "status": "Scheduled"
    }
  ]
}
```

### `POST /api/appointments`
Creates a confirmed booking (`Scheduled`) or specialist request (`Pending` when `requireApproval: true`).
- **Business Rules:**
  1. Reject overlapping `(doctorId, date, timeSlot)` where status is not `Cancelled` with `409 Conflict`.
  2. Reject bookings for clinicians marked `On Leave` on that date with `409 Conflict`.
  3. If `linkedFollowUpId` is provided, automatically mark that follow-up task `completed = true` inside the same database transaction.
- **Request Body:**
```json
{
  "patientId": "PT-2026-001",
  "patientName": "Naledi Mokoena",
  "patientInitials": "NM",
  "doctorId": "doc-dube",
  "department": "Cardiology",
  "roomCode": "H00104",
  "clinicName": "Central Community Clinic",
  "bookingChannel": "Phone",
  "date": "2026-10-22",
  "timeSlot": "11:00 AM",
  "visitType": "Linked Follow-Up: Review visit",
  "reasonForRequest": "Optional specialist referral note",
  "linkedFollowUpId": "FU-101",
  "reminderChannel": "SMS",
  "requireApproval": false
}
```

### `PATCH /api/appointments/:id/status`
Updates visit workflow status (`Scheduled`, `Checked In`, `Completed`, `Cancelled`).
- **Business Rule:** When declining a `Pending` request (`status: "Cancelled"`), `declineReason` is **required** (return `400` if blank).
- **Request Body:**
```json
{
  "status": "Cancelled",
  "declineReason": "Clinician unavailable at requested time"
}
```

### `PATCH /api/appointments/:id/reschedule`
Moves an existing appointment to a new `(doctorId, date, timeSlot)` with double-booking check (`409` on clash).
- **Request Body:**
```json
{
  "doctorId": "doc-dube",
  "date": "2026-10-23",
  "timeSlot": "02:00 PM"
}
```

### `PATCH /api/appointments/:id/cancel`
Patient/staff structured cancellation with 24-hour late-cancellation flag.
- **Request Body:**
```json
{
  "reason": "Work or transport conflict",
  "isLateCancellation": true
}
```

---

## 3. Schedules & Clinician Roster Module (`src/modules/schedules`)

### `PATCH /api/schedules/clinicians/:doctorId/availability`
Allowed roles: `manager`, `receptionist`.
Updates a clinician's operational shift status (`On Duty`, `In Consultation`, `Afternoon Only`, `On Leave`) and returns impacted bookings when set to `On Leave`.
- **Request Body:**
```json
{
  "dutyStatus": "On Leave"
}
```
- **Recommended Response (`200`):**
```json
{
  "doctorId": "doc-dube",
  "dutyStatus": "On Leave",
  "affectedAppointmentIds": ["APT-205", "APT-209"]
}
```

---

## 4. Follow-Ups Module (`src/modules/follow-ups`)

### `POST /api/follow-ups`
Allowed roles: `clinician`, `receptionist`.
Creates a follow-up care instruction or operational callback task.
- **Request Body:**
```json
{
  "patientId": "PT-2026-001",
  "appointmentId": "APT-205",
  "followUpType": "Review visit",
  "actionSummary": "Schedule 2-week ambulatory blood pressure review",
  "dueDate": "2026-11-04",
  "assignedTo": "Sarah Molefe · Reception",
  "requiresAppointment": true
}
```

### `PATCH /api/follow-ups/:id` (Optional next step)
Marks a follow-up `completed: true | false` or links a booked `linkedAppointmentId`.

---

## 5. Users & Patients Module (`src/modules/users`)

### `PATCH /api/patients/me`
Allowed role: `patient`.
Updates the signed-in patient's phone, email, and preferred reminder channel.
- **Request Body:**
```json
{
  "phone": "+267 71 234 567",
  "email": "naledi.mokoena@mediclinic.bw",
  "reminderChannel": "SMS"
}
```

### `POST /api/patients` (Recommended for Reception US9 Duplicate Check)
Allowed role: `receptionist`.
Rejects duplicate registrations matching existing `nationalId` (Omang) or `(fullName + dateOfBirth)` with `409 Conflict`.

---

## 6. Clinical Records & Reminders

### `POST /api/clinical-records`
Allowed role: **`clinician` ONLY** (must return `403` for reception, manager, admin, patient).
- **Request Body:**
```json
{
  "patientId": "PT-2026-001",
  "category": "Diagnosis",
  "content": "Stage 1 hypertension; continue ACE inhibitor and review in 14 days."
}
```

### `POST /api/reminders`
Allowed roles: `receptionist`, `clinician`.
Logs a real-time patient outreach event (Call, SMS, or Email) and triggers provider delivery if configured.
- **Request Body:**
```json
{
  "appointmentId": "APT-205",
  "channel": "Email",
  "subject": "Visit confirmation & clinic instructions sent to patient"
}
```

---

## 7. Reports Module (`src/modules/reports`)

### `GET /api/reports/activity?scope=all|outpatient|specialist&range=yearly|monthly|weekly&doctorId=...`
Allowed role: `manager`.
Returns **aggregate-only** operational metrics (never patient names or clinical notes):
- `totalBookings`
- `completed`
- `pending`
- `cancelled`
- `lateCancellations`
- `attendanceRatePct`
- `slotUtilisationPct`
- `clinicianLoad[]` (`doctorId`, `doctorName`, `dutyStatus`, `visitCount`)

---

## 8. Admin Staff Provisioning (Already Live in `auth.routes.ts`)

Already wired in [`PersonaWorkspaces.tsx`](./src/features/clinic/PersonaWorkspaces.tsx) (`AdminWorkspace`):
- `GET /api/admin/staff`
- `POST /api/admin/staff` — Body: `{ fullName, email, role: "receptionist" | "clinician" | "manager" | "admin", password }`
- `POST /api/admin/staff/:staffId/deactivate`
