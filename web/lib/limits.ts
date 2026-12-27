import "server-only";

// Change these numbers to spend more or less on OpenAI.
export const LIMITS = {
  questionsPerUserPerDay: 5,
  questionsPerDay: 15, // all users together
  answerTokens: 500,
  finalAnswerTokens: 800,
  answerWords: 200, // asked of every model, so answers end before the token limit
  evaluatorInputChars: 4000, // per agent answer
  memoryTurns: 3, // earlier questions the agents can see
  memoryCharsPerAnswer: 1000,
  silenceMs: 45_000, // give up on an agent that sends nothing for this long
};
