# Ludo Arena — Multiplayer Ludo & Snakes and Ladders

Monorepo (npm workspaces):

- `client/` — React + TypeScript + Tailwind + Framer Motion + Socket.IO client
- `server/` — Node + Express + Socket.IO + Prisma + PostgreSQL

## Run locally

Requires PostgreSQL running locally and Node 20+.

```
npm install
cp server/.env.example server/.env   # edit DATABASE_URL / JWT_SECRET as needed
npm run prisma:migrate -w server     # first time only
npm run dev:server                   # http://localhost:4000
npm run dev:client                   # http://localhost:5173
```

Create a room from the Lobby, copy the room link, and open it in another browser
(or send it to a friend) to test real multiplayer — moves are validated server-side
and broadcast over Socket.IO to every client in the room.

## What's implemented (Phase 1-ish slice)

- Guest / register / login auth (JWT)
- Create / join rooms with shareable links, lobby with ready/start, host controls
- Server-authoritative dice rolls, turn order, and move validation for both games
- Full Snakes & Ladders rules (snakes, ladders, exact-roll-to-finish, six = extra turn)
- Core Ludo rules (entering on six, capturing, safe cells, home stretch, exact finish,
  extra turn on six/capture/finish)
- Live room chat
- Match persistence + win/loss stats + global leaderboard
- Animated landing page, auth, lobby, room, and profile pages

## Known gaps / next phases

- Sound/music assets are referenced (`client/public/sounds/*.mp3`) but not bundled —
  drop in royalty-free files and sound effects will play automatically.
- Ludo three-consecutive-sixes forfeiture and some edge-case rule variants may need
  tuning against your preferred rule set.
- No automated test suite yet (manual engine smoke-tested).
- Not yet deployed; CORS/env wiring is ready for Phase 11 but untested on a real host.
- Avatar picker, animated celebrations/confetti, and mobile polish are not built yet.
