import { useEffect, useRef } from "react";
import { FacePair } from "./face";

const STARTERS = [
  "Explain how the internet works, simply",
  "Plan a 7-day beginner workout",
  "SQL or NoSQL for a small shop?",
];

export function Welcome({ onPick }: { onPick: (question: string) => void }) {
  const faces = useRef<HTMLDivElement>(null);

  // The eyes follow the mouse. Set as CSS variables, so React does not re-render.
  useEffect(() => {
    let frame = 0;
    const look = ({ clientX, clientY, pointerType }: PointerEvent) => {
      if (pointerType !== "mouse" || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const element = faces.current;
        if (!element) return;
        const { left, top, width, height } = element.getBoundingClientRect();
        const x = clientX - left - width / 2;
        const y = clientY - top - height / 2;
        const distance = Math.max(Math.hypot(x, y), 160);
        element.style.setProperty("--look-x", (x / distance).toFixed(3));
        element.style.setProperty("--look-y", (y / distance).toFixed(3));
      });
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => {
      window.removeEventListener("pointermove", look);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="welcome">
      <div className="hero" ref={faces}>
        <FacePair />
      </div>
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
