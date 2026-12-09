# PrepTrack

<p align="center"><img src="client/public/logo.png" width="100" alt="PrepTrack logo" /></p>
<h3 align="center">Track smarter. Revise consistently. Prepare with purpose.</h3>

<p align="center">
<img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" alt="React" />
<img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite" alt="Vite" />
<img src="https://img.shields.io/badge/Firebase-12-FFCA28?logo=firebase" alt="Firebase" />
<img src="https://img.shields.io/badge/Express-5-000000?logo=express" alt="Express" />
<a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-green" alt="MIT" /></a>
</p>

<p align="center"><a href="https://preptrack.ankurrai.in"><strong>Launch PrepTrack</strong></a> · <a href="https://preptrack-c7d42.web.app">Firebase Hosting</a> · <a href="https://github.com/Ankur-akr/PrepTrack/issues">Report an issue</a></p>

## Overview

PrepTrack is a full-stack DSA preparation workspace for students, competitive programmers and coding interview candidates. It brings scattered coding problems, revision lists, practice analytics and personal notes into one user-specific workspace.

![PrepTrack login artwork](client/public/login-bg.png)

*Application login artwork.*

## Contents

- [Features](#features)
- [Platform support](#platform-support)
- [Architecture](#architecture)
- [LeetCode synchronization](#leetcode-synchronization)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [API reference](#api-reference)
- [Data model and security](#data-model-and-security)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Verification and troubleshooting](#verification-and-troubleshooting)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Author and license](#author-and-license)

## Features

| Module | Functionality |
|---|---|
| Dashboard | Solved counts, pending revisions, progress charts and practice-pattern insights |
| Problem tracker | Add, edit and delete problems with platform, difficulty, topic, status and URL |
| URL assistance | Detect supported platforms and extract titles where supported |
| LeetCode integration | Import up to 15 recent accepted submissions, enrich metadata and skip duplicates |
| Revisions | Record revision count and last-revised date |
| Favourites | Bookmark important problems |
| Notes | Create, edit and delete personal preparation notes |
| Authentication | Google sign-in and email/password login and registration |
| Settings | Save LeetCode username and manage account preferences |
| Interface | Light and dark themes and protected routes |

Practice insights reflect tracked activity, not a validated assessment of proficiency.

## Platform support

| Platform | Manual tracking | URL assistance | Submission import |
|---|---|---|---|
| LeetCode | Yes | Platform and title | Recent accepted submissions |
| Codeforces | Yes | Platform | Not implemented |
| HackerRank | Yes | Platform | Not implemented |
| GeeksforGeeks | Yes | Platform and title where recognized | Not implemented |
| Other | Custom entry | Manual details | Not implemented |

## Architecture

The React SPA uses Firebase directly for authentication and user records. The Express proxy is used for LeetCode integration only.

```mermaid
flowchart LR
    U[User] --> UI[React and Vite SPA]
    H[Firebase Hosting] --> UI
    UI <-->|Sign in and session| A[Firebase Authentication]
    UI <-->|User-scoped reads and writes| DB[(Cloud Firestore)]
    A -.->|Authenticated UID| DB
    UI <-->|POST /api/leetcode| P[Express proxy]
    P <-->|Allowlisted GraphQL operations| L[LeetCode]
```

### User workflow

```mermaid
flowchart TD
    A[Sign in or register] --> B[Dashboard]
    B --> C[Add problem manually or by URL]
    B --> D[Sync LeetCode submissions]
    C --> E[Save tracked problems]
    D --> E
    E --> F[Review progress]
    F --> G[Mark for revision or favourite]
    G --> H[Revisit and update revision history]
    H --> F
    B --> I[Manage personal notes]
```

## LeetCode synchronization

Open **Settings**, enter your LeetCode username and select **Sync Recent Submissions**. The import is user-triggered, not a scheduled background sync.

```mermaid
sequenceDiagram
    actor U as User
    participant C as React client
    participant P as Express proxy
    participant L as LeetCode GraphQL
    participant F as Firestore
    U->>C: Sync recent submissions
    C->>P: recentAcSubmissions (limit 15)
    P->>L: Validated query
    L-->>P: Accepted submissions
    P-->>C: Submission list
    C->>F: Read tracked problems
    loop Each new submission
        C->>P: questionMeta
        P->>L: Fetch difficulty and topic tags
        L-->>P: Metadata
        P-->>C: Metadata or error
        C->>F: Save new solved problem
    end
    C-->>U: Added and skipped counts
```

Existing document IDs and platform/title combinations are checked to avoid duplicates and preserve user edits. Missing metadata falls back to Medium / Other, which can be edited. This is not a full-history import; availability depends on LeetCode's upstream service.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8, React Router 7 |
| UI | Custom CSS, Recharts 3, Lucide React |
| Authentication | Firebase Authentication |
| Persistence | Cloud Firestore |
| Integration server | Node.js, Express 5, Axios, CORS |
| Hosting configuration | Firebase Hosting, Render-compatible proxy |
| Tooling | npm, ESLint, Git |

## Getting started

### Prerequisites

Node.js 22.12+ or a newer supported LTS release, npm, Git and a Firebase project. Firebase CLI is required for deploying rules and hosting.

### 1. Clone

```bash
git clone https://github.com/Ankur-akr/PrepTrack.git
cd PrepTrack
```

### 2. Configure Firebase

Create your own Firebase project, register a web app, enable Google and Email/Password authentication, and create Firestore. Replace the existing web configuration in [client/src/firebase/config.js](client/src/firebase/config.js) with your own project's configuration. Add authorized domains as needed. Use a separate project for development.

```bash
npm install -g firebase-tools
firebase login
cd client
firebase use --add
firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
```

### 3. Start backend

From the repository root:

```bash
cd server
npm ci
```

Windows PowerShell:

```powershell
$env:ALLOWED_ORIGINS="http://localhost:5173"
npm start
```

macOS/Linux:

```bash
ALLOWED_ORIGINS=http://localhost:5173 npm start
```

Check http://localhost:5000/health.

### 4. Start frontend

From the repository root, in a second terminal:

```bash
cd client
npm ci
```

Create `client/.env.local`:

```dotenv
VITE_API_URL=http://localhost:5000
```

```bash
npm run dev
```

Open http://localhost:5173. The proxy is required only for LeetCode imports.

### Environment variables

| Variable | Location | Purpose |
|---|---|---|
| `VITE_API_URL` | Client | Proxy URL without trailing slash |
| `PORT` | Server | Defaults to 5000 |
| `ALLOWED_ORIGINS` | Server | Comma-separated permitted browser origins |

Never place private credentials in Vite environment variables; they are included in the client bundle.

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Returns `{"ok":true}` |
| POST | `/api/leetcode` | Executes an allowed LeetCode operation |

Recent submissions request:

```json
{"operation":"recentAcSubmissions","variables":{"username":"neetcode","limit":15}}
```

Question metadata request:

```json
{"operation":"questionMeta","variables":{"titleSlug":"two-sum"}}
```

Successful responses use a `{"data": ...}` envelope. Invalid requests return 400, rate-limited requests 429, and upstream failures 502. The proxy has a 10-second upstream timeout and a 30-request-per-minute per-IP limit. Standard problem and note CRUD uses the Firebase SDK directly.

## Data model and security

```text
users/{uid}
├── leetcodeHandle, updatedAt
├── problems/{problemId}
│   ├── title, platform, difficulty, topic, status, url
│   ├── isFavourite, revisionCount, lastRevised
│   ├── createdAt, updatedAt (when edited)
│   └── source, submittedAt (imported records)
└── notes/{noteId}
    └── note content, createdAt, updatedAt
```

- React routes require an authenticated session.
- Included Firestore rules restrict users to their own UID and nested documents when deployed.
- The proxy validates inputs, restricts GraphQL operations and limits request sizes and frequency.
- CORS is not authentication. Firebase ID token verification is not yet implemented on the proxy, and rate limiting is in-memory.
- Never deploy permissive Firestore rules or commit service-account credentials.

## Project structure

```text
PrepTrack/
├── client/
│   ├── public/                 # Logo, favicon and artwork
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/
│   │   │   ├── layout/
│   │   │   └── problems/
│   │   ├── context/AuthContext.jsx
│   │   ├── firebase/
│   │   │   ├── config.js
│   │   │   ├── services.js
│   │   │   └── leetcodeSync.js
│   │   ├── pages/              # Dashboard, Problems, Revisions,
│   │   │                       # Favourites, Notes, Settings, Login
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── firebase.json
│   ├── firestore.rules
│   └── package.json
├── server/
│   ├── server.js
│   └── package.json
├── CHANGES.md
├── LICENSE
└── README.md
```

## Deployment

### Backend — Render

Create a Node.js web service with these settings:

| Setting | Value |
|---|---|
| Root directory | `server` |
| Build command | `npm ci` |
| Start command | `npm start` |
| Health check | `/health` |
| Environment | `ALLOWED_ORIGINS` set to deployed frontend origins |

Use the generated service URL for the frontend. The server reads Render's supplied `PORT`.

### Frontend — Firebase Hosting

Create `client/.env.production`:

```dotenv
VITE_API_URL=https://YOUR-SERVICE.onrender.com
```

From `client/`:

```bash
npm ci
npm run build
firebase deploy --only firestore:rules,hosting --project YOUR_PROJECT_ID
```

The hosting configuration serves `dist/` and rewrites SPA routes to `index.html`. Add the deployed domain to Firebase authorized domains and the proxy allowlist.

## Verification and troubleshooting

From `client/`:

```bash
npm run lint
npm run build
```

Suggested smoke tests: sign in, add/edit a problem, toggle a favourite, mark a revision, create a note, import LeetCode submissions twice, and verify user-data isolation with two accounts.

| Symptom | Check |
|---|---|
| Missing or insufficient permissions | Authentication, Firebase project and deployed rules |
| Sync server not configured | Set `VITE_API_URL` and restart or rebuild |
| CORS error | Match frontend origin exactly in `ALLOWED_ORIGINS` |
| HTTP 429 | Wait for rate-limit window to reset |
| HTTP 502 | Check proxy logs and LeetCode availability |
| Unexpected empty dashboard | Check logs and Firestore rules; current read helpers can return empty arrays on errors |

## Roadmap

Potential improvements, not currently or fully implemented:

- Full-history LeetCode imports and additional platform integrations.
- Scheduled synchronization and server-side Firebase token verification.
- Daily streaks, weekly goals and overdue revision reminders.
- Improved error states and automated integration tests.
- Personalized recommendations and browser extension support.

See [CHANGES.md](CHANGES.md) for earlier fixes and known limitations.

## Contributing

Fork the repository, create a feature branch, make focused changes, run available checks and submit a pull request. Include reproduction steps for bugs without sharing private credentials.

## Author and license

Developed by **[Ankur Rai](https://github.com/Ankur-akr)** — B.Tech CSE, Uttaranchal University.

Licensed under the [MIT License](LICENSE). If PrepTrack helps your preparation, consider starring the repository.

<p align="center"><strong>Every problem solved is a step forward.</strong></p>