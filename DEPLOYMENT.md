# Deployment Runbook (Vercel)

## 1) Prerequisites
- Create a Vercel KV database (or Upstash Redis REST endpoint).
- Set environment variables from `.env.example` in Vercel Project Settings.

## 2) Build and Verify
- Run `npm run build` locally.
- Verify API routes:
  - `GET /api/room?code=XXXXXX`
  - `POST /api/room` (`create`, `replace`, `join`, `leave` operations)
  - `PATCH /api/room?code=XXXXXX` (`seen-role`, `vote`, `night-action`)
  - `GET /api/room/events?code=XXXXXX` (SSE stream)

## 3) Launch Checklist
- Confirm room version conflict behavior (`409`) is handled on host updates.
- Confirm host-only operations fail without valid `hostToken`.
- Confirm rate-limits return `429` under repeated spam.
- Confirm room expiry works with `ROOM_TTL_SECONDS`.

## 4) Rollback
- Re-deploy the previous healthy deployment in Vercel.
- Keep KV data; room TTL will automatically clear old rooms.

## 5) Incident Checks
- If users cannot join: verify KV env vars and API `429` rates.
- If host actions fail: verify local host token persisted in browser storage.
- If realtime stalls: SSE auto-falls back to polling every 2.5s.
