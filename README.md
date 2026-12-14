# MediClinicTrack portal

Use Node 22.18 or later. Run `npm ci`, then `npm run dev`. The local portal listens on http://127.0.0.1:5173 and calls http://127.0.0.1:3000/api by default. Start the matching [API](https://github.com/Batoli19/meditrack-backend) separately.

For Vercel, set `VITE_API_BASE_URL` to `https://meditrack-backend-dtgx.onrender.com/api`. This is also the production fallback. Never place Supabase service credentials or EmailJS keys here. Set the API's CORS origin to the exact Vercel site and allow the site's /login return URL in Supabase.

## Access and data

Patients can register. An administrator provisions staff with a clinic and role. The API returns the signed-in profile. A route or browser selection cannot assign a role. The browser stores an opaque session identifier in tab storage. It reloads account details on refresh. On sign-out, the API removes the matching session.

- `src/features/auth` contains sign-in, registration and recovery.
- `src/features/clinic/clinicApi.ts` sends authenticated requests. `clinicStore.tsx` reloads the authorised data after writes, on focus and every 30 seconds while visible.
- `src/features/patient` contains the booking review, appointment management and preferences.
- `src/features/clinic` contains reception, specialist, clinic manager and administrator workspaces. The internal role key remains `clinician`.

## Verify

Run `npm run build` and `npm test`. Node tests cover dates and reports. React tests use simulated API responses and a DOM test environment. For a hosted check, use fictional records, register a patient, request an appointment, confirm it from reception and verify the patient's updated status. Also verify that deactivating a staff account invalidates its existing session.

## Google sign-in

The Login screen checks the API for a configured Google web client. The official
Google button is hidden until the server supplies a client ID. Existing users
enter the workspace assigned by the API. First-time patients must complete the
registration form and consent. Credentials and the registration ticket stay in
memory. The same clinic session handles both login methods.
