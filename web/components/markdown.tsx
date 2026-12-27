import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

const plugins = [remarkGfm];

export default function MarkdownText({ text }: { text: string }) {
  return <Markdown remarkPlugins={plugins}>{text}</Markdown>;
}
