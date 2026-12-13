# Leon

Modular Discord bot written in TypeScript with a Next.js web dashboard and standalone database initializer.

## Structure

- `bot/` — TypeScript Discord bot (`discord.js`) supporting Slash, Prefix, or Both command modes, automatic user language detection (`en`, `pt`, `es`), and ticket workflows (threads or categories, staff/auto-add isolation).
- `frontend/` — Next.js 16 web application with Discord OAuth2 sign-in, interactive WYSIWYG ticket canvas, server configuration, and administrative access console.
- `scripts/` — Standalone database seeding script (`plans`, indexes, initial admin user).

## Prerequisites

- Node.js 20+
- MongoDB running locally or via Atlas URI
- Discord Application (`Client ID`, `Client Secret`, and `Bot Token`)

## Environment Setup

Copy the `.env.example` files and fill in your credentials:

- `scripts/.env` (from `scripts/.env.example`)
- `bot/.env` (from `bot/.env.example`)
- `frontend/.env.local` (from `frontend/.env.example`)

In your Discord Developer Portal OAuth2 settings, add:
`http://localhost:3000/api/auth/callback`

## Running

1. Initialize database plans, indexes, and admin account:
   ```bash
   cd scripts
   npm install
   npm run init
   ```

2. Start the Discord bot:
   ```bash
   cd bot
   npm install
   npm run dev
   ```

3. Start the web dashboard:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## License

MIT — see [LICENSE](./LICENSE).
