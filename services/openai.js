import OpenAI from "openai";
import dotenv from "dotenv";

import { LIMITS } from "./limits.js";

dotenv.config();

const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

export async function getOpenAIResponse(prompt) {
    const response = await client.responses.create({
        model: "gpt-4.1-mini",
        input: prompt,
        max_output_tokens: LIMITS.answerTokens,
    });

    if (!response.output_text) {
        throw new Error("Empty response from model");
    }

    return response.output_text;
}