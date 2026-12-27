import { openrouter } from "./clients.js";
import { LIMITS } from "./limits.js";

// Free models can hang when they are busy, so give up after this long
const TIMEOUT_MS = 45_000;

export async function getOpenRouterResponse(prompt) {
    const signal = AbortSignal.timeout(TIMEOUT_MS);

    try {
        const response = await openrouter.chat.completions.create(
            {
                model: "nvidia/nemotron-3.5-super-vl:free",
                messages: [
                    {
                        role: "system",
                        content: `Keep the answer under ${LIMITS.answerWords} words.`,
                    },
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
