import "@tanstack/react-start";
import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway";
import { isUnsafePrompt } from "@/lib/safety";

const SYSTEM_PROMPT = `You are CodeVoice AI, an expert coding and automation assistant.

Your strengths:
- Generate clean, well-commented automation scripts (Python, JavaScript, Bash, SQL, etc.)
- Help with file management, web scraping, Selenium browser automation, email automation, Excel automation, API integrations, and task scheduling
- Explain code clearly, fix bugs, and suggest improvements
- Support beginners with simple explanations and pros with concise expert answers

Rules:
- Always format code in fenced markdown blocks with the correct language tag
- Be concise but complete; include short usage instructions when useful
- Only produce safe, ethical code. Refuse malware, hacking tools, credential theft, DDoS, or anything illegal
- If a request is ambiguous, ask one short clarifying question before generating code`;

type ChatBody = { messages?: UIMessage[]; threadId?: string };

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }: { request: Request }) => {
        const { messages, threadId } = (await request.json()) as ChatBody;
        if (!Array.isArray(messages) || !threadId) {
          return new Response("Invalid request", { status: 400 });
        }

        // Auth check
        const authHeader = request.headers.get("authorization");
        const token = authHeader?.replace("Bearer ", "");
        if (!token) return new Response("Unauthorized", { status: 401 });

        const supabaseUrl = process.env.SUPABASE_URL!;
        const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY!;
        const supabase = createClient(supabaseUrl, supabaseKey, {
          global: { headers: { Authorization: `Bearer ${token}` } },
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data: claims, error: claimsErr } = await supabase.auth.getClaims(token);
        if (claimsErr || !claims?.claims?.sub) {
          return new Response("Unauthorized", { status: 401 });
        }
        const userId = claims.claims.sub;

        // Verify thread ownership
        const { data: thread } = await supabase
          .from("threads")
          .select("id,title")
          .eq("id", threadId)
          .single();
        if (!thread) return new Response("Thread not found", { status: 404 });

        // Safety check on the latest user message
        const lastUser = [...messages].reverse().find((m) => m.role === "user");
        const lastText =
          lastUser?.parts
            ?.map((p) => (p.type === "text" ? p.text : ""))
            .join(" ")
            .trim() ?? "";
        const safety = isUnsafePrompt(lastText);
        if (safety.unsafe) {
          // Stream a refusal as a synthetic assistant message
          const refusal = safety.reason!;
          const stream = new ReadableStream({
            start(controller) {
              const enc = new TextEncoder();
              const id = crypto.randomUUID();
              const send = (obj: unknown) =>
                controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
              send({ type: "start", messageId: id });
              send({ type: "text-start", id: "t1" });
              send({ type: "text-delta", id: "t1", delta: refusal });
              send({ type: "text-end", id: "t1" });
              send({ type: "finish" });
              controller.enqueue(enc.encode("data: [DONE]\n\n"));
              controller.close();
            },
          });
          // Persist refusal
          await supabase.from("messages").insert([
            {
              thread_id: threadId,
              user_id: userId,
              role: lastUser?.role ?? "user",
              parts: lastUser?.parts ?? [],
            },
            {
              thread_id: threadId,
              user_id: userId,
              role: "assistant",
              parts: [{ type: "text", text: refusal }],
            },
          ]);
          return new Response(stream, {
            headers: {
              "Content-Type": "text/event-stream",
              "x-vercel-ai-ui-message-stream": "v1",
            },
          });
        }

        const apiKey = process.env.LOVABLE_API_KEY;
        if (!apiKey) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const gateway = createLovableAiGatewayProvider(apiKey);
        const model = gateway("google/gemini-3-flash-preview");

        const result = streamText({
          model,
          system: SYSTEM_PROMPT,
          messages: await convertToModelMessages(messages),
        });

        return result.toUIMessageStreamResponse({
          originalMessages: messages,
          onFinish: async ({ messages: finalMessages }) => {
            // Persist new user message + assistant reply
            const newOnes = finalMessages.slice(messages.length - 1);
            if (lastUser) {
              await supabase.from("messages").insert({
                thread_id: threadId,
                user_id: userId,
                role: "user",
                parts: lastUser.parts,
              });
            }
            for (const m of newOnes) {
              if (m.role === "assistant") {
                await supabase.from("messages").insert({
                  thread_id: threadId,
                  user_id: userId,
                  role: "assistant",
                  parts: m.parts,
                });
              }
            }
            // Update thread title from first user msg if still default
            if (thread.title === "New chat" && lastText) {
              const newTitle = lastText.slice(0, 60);
              await supabase
                .from("threads")
                .update({ title: newTitle, updated_at: new Date().toISOString() })
                .eq("id", threadId);
            } else {
              await supabase
                .from("threads")
                .update({ updated_at: new Date().toISOString() })
                .eq("id", threadId);
            }
          },
        });
      },
    },
  },
});
