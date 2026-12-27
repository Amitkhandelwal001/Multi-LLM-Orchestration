import fs from "fs";

// Change these numbers to spend more or less on OpenAI
export const LIMITS = {
    questionsPerDay: 10,
    questionChars: 2000,
    answerTokens: 500, // gpt-4.1-mini, first answer
    finalAnswerTokens: 800, // gpt-4.1, final answer (the expensive one)
    answerWords: 200, // asked of every model, so answers end before the token limit
    evaluatorInputChars: 4000, // per model answer sent to gpt-4.1
};

const USAGE_FILE = new URL("../.usage.json", import.meta.url);

function questionsUsedToday(today) {
    if (!fs.existsSync(USAGE_FILE)) return 0;
    const usage = JSON.parse(fs.readFileSync(USAGE_FILE, "utf8"));
    return usage.date === today ? usage.count : 0;
}

// Counts one question. Returns how many are left today, or null if none were left.
export function useOneQuestion() {
    const today = new Date().toLocaleDateString("en-CA"); // local YYYY-MM-DD
    const used = questionsUsedToday(today);

    if (used >= LIMITS.questionsPerDay) return null;

    fs.writeFileSync(USAGE_FILE, JSON.stringify({ date: today, count: used + 1 }));
    return LIMITS.questionsPerDay - used - 1;
}
