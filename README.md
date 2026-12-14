# MediClinicTrack portal

Use Node 22.18 or later. Run `npm ci`, then `npm run dev`. The local portal listens on http://127.0.0.1:5173 and calls http://127.0.0.1:3000/api by default. Start the matching [API](https://github.com/Batoli19/meditrack-backend) separately.

For Vercel, set `VITE_API_BASE_URL` to `https://meditrack-backend-dtgx.onrender.com/api`. This is also the production fallback. Never place Supabase service credentials or EmailJS keys here. Set the API's CORS origin to the exact Vercel site and allow the site's /login return URL in Supabase.

## Access and data

The login screen puts Continue with Google above the email form when Render supplies a Google web client ID. The Google client must allow the deployed site's exact origin. Google sign-in is separate from layout preferences.

Open `/demo` or select **Try demo** on the homepage or login screen. Start as a patient, request an appointment, then choose Reception in the demo bar and confirm it. Switch back to Patient to see the result. The five views share fictional data in memory. Leaving the demo or reloading clears its changes. It creates no real accounts, sends no mail and makes no clinic API requests. Use fictional details only.

**Cookie preferences** is available in the homepage footer, on the login and registration pages and in account settings. The first-party `meditrack_choice` cookie remembers the decision. Opting in enables `meditrack_sidebar` for the sidebar layout. Both expire after 180 days, have a host-only scope and use SameSite=Lax and Secure on HTTPS. Essential only removes the layout cookie. Neither cookie stores patient information or credentials.

Patients can register. An administrator provisions staff with a clinic and role. The API supplies each account's role and checks it again when the portal opens.

**Keep me signed in for 7 days** applies to password and Google sign-in for all five roles. Leave it unchecked on shared computers. The default session lasts up to one hour in tab storage. Opting in uses a first-party HttpOnly cookie and saves only a public session tag in local storage. The server requires both. A new tab verifies the account before showing clinic data. Logging out revokes the session and closes other tabs using that same sign-in.

Remembered sessions use the site's `/api` proxy. Keep the target in `vercel.json` aligned with the Render API and the Vite proxy aligned with the local API. The backend's `CORS_ORIGIN` must match the exact portal origin. Test by signing in on a trusted device, reopening the workspace in a fresh tab, logging out and opening that workspace again.

- `src/features/auth` contains sign-in, registration and recovery.
- `src/features/clinic/clinicApi.ts` sends authenticated requests. `clinicStore.tsx` reloads the authorised data after writes, on focus and every 30 seconds while visible.
- `src/features/patient` contains the booking review, appointment management and preferences.
- `src/features/clinic` contains reception, specialist, clinic manager and administrator workspaces. The internal role key remains `clinician`.

## Verify

Run `npm run build` and `npm test`. Node tests cover dates and reports. React tests use simulated API responses and a DOM test environment. For a hosted check, use fictional records, register a patient, request an appointment, confirm it from reception and verify the patient's updated status. Also verify that deactivating a staff account invalidates its existing session.

## Staff invitations

Under **Staff Accounts**, select **Add staff**, check the address and role, then select **Create and invite**. Gmail users sign in with Google. For other addresses, give the initial password to the staff member privately. If email fails after creation, use **Resend invite** on the existing staff record. The invitation contains only sign-in instructions. EmailJS acceptance does not confirm inbox delivery. The demo never sends mail.

## Google sign-in

The Login screen checks the API for a configured Google web client. The official
Google button is hidden until the server supplies a client ID. Existing users
enter the workspace assigned by the API. First-time patients must complete the
registration form and consent. Credentials and the registration ticket stay in
memory. The same clinic session handles both login methods.
