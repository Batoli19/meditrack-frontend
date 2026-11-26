# MediClinicTrack web app

React, TypeScript and Vite frontend for MediClinicTrack Community Clinics. All appointment, account and follow-up actions call the Node.js API in the separate backend repository. The API owns access checks and PostgreSQL writes.

## Run locally

1. Start the backend on `127.0.0.1:4000`. The backend README covers local setup, PostgreSQL migrations, Redis and the fictional classroom accounts. [Backend setup on the matching branch](https://github.com/Batoli19/meditrack-backend/tree/feat/allen-backend-foundation)
2. Use Node.js 22.12 or newer. From this frontend checkout, run:

   ```sh
   npm ci
   npm run dev
   ```

3. Open `http://localhost:5173`. The Vite server forwards `/api` to the backend so its session cookie stays on the browser's origin. To use another backend address, copy `.env.example` to `.env.local`, change `API_PROXY_TARGET` and restart Vite.
4. To check the types and create the production bundle, run `npm run build`. Serve the contents of `dist` and route `/api` on the same origin to the backend when deploying.

## Review the first journeys

| Account | What to try |
| --- | --- |
| Patient | Register a fictional patient or use `patient@demo.test`. Find a direct-booking appointment, choose a time, confirm, and open **My appointments**. When the day is full the search offers the next available date. |
| Receptionist | Sign in as `reception@demo.test`. Choose the booking date in **Daily schedule**, check in the patient, and open **Follow-ups** to see clinic tasks. |
| Clinician | Sign in as `clinician@demo.test`. Select the same date, open the checked-in visit, and add a follow-up with a task and due date. |
| Manager | Sign in as `manager@demo.test` to view aggregate appointment, check-in and open follow-up counts for the assigned clinic. |
| Administrator | Sign in as `admin@demo.test`, choose a clinic and staff role, and create a fictional staff account. |

The backend's local `DEMO_PASSWORD` applies to the seeded accounts. New accounts use the password entered at registration or staff creation. In a fresh classroom fixture, **Central Clinic → Standard consultation** has example slots on the next clinic day. Use the same clinic date on the reception and clinician screens. The review exercises direct booking. Appointment approval and cancellation are separate backlog items.
