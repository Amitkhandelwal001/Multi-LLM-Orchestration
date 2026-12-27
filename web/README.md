# Two agents: web app

A chat app that asks OpenAI and Nemotron the same question and combines their answers. You can also pick a single agent. For an overview of the project, see the [main README](../README.md).

## Run it

```bash
cd web
npm install
npm run dev
```

Open <http://localhost:3000>. With only the OpenAI and OpenRouter keys in the project's root `.env`, the app runs as a **local preview**: no login, and chats are lost when the server restarts. Production refuses to run without the keys below.

## Add login and saved chats

1. **Clerk (login):** create an application at [dashboard.clerk.com](https://dashboard.clerk.com). Copy its publishable key and secret key.
2. **Supabase (database):** create a project at [supabase.com/dashboard](https://supabase.com/dashboard). Open the SQL Editor, paste [`supabase/schema.sql`](./supabase/schema.sql) and run it once.
3. Copy the project URL, and the **secret** key (`sb_secret_...`) from Settings > API Keys.
4. Add all four values to the root `.env`, using the names in [`.env.example`](../.env.example), and restart the server.

The Supabase secret key gives full database access. Never put it in browser code or in a variable that starts with `NEXT_PUBLIC_`.

## How it works

| Part | File |
|---|---|
| Streaming chat API | `app/api/chat/route.ts` |
| Models, prompts and timeouts | `lib/ask.ts`, `lib/agents.ts` |
| Limits and memory length | `lib/limits.ts` |
| Login checks | `lib/auth.ts` |
| Chat storage | `lib/store/` |
| Start page (public) | `app/page.tsx` |
| Chat and login pages | `app/(app)/` |
| Chat screen and animated agents | `components/` |

- **Memory:** every chat is saved, and the agents see the last 5 questions and answers of the open chat.
- **Limits:** 20 questions per user per day and 200 for all users together. Days change at midnight UTC.
- **Deploying:** set the root folder to `web` and add the same variables in your host's settings. For real users, create a production instance in Clerk and use its keys.
