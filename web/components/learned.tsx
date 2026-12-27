const LESSONS = [
  ["Two AIs are better than one.", "Each model misses something. Combining their answers gives a fuller one."],
  ["Asking together saves time.", "Both models work at the same moment, so nobody waits in line."],
  ["AI can be slow or fail.", "A time limit and a clear error message keep the app working."],
  ["AI does not remember by itself.", "The app has to send the earlier messages again with each question."],
  ["Every answer costs money.", "Daily limits and shorter answers stop the credits from running out."],
  ["Keys must stay secret.", "API keys live on the server, never in the browser or on GitHub."],
  ["A real app needs more than AI.", "I used Clerk for login and Supabase to save the chats."],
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
