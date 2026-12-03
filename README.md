# flashcard-web

A flashcard web app for learning Japanese vocabulary, with a focus on honorific language (keigo) and workplace vocabulary. It supports multiple users, each with their own private decks, and uses spaced repetition (SM-2) to schedule reviews.

**Live demo:** https://flashcard-swart-omega.vercel.app

The demo runs on free tiers, so the first load may take a few seconds. You can sign up with any email to try it. The app has no password recovery, so please do not reuse a password from another service.

Note: the interface and the card translations are in Vietnamese. The Japanese content (words, furigana, example sentences) is the focus of the app.

## Features

- Email and password sign-up and login, with data separated per user
- Deck and card management (word, furigana, meaning, example sentence) with search and pagination
- Spaced repetition with the SM-2 algorithm, 3D card flip and keyboard shortcuts
- Two study directions (Japanese to Vietnamese and Vietnamese to Japanese) and reading hints
- AI card generation with Google Gemini, with automatic fallback across a list of models
- Basic statistics, plus JSON and Excel import and export

## Tech stack

- Next.js (App Router), React and TypeScript
- Tailwind CSS
- PostgreSQL with Drizzle ORM (Neon in production)
- Server Actions for all writes
- Authentication with `bcryptjs` (password hashing) and `jose` (signed JWT session cookie)
- Google Gemini API, called from the server with plain `fetch`
- Vitest for tests
- Deployed on Vercel

When you use AI card generation, the word you enter is sent to Google Gemini. On the free tier Google may use it to improve its products, so do not enter private information.

Built with the help of Claude Code.

## Getting started

Requirements: Node.js 20 or later, Docker, and a free Gemini API key from https://aistudio.google.com/apikey.

```bash
npm install
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run dev
```

On Windows PowerShell, use `copy .env.example .env` instead of `cp`. Before starting, edit `.env`:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (the value in `.env.example` matches the Docker setup) |
| `AUTH_SECRET` | Session signing key. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `GEMINI_API_KEY` | Your Gemini API key (server only) |
| `GEMINI_MODELS` | Comma-separated list of models in priority order, each as `id:rpm:rpd`, for example `gemini-3.5-flash-lite:13:450`. See https://ai.google.dev/gemini-api/docs/pricing for model IDs and free-tier limits |

Then open http://localhost:3000 and create an account.

## Scripts

```bash
npm test             # run unit tests
npm run build        # production build
npm run db:generate  # generate a migration from the schema
npm run db:migrate   # apply migrations
npm run db:studio    # browse the database
```