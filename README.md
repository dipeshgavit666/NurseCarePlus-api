# NurseCare+ API

Backend REST API for **NurseCare+**, a post-discharge patient care platform connecting nurses, patients, and family caregivers. Handles patient profiles, medication schedules, health logging, appointments, and emergency SOS alerts with push notifications.

## Tech Stack

- **Runtime**: Node.js + TypeScript (via `tsx`)
- **Framework**: Express 4
- **Database**: MongoDB via Mongoose
- **Auth**: JWT (`jsonwebtoken`) + `bcryptjs` password hashing
- **Push Notifications**: Expo Server SDK
- **File Storage**: Cloudinary (medicine photos)
- **QR Codes**: `qrcode`
- **Other**: Helmet, CORS, express-rate-limit, Morgan, Multer, Firebase Admin (configured, optional)

## Project Structure

```
src/
├── server.ts                 # App entrypoint, middleware, route mounting
├── config/
│   ├── db.ts                 # MongoDB connection
│   ├── cloudinary.ts         # Cloudinary config
│   └── firebase.ts           # Firebase Admin config (Firestore/Messaging)
├── middleware/
│   ├── auth.ts                # protect (JWT) + authorize (role check)
│   └── errorHandler.ts        # Central error handler
├── models/                    # Mongoose schemas
│   ├── User.ts                # nurse | patient | family
│   ├── Patient.ts
│   ├── Medication.ts
│   ├── MedicationLog.ts
│   ├── HealthLog.ts
│   ├── Appointment.ts
│   └── SOSEvent.ts
├── controllers/                # Route handlers
├── routes/                     # Express routers
└── services/
    └── notification.service.ts # Expo push notification helpers
```

## Roles

| Role     | Capabilities |
|----------|--------------|
| `nurse`  | Create/manage patients, medications, appointments, diet plans |
| `patient`| Log health data, mark medications taken, trigger SOS, view own care plan (logs in via QR code, not email/password) |
| `family` | Link to a patient via invite code, view read-only dashboard, receive alerts, trigger SOS |

## Getting Started

### Prerequisites
- Node.js 18+
- A MongoDB instance (local or Atlas)
- (Optional) Cloudinary account for medicine photo uploads
- (Optional) Firebase project for Firestore/Messaging

### Install

```bash
npm install
```

### Configure environment

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `PORT` | Server port (default 5000) |
| `NODE_ENV` | `development` \| `production` |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign auth tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `30d` |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Cloudinary credentials for medicine photo uploads |
| `FIREBASE_PROJECT_ID` / `FIREBASE_PRIVATE_KEY` / `FIREBASE_CLIENT_EMAIL` | Firebase Admin service account credentials |
| `EMERGENCY_NUMBER` | Default emergency contact number |
| `CLIENT_URL` | Allowed CORS origin for the frontend app |

### Run

```bash
npm run dev     # tsx watch — hot reload for development
npm run build    # compile TypeScript to dist/
npm start        # run compiled build (production)
```

The API listens on `http://localhost:<PORT>` and exposes a health check at `GET /api/health`.

## API Overview

All routes below (except `/api/health` and `/api/auth/*`) require a `Bearer <token>` `Authorization` header, obtained from login/register/QR login.

### Auth — `/api/auth`
| Method | Path | Description |
|---|---|---|
| POST | `/register` | Register a nurse or family account |
| POST | `/login` | Email/password login (nurse, family) |
| POST | `/qr-login` | Patient login by scanning their QR code (`{ qrData }`) |
| GET | `/me` | Get current authenticated user |

### Patients — `/api/patients`
| Method | Path | Role | Description |
|---|---|---|---|
| GET | `/me` | patient | Get own patient profile |
| GET | `/linked` | family | Get linked patient profile |
| POST | `/` | nurse | Create a patient (auto-generates login user, invite code, QR code) |
| GET | `/` | nurse | List all patients for this nurse |
| GET | `/:id` | any | Get a patient by ID |
| PATCH | `/:id/diet` | nurse | Set custom diet (`eat[]`, `avoid[]`) |
| PATCH | `/:id/health-status` | nurse | Set `stable` \| `monitor` \| `critical` |
| POST | `/link-family` | family | Link a family account to a patient via invite code |

### Medications — `/api/medications`
| Method | Path | Role | Description |
|---|---|---|---|
| POST | `/` | nurse | Create a medication with a dosing schedule |
| GET | `/patient/:patientId` | any | Active medications for a patient |
| POST | `/:medicationId/taken` | any | Mark a dose taken (`{ scheduledTime }`) |
| GET | `/patient/:patientId/history` | any | Medication log history (`?days=`) |
| POST | `/:medicationId/photo` | nurse | Upload medicine photo (multipart, field `photo`) |
| POST | `/check-missed` | — | Scans for missed doses and notifies family/nurse (intended for a cron job) |

### Health Logs — `/api/health-logs`
| Method | Path | Description |
|---|---|---|
| POST | `/` | Log/upsert today's vitals (BP, pulse, blood sugar, weight); returns any out-of-range alerts |
| GET | `/patient/:patientId` | Logs for the last N days (`?days=`) |
| GET | `/patient/:patientId/today` | Today's log, if any |
| GET | `/patient/:patientId/summary` | 7-day averages |

### Appointments — `/api/appointments`
| Method | Path | Description |
|---|---|---|
| POST | `/` | Create an appointment |
| GET | `/patient/:patientId/upcoming` | Next 5 upcoming appointments |
| GET | `/patient/:patientId` | All appointments |
| PATCH | `/:id/complete` | Mark completed |

### SOS — `/api/sos`
| Method | Path | Description |
|---|---|---|
| POST | `/` | Trigger an SOS event (`{ patientId, location }`); notifies nurse + linked family |
| GET | `/patient/:patientId` | SOS history (last 20) |
| PATCH | `/:id/resolve` | Mark an SOS event resolved |

### Users — `/api/users`
| Method | Path | Description |
|---|---|---|
| POST | `/push-token` | Save an Expo push token for the current user |

## Notifications

`notification.service.ts` sends push notifications via Expo for:
- Medication reminders & missed-dose alerts
- Out-of-range health readings
- SOS emergencies (with a Google Maps link if location is available)
- Upcoming appointments

Push delivery requires the client to register a token via `POST /api/users/push-token`.

## Security Notes

- Passwords are hashed with `bcryptjs`.
- All protected routes require a valid JWT (`middleware/auth.ts`).
- Role-based access is enforced with `authorize(...roles)`.
- `helmet`, `cors`, and `express-rate-limit` (100 req / 15 min) are applied globally.
