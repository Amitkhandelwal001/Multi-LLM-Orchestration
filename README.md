# Multi-LLM Orchestration

A command-line app that asks two Large Language Models (LLMs) the same question, then uses a third model to combine their answers into one better answer.

## Features

- **Two models in parallel**: each answer is printed as soon as it arrives.
- **One combined answer**: an evaluator model compares both answers and merges the best parts.
- **Keeps working when a model fails**: the real error is shown, and the final answer uses the model that did respond.
- **No endless waiting**: OpenRouter gets 45 seconds to respond.
- **Spending limits**: daily question and answer length limits protect your OpenAI credits.

## Architecture

```mermaid
flowchart TD
    A[Your question] --> B{Within the limits?}
    B -- No --> X[Show a message and exit]
    B -- Yes --> C[OpenAI<br/>gpt-4.1-mini]
    B -- Yes --> D[OpenRouter<br/>Nemotron 3.5 Super VL, free]
    C --> E[OpenAI evaluator<br/>gpt-4.1]
    D --> E
    E --> F[Final synthesized answer]
```

## Web App

There is also a chat website with login, saved chats and a choice of one or both agents. See [`web/README.md`](./web/README.md).

## Models Used

| Role | Provider | Model | Cost |
|---|---|---|---|
| First answer | OpenAI | `gpt-4.1-mini` | Paid |
| Second answer | OpenRouter | `nvidia/nemotron-3.5-super-vl:free` | Free |
| Evaluator | OpenAI | `gpt-4.1` | Paid |

## How to Run

You need [Node.js](https://nodejs.org) 20 or newer, an [OpenAI API key](https://platform.openai.com/api-keys) with credits, and an [OpenRouter API key](https://openrouter.ai/keys).

### 1. Clone the repository

```bash
git clone https://github.com/Amitkhandelwal001/Multi-LLM-Orchestration.git
cd Multi-LLM-Orchestration
```

### 2. Install dependencies

```bash
npm install
```

### 3. Add your API keys

Create a file named `.env` in the project folder:

```env
OPENAI_API_KEY=your_openai_api_key_here
OPENROUTER_API_KEY=your_openrouter_api_key_here
```

`.env` is in `.gitignore`, so Git will not commit it. Never share your keys.

### 4. Start the app

```bash
npm start
```

Type your question and press **Enter**. The app answers one question and then exits, so run it again for the next one. The final answer usually takes about 30 seconds, and longer when the free model is busy.

While developing, use `npm run dev` to restart the app when the code changes.

## How It Works

1. **Check the limits**: empty questions, questions that are too long, and questions over the daily limit are rejected before any API is called.
2. **Ask both models**: `index.js` sends the question to OpenAI and OpenRouter at the same time.
3. **Handle failures**: if one model fails, the app shows why and continues with the other answer. If both fail, it stops.
4. **Combine the answers**: `gpt-4.1` weighs the strengths and weaknesses of the answers and writes one organized final answer. If only one model responded, it improves that answer instead.

## Spending Limits

Change these numbers in [`services/limits.js`](./services/limits.js):

| Setting | Default | What it limits |
|---|---|---|
| `questionsPerDay` | 20 | Questions per day |
| `questionChars` | 2,000 | Characters in a question |
| `answerTokens` | 800 | Tokens in the first OpenAI answer |
| `finalAnswerTokens` | 1,500 | Tokens in the final answer |
| `evaluatorInputChars` | 8,000 | Characters of each answer sent to the evaluator |

The daily count is kept in `.usage.json` on your computer. It covers only this app, so also set a budget in your [OpenAI account](https://platform.openai.com/settings/organization/limits) if you use the same key elsewhere.

## Project Structure

```text
├── index.js                    # Command-line interface and main flow
├── web/                        # Chat website (Next.js)
├── services/
│   ├── openai.js               # First answer (OpenAI)
│   ├── openrouter.js           # Second answer (OpenRouter)
│   ├── open-ai-evaluator.js    # Final combined answer
│   └── limits.js               # Spending limits
└── screenshots/
```

## Troubleshooting

| Message | What to do |
|---|---|
| `No response within 45 seconds` | The free model is busy. Try again later, or change the model in `services/openrouter.js`. |
| `401` | The API key is wrong. Check `.env`. |
| `Missing credentials` or an `apiKey` error at startup | A key is missing. Add both keys to `.env`. |
| `402` from OpenRouter | The account does not have enough credits. Use a model ending in `:free`, and make sure the balance is not negative. |
| `429` | You reached a rate limit, or OpenAI credits have run out. Wait and retry, or check your account. |
| `Daily limit of 20 questions reached` | Try again tomorrow, or raise `questionsPerDay`. |

## Screenshots

These were taken with an earlier version, so the OpenRouter model and some messages differ.

### Initial responses

![Answers from OpenAI and OpenRouter](./screenshots/cli_output_1.png)

### Final synthesized answer

![Final answer from the evaluator](./screenshots/cli_output_2.png)
