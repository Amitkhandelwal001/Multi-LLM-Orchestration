import Link from "next/link";
import { FacePair } from "@/components/face";
import { Hero } from "@/components/hero";
import { Learned } from "@/components/learned";

export default function Page() {
  return (
    <main className="landing">
      <Learned />

      <div className="stage">
        <p className="bubble openai">Hi! Ask us anything.</p>
        <p className="bubble nemotron">We&rsquo;ll both think about it.</p>
        <Hero />
      </div>

      <h1>Two AIs, one better answer</h1>
      <p className="intro">
        Every AI model has its own strengths and blind spots. Multi-LLM means asking more than one: OpenAI and Nemotron
        answer your question side by side, then a third model combines their best points.
      </p>

      {/* Signed-out visitors go through sign-in first */}
      <Link className="start" href="/chat" prefetch={false}>
        Start chatting
      </Link>

      <ol className="steps">
        <li>You ask once</li>
        <li>
          <FacePair />
          Both agents answer
        </li>
        <li>
          You get one combined answer
        </li>
      </ol>
    </main>
  );
}
