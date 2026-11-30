# Interview Copilot

Follow a Google Meet interview as it happens. Interview Copilot groups live captions by speaker, suggests talking points for technical questions, and saves the transcript for replay and reporting.

![Interview Copilot landing page with its Google Meet session form](docs/landing-page.png)

## How a session works

1. Sign in and paste a Google Meet link. The Express backend asks MeetStream to send a bot to the meeting.
2. MeetStream sends caption updates to the backend. It reconciles revisions and streams transcript entries and keyword-based coaching prompts to the React client over Socket.IO.
3. Open the dashboard after the call to revisit the transcript, review speaking patterns, and generate an interview report from the saved session in MongoDB.

## Run locally

Use Node.js 22.12 or newer and a running MongoDB instance. Install and start the backend from the repository root.

```sh
cd backend
npm ci
cp .env.example .env
```

Set a fresh, random `JWT_SECRET` in `.env` and point `MONGODB_URI` at your database. For live meetings, set `MEETSTREAM_API_KEY` and put your backend's public HTTPS base URL in `PUBLIC_WEBHOOK_URL`. Set a separate random `MEETSTREAM_WEBHOOK_SECRET`. The server supplies a token-bearing HTTPS callback URL to MeetStream for both captions and lifecycle events. Keep full callback URLs out of proxy logs. Generate each secret separately with `openssl rand -hex 32`.

```sh
npm run dev
```

In a second terminal, start the frontend from the repository root.

```sh
cd frontend
npm ci
npm run dev
```

Open [the local app](http://localhost:5173). The client connects to the API on port 5000. Check public API health at [the backend root](http://localhost:5000/). The socket diagnostics endpoint requires the signed-in user’s bearer token.

Rotating `JWT_SECRET` and restarting all backend instances invalidates existing sessions. Users must sign in again. Existing interviews without a verified owner remain inaccessible through user routes.

## Project layout

| Directory | Contents |
| --- | --- |
| `frontend/src/pages` | Session view, dashboard, replay, and reports |
| `backend/src/routes` | Authentication, meeting sessions, report and résumé endpoints |
| `backend/src/services` | Transcript reconciliation, speech analysis, and coaching prompts |

See the [transcript processing notes](backend/TRANSCRIPT_IMPROVEMENTS.md) for how partial captions become transcript entries.
