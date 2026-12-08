# ADR-001: Adopt TypeScript as the Unified Full-Stack Language

- **Status:** Accepted
- **Date:** 2026-12
- **Deciders:** MediTrack Engineering Team (Frontend, Backend, Testing)

## Context
MediTrack is a multi-role clinical scheduling platform built by a small cross-functional student enterprise team under tight sprint deadlines. Both the frontend (`meditrack-frontend`) and backend (`meditrack-backend`) must share strict domain models (user roles, appointment statuses, time slots, follow-up payloads, and validation errors).

## Decision
We adopted **TypeScript (`~5.9.3`)** across **both** the frontend and backend repositories.

## Rationale
1. **Single-Language Velocity:** Developers can move between UI components, API clients (`clinicApi.ts`), and backend Express routes without context-switching languages.
2. **Compile-Time Safety for Clinical Data:** Strict union types (`UserRole`, `AppointmentStatus`, `TimeSlot`) catch invalid statuses, missing required fields (e.g., `declineReason`, `cancellationReason`), and role leaks before code reaches production.
3. **Self-Documenting Contracts:** Interfaces in `clinicApi.ts` and backend DTOs directly serve as living contracts between frontend and backend developers.

## Alternatives Considered
- **Plain JavaScript:** Faster initial setup, but prone to silent runtime type bugs and harder to refactor safely across 5 role workspaces.
- **Python (Django/FastAPI) or Java (Spring Boot) Backend + JS Frontend:** Splits the team across two language ecosystems, slowing down handoffs and increasing onboarding overhead.

## Consequences
- **Positive:** Zero-error `tsc --noEmit` gate on every build; high refactoring confidence; cleaner PR reviews.
- **Trade-off:** Requires maintaining strict type definitions and a compile step (`tsc`) in CI/CD.
