import OpenAI from "openai";
import dotenv from "dotenv";

import { LIMITS } from "./limits.js";

dotenv.config();

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function evaluateResponses(question, answers) {
    try {
        const responses = answers
            .map(({ name, text }) => `-----------------------------\n${name} Response:\n${text.slice(0, LIMITS.evaluatorInputChars)}`)
            .join("\n\n");

        const task = answers.length > 1
            ? `1. Compare both responses.
2. Identify the strengths and weaknesses of each and see deeply .
3. Create ONE new response that combines the best parts of both.
4. Do NOT simply copy one response, give an organised response .
5. Return ONLY the final synthesized answer.`
            : `1. Identify the strengths and weaknesses of the response.
2. Create ONE improved, organised response.
3. Return ONLY the final answer.`;

        const prompt = `
You are an expert AI evaluator that can check model outputs and give a good opinion.

A user asked the following question:

"${question}"

Here is what the AI models responded.

${responses}

Your task:

${task}
`;

        const response = await client.chat.completions.create({
            model: "gpt-4.1",
            max_completion_tokens: LIMITS.finalAnswerTokens,
            messages: [
                {
                    role: "user",
                    content: prompt,
                },
            ],
        });

        const { message, finish_reason } = response.choices[0];

        return finish_reason === "length"
            ? `${message.content}\n\n⚠️  Answer cut off at the ${LIMITS.finalAnswerTokens}-token limit (services/limits.js).`
            : message.content;

    } catch (error) {
        console.error("Evaluator Error:", error.message);
        return null;
    }
}