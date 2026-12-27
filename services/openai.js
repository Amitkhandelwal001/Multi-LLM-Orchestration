import { openai } from "./clients.js";
import { LIMITS } from "./limits.js";

export async function getOpenAIResponse(prompt) {
    const response = await openai.responses.create({
        model: "gpt-4.1-mini",
        instructions: `Keep the answer under ${LIMITS.answerWords} words.`,
        input: prompt,
        max_output_tokens: LIMITS.answerTokens,
    });

    if (!response.output_text) {
        throw new Error("Empty response from model");
    }

    return response.output_text;
}