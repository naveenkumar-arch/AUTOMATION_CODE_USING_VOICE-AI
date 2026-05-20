import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { ChatWindow } from "@/components/chat/ChatWindow";

export const Route = createFileRoute("/app/$threadId")({
  validateSearch: z.object({ q: z.string().optional() }),
  component: ThreadPage,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  const { q } = Route.useSearch();
  return <ChatWindow key={threadId} threadId={threadId} initialPrompt={q} />;
}
