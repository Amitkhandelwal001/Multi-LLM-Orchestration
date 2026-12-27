import { Hero } from "./hero";

const STARTERS = [
  "Explain how the internet works, simply",
  "Plan a 7-day beginner workout",
  "SQL or NoSQL for a small shop?",
];

export function Welcome({ onPick }: { onPick: (question: string) => void }) {
  return (
    <div className="welcome">
      <Hero />
      <h1>Ask two agents at once</h1>
      <p>Both answer your question, then their best points become one answer.</p>
      <ul className="starters">
        {STARTERS.map((starter) => (
          <li key={starter}>
            <button type="button" onClick={() => onPick(starter)}>
              {starter}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
