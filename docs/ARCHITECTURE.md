# MediTrack System Architecture Documentation

**Course:** CET3007 — Applied Software Enterprise  
**System:** MediTrack — Community Clinic Appointment Scheduling & Care Portal  
**Live Frontend:** `https://meditrack-frontend-azure.vercel.app`

---

## 1. Technology Stack & Language Rationale

MediTrack uses a **unified TypeScript full-stack architecture**:

| Layer | Technology | Version | Why We Chose It |
| :--- | :--- | :--- | :--- |
| **Language (FE + BE)** | **TypeScript** | `~5.9.3` | One strongly typed language across the entire team — catches contract mismatches (appointments, roles, dates, slot enums) at compile time instead of runtime in a clinical workflow. |
| **Frontend UI** | **React** + **Vite** | `19.3.1` / `7.3.7` | Component-driven UI for 5 distinct stakeholder portals, sub-second HMR during rapid sprints, and fast static builds for Vercel. |
| **Styling & Icons** | **Custom CSS3** + **Lucide React** | `1.84.0` | Full control over our VisionOS frosted-glass design system, minimal hover-reveal calendar, mobile responsiveness, and zero unused framework bloat. |
| **Backend API** | **Node.js** + **Express** | Node `22` / Express `5.3.0` | Lightweight, modular REST API (`auth`, `appointments`, `schedules`, `follow-ups`, `users`, `reports`) sharing TypeScript types and mental models with the frontend. |
| **Database & Auth** | **Supabase (PostgreSQL + Auth)** | `@supabase/supabase-js 2.120` | ACID-compliant relational PostgreSQL prevents double-booking race conditions; built-in JWT Auth and Row-Level Security enforce strict clinical privacy. |
| **Hosting & CI/CD** | **GitHub + Vercel** | Production | Automatic preview and production deployments on push with zero server maintenance. |

---

## 2. High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                  MediTrack Frontend (React 19 + Vite + TS)           │
│  Landing │ Auth │ Patient │ Reception │ Clinician │ Manager │ Admin  │
│  Hosted on Vercel  ·  Typed API Client (clinicApi.ts)                │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │ HTTPS / JSON + Bearer JWT
┌──────────────────────────────────▼───────────────────────────────────┐
│             MediTrack Backend API (Node.js + Express 5 + TS)         │
│  Modules: auth │ appointments │ schedules │ follow-ups │ users │ reports
│  Middleware: JWT Verification · Role Guard (RBAC) · Slot Validation  │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
┌──────────────────────────────────▼───────────────────────────────────┐
│                 Supabase (PostgreSQL + Supabase Auth)                │
│  Relational tables · Unique slot constraints · Audit & RLS policies  │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 3. Five-Stakeholder Role-Based Access Control (RBAC)

| Role | Route | Core Capabilities | Strict Privacy Boundary |
| :--- | :--- | :--- | :--- |
| **Patient** | `/patient` | Self-book open slots, reschedule/cancel (with 24h late-cancel policy), manage contact & reminder preferences. | Own appointments & profile only. No clinical notes or other patients. |
| **Receptionist** | `/reception` | Weekly/Doctor drag-and-drop calendar, approve/decline pending requests (with required reason), US9 duplicate-checked patient registry, live SMS/Call/Email outreach, linked follow-up booking. | Operational contact & scheduling only — **zero access** to medical diagnoses/records. |
| **Clinician** | `/clinician` | Assigned daily/weekly schedule, confidential Patient Cases, read/write `ClinicalRecord`s (Diagnosis, History, Test Results), create follow-up orders. | **Only role** permitted to view or author clinical diagnoses and medical records. |
| **Practice Manager** | `/manager` | Aggregate clinic analytics (Outpatient/Specialist, clinician filter, Yearly/Monthly/Weekly, CSV export) and Clinician Roster availability (`On Leave` impact alerts). | **Aggregate metrics only** — no patient clinical details. |
| **System Admin** | `/admin` | Provision, deactivate, and audit staff accounts (`Reception`, `Clinician`, `Manager`, `Admin`) via `/api/admin/staff`. | Governance only — cannot create patient accounts or view clinical data. |

---

## 4. Architecture Decision Records (ADRs)

All key technical decisions are documented in [`docs/adr/`](./adr/README.md):
- [ADR-001: Unified TypeScript Full-Stack Language](./adr/ADR-001-typescript-fullstack.md)
- [ADR-002: React 19, Vite 7, and Custom CSS Design System](./adr/ADR-002-react-vite-custom-css.md)
- [ADR-003: Node.js and Express 5 Modular REST Backend](./adr/ADR-003-nodejs-express-modular-api.md)
- [ADR-004: Supabase (PostgreSQL + Auth) for Persistence & Identity](./adr/ADR-004-supabase-postgres-auth.md)
- [ADR-005: Strict 5-Role RBAC & Conflict-Free Scheduling Integrity](./adr/ADR-005-rbac-and-conflict-prevention.md)
