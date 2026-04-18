# Mafia V2: The Social Mystery Party Game

Mafia is a modern, real-time implementation of the classic social mystery party game. Play with friends online, manage roles, and survive the night!

> **Architecture**: This is the **frontend client**. The game server lives in a separate repository: [mafia-game-server](https://github.com/EnzoColinecul/mafia-game-server).

## 🚀 Key Features

- **Real-Time Synchronization**: WebSocket communication via Socket.IO for instant state updates.
- **Dynamic Roles**: Support for Mafia, Citizens, Doctor, Detective, and more.
- **Dedicated Game Server**: Authoritative backend handles all game logic and state.
- **Mobile Responsive**: Dark-mode first UI that looks great on any device.

## 🛠 Tech Stack

- **Framework**: [Next.js](https://nextjs.org/) (App Router)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Animations**: [Framer Motion](https://www.framer.com/motion/)
- **Real-time**: [Socket.IO Client](https://socket.io/) (WebSocket with polling fallback)
- **Backend**: [mafia-game-server](https://github.com/EnzoColinecul/mafia-game-server) (Node.js + Socket.IO + Redis)

## 🏃 Local Setup

### Prerequisites

The frontend requires the backend server to be running. Follow the setup instructions in [mafia-game-server](https://github.com/EnzoColinecul/mafia-game-server) first.

### Steps

1. **Clone the repository**:
   ```bash
   git clone https://github.com/EnzoColinecul/mafia-game.git
   cd mafia-game
   ```

2. **Install dependencies**:
   ```bash
   pnpm install
   ```

3. **Configure Environment Variables**:
   Create a `.env.local` file:
   ```env
   NEXT_PUBLIC_GAME_SERVER_URL=http://localhost:3001
   ```

4. **Run the development server**:
   ```bash
   pnpm dev
   ```

## 🌍 Deployment

- **Frontend**: Deploy to [Vercel](https://vercel.com/) (or any platform that supports Next.js). Set `NEXT_PUBLIC_GAME_SERVER_URL` to your production backend URL.
- **Backend**: Deploy via Docker or any Node.js host. See the [backend README](https://github.com/EnzoColinecul/mafia-game-server) for details.

For more detailed deployment steps, refer to [DEPLOYMENT.md](./DEPLOYMENT.md).

## 🕹 Legacy Version

The previous version of Mafia V2 was a **monolithic Next.js application** where both the frontend and game logic lived in a single repository. That version is preserved on the [`legacy`](https://github.com/EnzoColinecul/mafia-game/tree/legacy) branch.

### What changed

| Area | Legacy (`legacy` branch) | Current (v2) |
|---|---|---|
| **Architecture** | Monolithic Next.js app | Separate frontend + backend repos |
| **Real-time** | SSE (Server-Sent Events) with polling fallback | Socket.IO (WebSocket) |
| **Game state** | Vercel KV (Upstash Redis REST) | Redis via dedicated game server |
| **Game logic** | Next.js API routes (`app/api/room/`) | Authoritative Node.js server |
| **Deployment** | Vercel only (serverless) | Frontend on Vercel + backend on any host |

### Deprecated code

The following files remain in the codebase from the legacy architecture and are **not used** in the current version:

- `app/api/room/` — Legacy REST + SSE API routes
- `hooks/use-room-sync.ts` — Legacy SSE/polling hook (replaced by `hooks/use-game-socket.ts`)
- `lib/server/` — Legacy server-side utilities for Vercel KV

## 📄 License

This project is licensed under the MIT License.
