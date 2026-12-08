# ADR-004: Use Supabase (PostgreSQL + Auth) for Data & Authentication

- **Status:** Accepted
- **Date:** 2026-12
- **Deciders:** Backend & Database Lead

## Context
A clinic scheduling system handles structured relational entities (patients, clinicians, appointments, follow-up tasks, clinical records, staff accounts) and requires strict identity management and data integrity (no double-booked clinician slots, no unauthorized clinical record access).

## Decision
We selected **Supabase** (managed **PostgreSQL** + **Supabase Auth**) accessed via `@supabase/supabase-js`.

## Rationale
1. **Relational Integrity (ACID):** Appointments link patients, clinicians, clinics, and follow-ups; PostgreSQL foreign keys and unique constraints on `(doctor_id, date, time_slot)` guarantee zero double-booking at the database layer.
2. **Built-In Secure Authentication:** Supabase Auth manages password hashing, JWT issuance, and admin staff provisioning (`/api/admin/staff`) without rolling custom crypto.
3. **Row-Level Security (RLS):** Enables defense-in-depth alongside Express role middleware so sensitive clinical diagnoses remain strictly isolated to clinicians.

## Alternatives Considered
- **MongoDB (NoSQL):** Poorer fit for strict relational joins and multi-entity transactional constraints (e.g., booking a linked follow-up and closing the follow-up task atomically).
- **Self-Hosted MySQL/PostgreSQL:** Adds DevOps and hosting overhead during short academic sprints.

## Consequences
- **Positive:** Enterprise-grade PostgreSQL reliability, fast setup, managed auth and backups.
- **Trade-off:** Coupling to Supabase Auth user metadata conventions (`app_metadata` / `user_metadata` roles).
