# ADR-002: Use React 19, Vite 7, and Custom CSS for the Frontend

- **Status:** Accepted
- **Date:** 2026-12
- **Deciders:** Frontend & UX Lead

## Context
MediTrack requires a responsive, fast, highly visual web application serving 5 distinct personas (Patient, Reception, Clinician, Practice Manager, System Admin) plus a marketing landing page with interactive booking and drag-and-drop calendar scheduling.

## Decision
We built the frontend with **React 19 (`19.3.1`)**, **Vite 7 (`7.3.7`)**, **Lucide React** icons, and a **custom CSS3 design system** (`clinical.css` + `landing.css`) deployed on **Vercel**.

## Rationale
1. **Component Reusability:** Shared primitives (`WorkspaceShell`, `ScheduleCalendarSection`, `ModalDialog`, `ClinicalAvatar`) power all 5 stakeholder portals with consistent navigation, back history, and frosted-glass aesthetics.
2. **Instant Build & Dev Loop:** Vite provides near-instant HMR and fast production bundles (~6.5s full `tsc` + Vite build).
3. **Bespoke Aesthetic & Lightweight Bundle:** Custom CSS lets us achieve a refined VisionOS pearlescent glass aesthetic, hover-reveal calendar cards, and Silver iPhone 15 Pro landing showcase without fighting opinionated component-library overrides.

## Alternatives Considered
- **Next.js:** Adds SSR/App Router complexity not needed for an authenticated SPA clinic portal backed by an independent Express REST API.
- **MUI / Bootstrap:** Produces generic "template" aesthetics and heavier JS/CSS payloads.

## Consequences
- **Positive:** Clean, distinctive UI; fast load times; full mobile responsiveness across 375px–1440px viewports.
- **Trade-off:** Team owns CSS architecture and responsive media queries directly.
