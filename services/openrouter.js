import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const client = new OpenAI({
    apiKey: process.env.OPENROUTER_API_KEY,
    baseURL: "https://openrouter.ai/api/v1",
});

// Free models can hang when they are busy, so give up after this long
const TIMEOUT_MS = 45_000;

export async function getOpenRouterResponse(prompt) {
    const signal = AbortSignal.timeout(TIMEOUT_MS);

    try {
        const response = await client.chat.completions.create(
            {
                model: "nvidia/nemotron-3.5-super-vl:free",
                messages: [
                    {
                        role: "user",
                        content: prompt,
                    },
                ],
            },
            { signal }
        );

        const answer = response.choices?.[0]?.message?.content;

        if (!answer) {
            throw new Error(response.error?.message ?? "Empty response from model");
        }

        return answer;

    } catch (error) {
        if (signal.aborted) {
            throw new Error(`No response within ${TIMEOUT_MS / 1000} seconds`);
        }
        throw error;
    }
}
