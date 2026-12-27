"use client";

import { useEffect, useRef } from "react";
import { FacePair } from "./face";

/** The two agents, floating. Their eyes follow the mouse. */
export function Hero() {
  const faces = useRef<HTMLDivElement>(null);

  // Set as CSS variables, so React does not re-render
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
    <div className="hero" ref={faces}>
      <FacePair />
    </div>
  );
}
