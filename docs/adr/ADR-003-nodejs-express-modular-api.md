# ADR-003: Build a Modular REST API with Node.js and Express 5

- **Status:** Accepted
- **Date:** 2026-12
- **Deciders:** Backend & Architecture Team

## Context
MediTrack needs a clear, maintainable API server to enforce authentication, role-based access control, appointment slot conflict checks, clinician roster updates, follow-ups, and manager analytics.

## Decision
We implemented `meditrack-backend` using **Node.js (v22)** and **Express 5 (`5.3.0`)** structured into domain modules (`src/modules/auth`, `appointments`, `schedules`, `follow-ups`, `users`, `reports`).

## Rationale
1. **Domain Modularity:** Separating routes, controllers, and validation by clinic domain lets team members build and test features independently without merge conflicts.
2. **Minimal Overhead & Transparency:** Express 5 supports native async error handling and clean middleware pipelines (JWT verification → role authorization → request validation → service logic).
3. **Built-in Testing:** Pairs cleanly with Node's native test runner (`tsx --test`) for fast unit testing of auth policy and booking validation rules.

## Alternatives Considered
- **NestJS:** Strong enterprise structure, but heavier boilerplate and steeper learning curve for a 1-semester project.
- **Serverless Functions Only:** Harder to share unified middleware, local testing, and clear modular REST structure.

## Consequences
- **Positive:** Simple local dev (`npm run dev`), clear contract handoff (`FRONTEND_API_CONTRACTS.md`), fast unit tests.
- **Trade-off:** Requires explicit conventions for validation and error formatting across modules.
