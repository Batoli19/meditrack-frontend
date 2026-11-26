# MediClinicTrack frontend

Folder structure for the planned React and TypeScript web app. The frontend developer owns the implementation.

| Folder | Intended work |
| --- | --- |
| `src/features/auth/` | Registration, sign-in, session restoration and sign-out |
| `src/features/patient/`, `reception/`, `clinician/`, `manager/`, `admin/` under `src/features/` | Role-specific workspaces |
| `src/api/` | Requests and error handling agreed with Alan |
| `src/components/` | Shared, accessible form controls and navigation |
| `tests/` | Browser checks for sign-in, role access and sign-out |

Use the backend [authentication implementation log](https://github.com/Batoli19/meditrack-backend/blob/main/docs/implementation-log.md) for shared decisions and test evidence.
