#  Video SDK

A monorepo for **live video consultations** on the VedicMeet platform. It includes React Native apps for end users and consultants, a Node.js/TypeScript API for video events and LiveKit integration, and Docker tooling to run LiveKit locally or on a server.

## Repository structure

| Package | Description |
|---------|-------------|
| [`video-sdk-user/`](video-sdk-user/) | **User app** — React Native client for customers (calls, chat, payments, LiveKit) |
| [`video-sdk-cons/`](video-sdk-cons/) | **Consultant app** — React Native client for astrologers/consultants |
| [`video-sdk-server/`](video-sdk-server/) | **Backend** — Express + TypeScript API, Socket.io, MongoDB, Redis, LiveKit |
| [`video-sdk-docke/`](video-sdk-docke/) | **Infrastructure** — Docker Compose for LiveKit and Redis |

```
video-sdk/
├── video-sdk-user/      # React Native (user)
├── video-sdk-cons/      # React Native (consultant)
├── video-sdk-server/    # API server
└── video-sdk-docke/     # LiveKit + Redis (Docker)
```

## Features

- **Real-time video/audio** via [LiveKit](https://livekit.io/) (`@livekit/react-native`, `livekit-server-sdk`)
- **Video events** — create, join, and manage live sessions with participants, waitlists, and blocking
- **Real-time messaging** — Socket.io with MongoDB adapter for scalable chat
- **Interactive streaming** — polls, Q&A, gifts, and emoji reactions (see [server docs](video-sdk-server/README_INTERACTIVE_FEATURES.md))
- **Authentication** — JWT-based auth with roles (user, moderator, admin); see [authentication guide](video-sdk-server/README_AUTHENTICATION.md)
- **Mobile integrations** — Firebase (push/analytics), VoIP/CallKeep for incoming calls, Razorpay/PhonePe (user app)

## Tech stack

| Layer | Technologies |
|-------|----------------|
| Mobile | React Native 0.73, Redux Toolkit, React Navigation, LiveKit |
| Backend | Node.js, Express, TypeScript, Mongoose, Socket.io, BullMQ |
| Real-time media | LiveKit Server, Redis |
| Data | MongoDB |

## Prerequisites

- **Node.js** ≥ 18
- **MongoDB** (local or Atlas)
- **Redis** (for LiveKit and job queues)
- **React Native environment** — [setup guide](https://reactnative.dev/docs/environment-setup) for iOS/Android
- **Docker & Docker Compose** (optional, for local LiveKit)

## Quick start

### 1. LiveKit (Docker)

From `video-sdk-docke/`:

```bash
cd video-sdk-docke
docker compose up -d
```

LiveKit listens on port **7880**. Configure `LIVEKIT_DOMAIN` or `EC2_PUBLIC_IP` for production WebRTC. See [SUBDOMAIN_SETUP.md](video-sdk-docke/SUBDOMAIN_SETUP.md) for SSL/subdomain setup on EC2.

### 2. Backend server

```bash
cd video-sdk-server
cp .env.example .env   # edit with your values
npm install
npm run dev            # development with nodemon
```

Build and run for production:

```bash
npm run build
npm start
```

Default API base: `http://localhost:4000/api` (set `PORT` in `.env`).

**Seed development data** (development only — wipes existing data):

```bash
npm run seed
```

See [scripts/README.md](video-sdk-server/scripts/README.md).

### 3. Mobile apps

Each app is an independent React Native project.

**User app:**

```bash
cd video-sdk-user
npm install
npm start          # Metro bundler
npm run android    # or npm run ios
```

**Consultant app:**

```bash
cd video-sdk-cons
npm install
npm start
npm run android    # or npm run ios
```

Point API and LiveKit URLs in each app’s config (e.g. `video-sdk-user/src/utils/constant.js`, `video-sdk-cons/src/utils/constants.js`) at your backend and LiveKit instance before testing against non-default environments.

## Environment variables

### Server (`video-sdk-server/.env`)

| Variable | Description |
|----------|-------------|
| `PORT` | HTTP/HTTPS port (default `4000`) |
| `MONGO_URI` | MongoDB connection string |
| `MONGO_DB_NAME` | Database name |
| `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` | LiveKit credentials |
| `LIVEKIT_URL` | LiveKit WebSocket URL (e.g. `ws://localhost:7880`) |
| `REDIS_URL` | Redis connection for queues/cache |
| `JWT_SECRET` | Secret for signing JWTs |
| `NODE_ENV` | `development` or `production` |

See [`.env.example`](video-sdk-server/.env.example) for the full list (Stripe, S3, APN, etc.).

### Docker LiveKit (`video-sdk-docke/`)

Set `LIVEKIT_DOMAIN`, `LIVEKIT_URL`, or `EC2_PUBLIC_IP` when deploying so WebRTC clients can reach the server. **Do not commit production API keys**; rotate any keys that appear in sample compose files.

## API overview

Base path: `/api`

| Route prefix | Purpose |
|--------------|---------|
| `GET /api/` | Health check |
| `/api/video-events` | Create/manage live events, participants, waitlist, tokens |
| `/api/livekit` | LiveKit webhooks, data channel, message history |

All `/api/video-events` and most `/api/livekit` routes require authentication (`Authorization: Bearer <token>`). The LiveKit webhook endpoint is unauthenticated.

Example:

```http
GET /api/
# → Video SDK API is running
```

Detailed auth and interactive-feature APIs are documented under `video-sdk-server/`:

- [README_AUTHENTICATION.md](video-sdk-server/README_AUTHENTICATION.md)
- [README_INTERACTIVE_FEATURES.md](video-sdk-server/README_INTERACTIVE_FEATURES.md)

## Architecture (high level)

```mermaid
flowchart LR
  subgraph clients [Mobile clients]
    User[video-sdk-user]
    Cons[video-sdk-cons]
  end

  subgraph backend [video-sdk-server]
    API[Express API]
    SIO[Socket.io]
    DB[(MongoDB)]
  end

  subgraph media [Real-time media]
    LK[LiveKit Server]
    Redis[(Redis)]
  end

  User --> API
  Cons --> API
  User --> LK
  Cons --> LK
  API --> DB
  API --> LK
  SIO --> DB
  LK --> Redis
```

1. Clients obtain a **LiveKit token** from the backend (video event routes).
2. Clients connect to **LiveKit** for audio/video.
3. The **API** persists events, participants, chat, and wallet data in **MongoDB**.
4. **Socket.io** handles real-time app events; **Redis** backs LiveKit and BullMQ workers.

## Development scripts

### Server

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API with hot reload |
| `npm run build` | Compile TypeScript |
| `npm start` | Run compiled server |
| `npm run worker` | Run background job worker |
| `npm run seed` | Populate DB with test data |

### Mobile

| Command | Description |
|---------|-------------|
| `npm start` | Start Metro |
| `npm run android` | Run on Android |
| `npm run ios` | Run on iOS |
| `npm test` | Run Jest tests |

## Platform notes

- **iOS**: Open `ios/*.xcworkspace` in Xcode; configure signing, push certificates, and VoIP capabilities for call features.
- **Android**: Requires `google-services.json` for Firebase; CallKeep and notification channels are configured under `android/`.
- **Payments & auth**: User app integrates Google Sign-In, Facebook SDK, Razorpay, and PhonePe; ensure matching keys and merchant IDs in your environment.

## Related documentation

| Document | Location |
|----------|----------|
| Authentication & RBAC | [video-sdk-server/README_AUTHENTICATION.md](video-sdk-server/README_AUTHENTICATION.md) |
| Polls, Q&A, gifts, emojis | [video-sdk-server/README_INTERACTIVE_FEATURES.md](video-sdk-server/README_INTERACTIVE_FEATURES.md) |
| Database seeding | [video-sdk-server/scripts/README.md](video-sdk-server/scripts/README.md) |
| LiveKit subdomain / SSL | [video-sdk-docke/SUBDOMAIN_SETUP.md](video-sdk-docke/SUBDOMAIN_SETUP.md) |
| User app (RN boilerplate) | [video-sdk-user/README.md](video-sdk-user/README.md) |
| Consultant app (RN boilerplate) | [video-sdk-cons/README.md](video-sdk-cons/README.md) |

## License

MIT (see [video-sdk-server/package.json](video-sdk-server/package.json)).
