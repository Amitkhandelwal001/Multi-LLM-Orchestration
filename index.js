import readline from "readline";
import dotenv from "dotenv";

import { getOpenAIResponse } from "./services/openai.js";
import { getOpenRouterResponse } from "./services/openrouter.js";
import { evaluateResponses } from "./services/open-ai-evaluator.js";
import { LIMITS, useOneQuestion } from "./services/limits.js";

dotenv.config();

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

console.clear();

console.log("=======================================");
console.log("     Multi-LLM Orchestration CLI");
console.log("=======================================\n");

// Returns { name, text }, or null if the model failed
async function askModel(name, getResponse, question) {
    try {
        const text = await getResponse(question);
        console.log(`========== ${name} ==========\n`);
        console.log(text);
        console.log("\n============================\n");
        return { name, text };
    } catch (error) {
        console.log(`❌ ${name} request failed: ${error.message}\n`);
        return null;
    }
}

rl.question("Enter your question:\n> ", async (question) => {

    if (!question.trim()) {
        console.log("\n❌ Please type a question.");
        rl.close();
        return;
    }

    if (question.length > LIMITS.questionChars) {
        console.log(`\n❌ Question is too long (max ${LIMITS.questionChars} characters).`);
        rl.close();
        return;
    }

    const questionsLeft = useOneQuestion();

    if (questionsLeft === null) {
        console.log(`\n❌ Daily limit of ${LIMITS.questionsPerDay} questions reached. Try again tomorrow, or change it in services/limits.js.`);
        rl.close();
        return;
    }

    console.log(`\n📊 Questions left today: ${questionsLeft}`);

    console.log("\n🤖 Asking OpenAI...");
    console.log("🤖 Asking OpenRouter...\n");

    // Run both models in parallel, printing each answer as soon as it arrives
    const results = await Promise.all([
        askModel("OpenAI", getOpenAIResponse, question),
        askModel("OpenRouter", getOpenRouterResponse, question),
    ]);

    const answers = results.filter((result) => result !== null);

    if (answers.length === 0) {
        console.log("❌ Both models failed, so there is nothing to evaluate.");
        process.exitCode = 1;
        rl.close();
        return;
    }

    if (answers.length === 1) {
        console.log(`⚠️  Only ${answers[0].name} answered, so the final answer uses that response alone.\n`);
    }

    console.log("🧠 Evaluating responses...\n");

    const finalAnswer = await evaluateResponses(question, answers);

    console.log("========== Final Synthesized Answer ==========\n");
    console.log(finalAnswer ?? "❌ Evaluation failed. See the individual answers above.");

    console.log("\n==============================================");

    rl.close();
});