const LESSONS = [
  ["Multi-LLM:", "how to ask two AI models the same question and combine their answers with a third."],
  ["Running things in parallel:", "how to call both models at the same time, so the user waits less."],
  ["Setting limits:", "how to cap daily questions and answer length, so my API credits do not run out."],
  ["Handling errors:", "how to keep the app working when one model is slow or fails."],
  ["Chat memory:", "how to save chats in Supabase and send earlier messages back to the AI."],
  ["Login:", "how to add sign-in with Clerk, so everyone sees only their own chats."],
  ["Keeping keys safe:", "how to keep API keys on the server, away from the browser and GitHub."],
  ["Live answers:", "how to show text as it is written, with a timer and animations."],
];

/** A small button that opens the list. The browser's own popover does the work, so no script is needed. */
export function Learned() {
  return (
    <>
      <button type="button" className="learned-open" popoverTarget="learned">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z" />
        </svg>
        What I learned
      </button>

      <section id="learned" className="learned" popover="auto" aria-labelledby="learned-title">
        <h2 id="learned-title">What I learned from this project</h2>
        <p>While building this, I learned:</p>
        <ul>
          {LESSONS.map(([title, detail]) => (
            <li key={title}>
              <strong>{title}</strong> {detail}
            </li>
          ))}
        </ul>
        <button type="button" className="learned-close" popoverTarget="learned" popoverTargetAction="hide">
          Close
        </button>
      </section>
    </>
  );
}
