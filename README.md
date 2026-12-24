<p align="center">
  <img src="docs/assets/preptrack-banner.svg" alt="PrepTrack — Build skills. Stay consistent." width="100%" />
</p>

<p align="center">
  <a href="https://preptrack.ankurrai.in"><img src="https://img.shields.io/badge/Open_PrepTrack-047857?style=for-the-badge" alt="Open PrepTrack" /></a>
  <a href="https://github.com/Ankur-akr/PrepTrack/actions/workflows/ci.yml"><img src="https://github.com/Ankur-akr/PrepTrack/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-818cf8" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="#features">Features</a> · <a href="#architecture">Architecture</a> · <a href="#getting-started">Getting started</a> · <a href="#roadmap">Roadmap</a> · <a href="#developer">Developer</a>
</p>

## Overview

**PrepTrack** is a full-stack coding preparation workspace designed for students, competitive programmers and technical interview candidates. Track problems, build consistent practice habits, organize revisions and understand your recorded preparation progress in one place.

The redesigned workspace combines **glassmorphism, a responsive bento dashboard and Linear-inspired utility pages**. It emphasizes readable analytics and practical workflows rather than visual clutter.

> Build skills. Stay consistent. Consistency compounds.

**Live application:** [preptrack.ankurrai.in](https://preptrack.ankurrai.in) · [Firebase mirror](https://preptrack-c7d42.web.app)

**Week 3.5** adds a daily focus panel, a seven-day comparison, mobile navigation and compact problem cards. Use **Ctrl + K** or **⌘ + K** for quick actions, or tap **More** on mobile.


## Features

| Workspace | Capabilities |
| --- | --- |
| **Dashboard** | Six metrics: total solved, pending revisions, current streak, longest streak, daily target and last seven days |
| **Practice analytics** | 26-week activity calendar with month labels, weekly chart, difficulty distribution and top topics |
| **Daily goals** | Set 1–100 problems per day; save the target to your account |
| **Problem library** | Add, edit, delete and search; filter by platform, topic, difficulty and status; sort and paginate |
| **LeetCode sync** | Authenticated, user-triggered import of up to 15 recent accepted submissions with metadata and duplicate checks |
| **Revisions** | Review overdue and due problems, rate recall and preview upcoming reviews |
| **Favourites and notes** | Bookmark problems and keep personal preparation notes |
| **Account** | Google sign-in, email/password registration and login, saved LeetCode handle |
| **Experience** | Persistent light/dark themes, responsive navigation, skeleton loaders, toast feedback and empty states |
| **Branding** | Custom SVG logo and favicon, responsive footer and public About Developer page |

Streaks and activity are derived from currently tracked solved/revision records using submission, solve or creation dates. Legacy records can be approximate; deleted problems and previous revision events are not represented. Insights are practice-pattern summaries, not a validated measure of mastery.

## Design system

<p align="center"><img src="client/public/brand/logo-icon.svg" width="84" alt="PrepTrack code and progress symbol" /></p>

| Token | Midnight Emerald | Cloud Emerald |
| --- | --- | --- |
| Background | `#080D16` | `#F1F5F9` |
| Surface | `#111827` | `#FFFFFF` |
| Primary | `#34D399` | `#047857` |
| Indigo accent | `#A5B4FC` | `#4F46E5` |
| Text | `#F1F5F9` | `#0F172A` |

Glass surfaces are reserved for the dashboard, navigation, authentication and feedback. Utility pages use solid surfaces for readability. The shared theme respects saved preferences and the system color scheme on first use. See [design documentation](docs/ui-design.md).

## Architecture

The React SPA uses Firebase Authentication and Firestore directly. Express acts as a restricted, authenticated LeetCode integration proxy; it is not the primary database.

```mermaid
flowchart LR
    U[User] --> UI[React workspace]
    H[Firebase Hosting] --> UI
    UI <-->|Sign-in and ID token| A[Firebase Auth]
    UI <-->|UID-scoped CRUD| DB[(Cloud Firestore)]
    UI -->|Bearer ID token + operation| P[Express on Render]
    P -->|Verify signature and claims| K[Google signing certificates]
    P <-->|Allowlisted GraphQL| L[LeetCode]
    P -->|Submission data| UI
```

### Practice workflow

```mermaid
flowchart TD
    A[Sign in] --> B[Bento dashboard]
    B --> C[Add or import problems]
    C --> D[Track solved problems]
    D --> E[Activity, streaks and goals]
    D --> F[Mark for revision]
    F --> G[Revisit problem]
    G --> D
    B --> H[Favourites and notes]
```

### LeetCode synchronization

Open Settings, save your LeetCode handle, and select **Sync Recent Submissions**.

```mermaid
sequenceDiagram
    actor U as User
    participant C as React
    participant A as Firebase Auth
    participant P as Express
    participant L as LeetCode
    participant F as Firestore
    U->>C: Sync recent submissions
    C->>A: Get ID token
    A-->>C: ID token
    C->>P: Bearer token + recentAcSubmissions
    P->>P: Verify token and validate operation
    P->>L: GraphQL request
    L-->>P: Accepted submissions
    P-->>C: Submission list
    C->>F: Read existing problems
    loop New problem
        C->>P: Authenticated questionMeta request
        P->>L: Fetch metadata
        L-->>P: Difficulty and topic
        P-->>C: Metadata
        C->>F: Transactional insert if absent
    end
    C-->>U: Added and skipped counts
```

Existing problem IDs and platform/title combinations are checked to preserve user edits. Metadata failures can fall back to Medium / Other. The current web sync is not a full-history importer or background service.

| Platform | Manual tracking | Submission import |
| --- | --- | --- |
| LeetCode | Yes | Recent accepted submissions |
| Codeforces | Yes | Planned |
| HackerRank | Yes | Planned |
| GeeksforGeeks | Yes | Planned |
| Other | Custom entry | Not implemented |

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7 |
| UI | Custom CSS, SVG, Lucide React, Recharts 3 |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Integration server | Node.js, Express 5, Axios, CORS |
| Hosting | Firebase Hosting, Render |
| Testing & CI | Node test runner, GitHub Actions, npm |
| Development | Git, ESLint |

## Getting started

### Prerequisites

Node.js 24 LTS (recommended, matching CI), npm, Git and a Firebase project. Install Firebase CLI if deploying hosting or rules.

### 1. Clone

```bash
git clone https://github.com/Ankur-akr/PrepTrack.git
cd PrepTrack
```

### 2. Configure Firebase

Create a separate development Firebase project and web app, enable Google and Email/Password providers, create Firestore, and authorize localhost as needed. Replace the web configuration in [client/src/firebase/config.js](client/src/firebase/config.js) with your project's configuration.

```bash
npm install -g firebase-tools
firebase login
cd client
firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
cd ..
```

Do not deploy development rules to the production project. Validate rule compatibility first.

### 3. Run the backend

From the repository root:

```bash
cd server
npm ci
npm test
```

Git Bash / macOS / Linux:

```bash
export FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
export ALLOWED_ORIGINS=http://localhost:5173
export PORT=5000
npm run dev
```

PowerShell:

```powershell
$env:FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
$env:ALLOWED_ORIGINS="http://localhost:5173"
$env:PORT="5000"
npm run dev
```

Check [http://localhost:5000/health](http://localhost:5000/health). Expected JSON: `{"ok":true}`.

### 4. Run the frontend

Open a second terminal from the repository root:

```bash
cd client
npm ci
```

Create `client/.env.local`:

```dotenv
VITE_API_URL=http://localhost:5000
```

```bash
npm test
npm run build
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173).

### Environment variables

| Name | Location | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Client | Proxy base URL without trailing slash |
| `FIREBASE_PROJECT_ID` | Server | Firebase project matching the client's ID tokens; required for sync |
| `ALLOWED_ORIGINS` | Server | Comma-separated browser origins |
| `PORT` | Server | Defaults to 5000 locally; hosting provider may supply it |

The server reads process environment variables; the example file is a reference, not automatically loaded by the current start script. Never put private credentials in Vite variables or commit service-account keys.

## API reference

| Method | Endpoint | Authentication |
| --- | --- | --- |
| GET | `/health` | Public |
| POST | `/api/leetcode` | Firebase ID token in Authorization header |

The browser obtains its token with Firebase Auth and sends `Authorization: Bearer <ID_TOKEN>`.

Recent submissions:

```json
{"operation":"recentAcSubmissions","variables":{"username":"neetcode","limit":15}}
```

Question metadata:

```json
{"operation":"questionMeta","variables":{"titleSlug":"two-sum"}}
```

Success response: `{"data": ...}`.

| HTTP status | Meaning |
| --- | --- |
| 400 | Invalid operation or input |
| 401 | Missing, malformed, invalid or expired ID token |
| 429 | In-memory per-IP rate limit reached |
| 502 | Upstream LeetCode failure |
| 503 | Firebase project not configured |

The proxy accepts only predefined operations, limits JSON bodies to 10 KB, uses a 10-second upstream timeout and allows 30 requests per minute per IP.

## Data model and security

```text
users/{uid}
├── leetcodeHandle, dailyGoal, updatedAt
├── problems/{problemId}
│   ├── title, platform, difficulty, topic, status, url
│   ├── isFavourite, revisionCount, lastRevised, reviewDays?, confidence?
│   ├── createdAt, updatedAt, solvedAt (where available)
│   └── source, submittedAt (imported records)
└── notes/{noteId}
    └── title, content, createdAt, updatedAt
```

- Protected workspace routes require sign-in; login and About Developer are public.
- Firestore rules enforce owner-only access and validate supported record fields when deployed.
- The proxy verifies Firebase ID token signatures and claims using Google's public certificates.
- Duplicate inserts use transactions; review transactions reject stale revision counts.
- CORS restricts browser origins but is not a substitute for authentication.

Current limitations include in-memory IP rate limiting, no token revocation check, no dedicated activity-event history and no migration of pre-existing duplicate records.

## Project structure

```text
PrepTrack/
├── .github/workflows/ci.yml
├── client/
│   ├── public/
│   │   ├── brand/logo-icon.svg
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/
│   │   │   ├── layout/          # Navigation and footer
│   │   │   ├── problems/
│   │   │   └── ui/              # Logo, toasts, loaders
│   │   ├── context/             # Authentication and theme
│   │   ├── firebase/            # Config, CRUD and sync
│   │   ├── pages/               # Workspace, login, developer
│   │   ├── styles/workspace.css
│   │   ├── utils/activity.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── test/activity.test.js
│   ├── firebase.json
│   └── firestore.rules
├── server/
│   ├── auth.js
│   ├── server.js
│   ├── .env.example
│   └── test/api.test.js
├── docs/
├── CHANGES.md
├── LICENSE
└── README.md
```

## Deployment

### Backend — Render

| Setting | Value |
| --- | --- |
| Root directory | `server` |
| Build command | `npm ci` |
| Start command | `npm start` |
| Health check | `/health` |
| Environment | `FIREBASE_PROJECT_ID`, `ALLOWED_ORIGINS` |

Set the project ID to the Firebase project used by the frontend. Include the precise deployed frontend origins in the allowlist.

### Frontend — Firebase Hosting

Create `client/.env.production` with the deployed proxy URL:

```dotenv
VITE_API_URL=https://YOUR-SERVICE.onrender.com
```

From `client/`:

```bash
npm ci
npm test
npm run build
firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
firebase deploy --only hosting --project YOUR_PROJECT_ID
```

Test updated rules in a development project first; deploy compatible rules before enabling the new goal and solve-date fields. Firebase Hosting serves `dist/` and rewrites SPA routes to `index.html`. Coordinate frontend and backend releases: older frontends do not send the required token.

The developer page expects the optional local asset `client/public/brand/developer.webp`; it displays initials if absent. Add the approved photograph before deployment if desired.

## Testing and troubleshooting

CI installs dependencies, runs client activity and scheduling tests and backend API tests, and builds the frontend. Manual acceptance checks should cover authentication, CRUD, revision updates, goal persistence, themes, mobile layouts, developer page, and repeated sync.

| Symptom | Resolution |
| --- | --- |
| Vite not recognized | Run `npm ci` in client and use a supported Node version |
| Authentication required | Check that the deployed bundle sends the Authorization header; rebuild and redeploy the correct frontend |
| Invalid or expired token | Sign in again; verify Firebase project ID and backend token configuration |
| Authentication not configured | Set server `FIREBASE_PROJECT_ID` |
| Missing permissions | Verify UID, Firebase project and deployed Firestore rules |
| CORS error | Match the exact origin in `ALLOWED_ORIGINS` |
| Sync server not configured | Set `VITE_API_URL` and restart or rebuild |
| 429 / 502 | Check rate limit or upstream service and proxy logs |
| White screen | Inspect browser console and run the production build before deployment |

## Week 3 revisions

Choose **Needs Revision** on a problem to make it due today. **All due** includes overdue problems first, followed by today’s reviews. **Upcoming** shows scheduled problems. The dashboard counts only reviews due now.

| Recall | Next review |
| --- | --- |
| Again | Tomorrow |
| Good | At least 3 days, doubling the last interval |
| Easy | At least 7 days, tripling the last interval |
| Done | Count the review, mark solved and stop scheduling |

Intervals use local calendar days and stop growing at 90 days. Existing revision entries start due immediately. Changing a problem out of revision clears the schedule.

**Release order** — Review and deploy the updated Firestore rules before merging the frontend. From `client`, use `firebase deploy --only firestore:rules --project preptrack-c7d42` after comparing with the live rules. Hosting CI does not publish rules. Without the new rules, saving a rating fails.

## Roadmap

| Phase | Scope | Status |
| --- | --- | --- |
| Week 1 | Security, data consistency, CI and repository hygiene | Implemented |
| Week 2 | Dashboard, goals, activity, filters and responsive UX | Implemented |
| Week 2.5 | Premium UI, logo, favicon, footer and developer page | Implemented |
| Week 3 | Spaced repetition, confidence ratings, due/overdue queues | Implemented |
| Week 3.5 | Mobile cards, quick actions, daily focus and weekly comparisons | Implemented |
| Week 4 | DSA roadmaps and richer notes | Planned |
| Weeks 5–6 | Recommendations, AI assistance and integrations | Planned |
| Weeks 7–8 | Interview preparation and product expansion | Planned |

See [Week 1](docs/week-1.md), [Week 2](docs/week-2.md), [UI design](docs/ui-design.md) and [earlier changes](CHANGES.md). Planned functionality is not part of the current release.

## Contributing

Fork the repository, create a focused feature branch, run the tests and production build, and open a pull request. Report reproducible bugs through [GitHub Issues](https://github.com/Ankur-akr/PrepTrack/issues). Remove tokens and personal data from logs before sharing.

## Developer

**Ankur Kumar Rai** — Full Stack Developer · Computer Science Student, Uttaranchal University.

[GitHub](https://github.com/Ankur-akr) · [LinkedIn](https://www.linkedin.com/in/ankur-akr) · [APEX GRID](https://apex-grid-six.vercel.app/) · [Bulk Email Sender](https://github.com/Ankur-akr/bulk-email-sender-v2.0)

The app includes a public developer profile at `/about-developer`.

## License

Released under the [MIT License](LICENSE).

---

<p align="center">
  <img src="client/public/brand/logo-icon.svg" width="38" alt="PrepTrack" /><br/>
  <strong>Consistency compounds.</strong><br/>
  Designed &amp; engineered by Ankur Kumar Rai
</p>
