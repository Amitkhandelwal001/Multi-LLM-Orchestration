# Multi-LLM Orchestration

Ask two AI models the same question and get one better answer. OpenAI and Nemotron answer side by side, then a third model combines their best points.

**[Try the live website](https://multi-llm-green.vercel.app)** (free, sign-in needed, 5 questions a day)

Use it as a **chat website** or as a **command-line app**.

![Start page with the two agents](./screenshots/web_start.jpg)

## Features

- **Two agents at once**: both answer in parallel, and the text appears as it is written.
- **One combined answer**: an evaluator model weighs both answers and merges them.
- **Your choice of agent**: ask both, only OpenAI, or only Nemotron (website).
- **Live thinking timer**: see how long each agent takes (website).
- **Login and saved chats**: agents remember the last 3 questions of the open chat (website).
- **Keeps working when a model fails**: you see what went wrong and still get the other answer.
- **Spending limits**: daily question and answer length limits protect your OpenAI credits.

| Agents thinking | Combined answer |
|---|---|
| ![Agents thinking with live timers](./screenshots/web_thinking.jpg) | ![Two answers and one combined answer](./screenshots/web_answer.jpg) |

## How It Works

```mermaid
flowchart TD
    U([You]) --> P["Start page and chat screen<br/>Next.js + React"]
    P -->|"1. Sign in"| K["Clerk<br/>login"]
    P -->|"2. Send question"| A["Chat API<br/>Next.js server"]
    A <-->|"3. Check limit, load last 3 questions"| S[("Supabase<br/>chats and daily limits")]
    A -->|"4. Ask both at once"| O["OpenAI<br/>gpt-4.1-mini"]
    A -->|"4. Ask both at once"| N["OpenRouter<br/>Nemotron 3.5, free"]
    O -->|"answer"| E["Evaluator<br/>OpenAI gpt-4.1"]
    N -->|"answer"| E
    E -->|"5. Combined answer"| R["Shown live on screen<br/>and saved in Supabase"]
```

1. **Sign in:** Clerk confirms who you are. The server checks this again on every request.
2. **Send:** the chat screen sends your question to the server. API keys stay on the server.
3. **Check:** Supabase stores the daily count and your earlier chats, so the agents can follow the conversation.
4. **Ask:** both agents work at the same time, and their text appears on screen as it is written.
5. **Combine:** the evaluator merges both answers. Then the question, all answers and their times are saved.

The command-line app follows the same path without login or saved chats, and keeps its daily count in a local file.

| Role | Provider | Model | Cost |
|---|---|---|---|
| First answer | OpenAI | `gpt-4.1-mini` | Paid |
| Second answer | OpenRouter | `nvidia/nemotron-3.5-super-vl:free` | Free, with daily limits |
| Evaluator | OpenAI | `gpt-4.1` | Paid |

On the website, the evaluator runs only when both agents answered. If you pick one agent, there is nothing to combine.

## Setup

You need [Node.js](https://nodejs.org) 20.9 or newer, an [OpenAI API key](https://platform.openai.com/api-keys) with credits, and an [OpenRouter API key](https://openrouter.ai/keys).

```bash
git clone https://github.com/Amitkhandelwal001/Multi-LLM-Orchestration.git
cd Multi-LLM-Orchestration
cp .env.example .env
```

Open `.env` and add your keys. Both apps read this one file:

| Variable | Needed for |
|---|---|
| `OPENAI_API_KEY` | Both apps |
| `OPENROUTER_API_KEY` | Both apps |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Website login |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Website chat history |

Git ignores `.env`. Never put real keys in `.env.example` or share them.

### Run the website

```bash
cd web
npm install
npm run dev
```

Open <http://localhost:3000>. Without the Clerk and Supabase keys it still runs on your computer as a preview, with no login and no saved chats. To set those up, see [`web/README.md`](./web/README.md).

### Run the command-line app

From the project folder:

```bash
npm install
npm start
```

Type a question and press **Enter**. The app answers one question and exits. While developing, `npm run dev` restarts it when the code changes.

## Limits

| Limit | Website | Command line |
|---|---|---|
| Questions per day | 5 per user, 15 for everyone | 10 |
| Question length | 2,000 characters | 2,000 characters |
| First OpenAI answer | 500 tokens | 500 tokens |
| Combined answer | 800 tokens | 800 tokens |
| Length asked of every model | 200 words | 200 words |
| Wait for a silent agent | 45 seconds | 45 seconds (60 for OpenAI) |

Change them in [`web/lib/limits.ts`](./web/lib/limits.ts) and [`services/limits.js`](./services/limits.js). The website's question length is in [`web/lib/agents.ts`](./web/lib/agents.ts).

The two apps count questions separately, and neither sees other uses of the same key. Also set a budget in your [OpenAI account](https://platform.openai.com/settings/organization/limits).

## Project Structure

```text
├── index.js              # Command-line app
├── services/             # Its models, API clients and limits
├── web/                  # Website (Next.js, Clerk, Supabase)
│   ├── app/              # Pages and API routes
│   ├── components/       # Chat screen and animated agents
│   ├── lib/              # Models, limits, login and storage
│   └── supabase/         # Database schema
├── screenshots/
└── .env.example          # Template for your keys
```

## Troubleshooting

| Problem | What to do |
|---|---|
| An agent took too long, or `No response within 45 seconds` | The free model is busy. Try again later. |
| `401` | An API key is wrong. Check `.env`. |
| `Missing credentials` at startup | A key is missing from `.env`. |
| `402` from OpenRouter | Your credit balance is too low or negative. |
| `429`, or "The agent is busy" | A rate limit was reached, or OpenAI credits ran out. Check your account. |
| Website chats disappear after a restart | `SUPABASE_URL` or `SUPABASE_SECRET_KEY` is missing. |
| Changes to `.env` have no effect | Restart the app. |
