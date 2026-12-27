import "server-only";

// Change these numbers to spend more or less on OpenAI.
export const LIMITS = {
  questionsPerUserPerDay: 20,
  questionsPerDay: 200, // all users together
  answerTokens: 800,
  finalAnswerTokens: 1500,
  evaluatorInputChars: 8000, // per agent answer
  memoryTurns: 5, // earlier questions the agents can see
  memoryCharsPerAnswer: 2000,
  silenceMs: 45_000, // give up on an agent that sends nothing for this long
};
