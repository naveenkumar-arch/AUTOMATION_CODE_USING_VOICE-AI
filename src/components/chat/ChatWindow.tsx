import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { Mic, Square } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { useVoiceRecognition } from "@/hooks/use-voice";
import { toast } from "sonner";

type Props = { threadId: string; initialPrompt?: string };

type DBMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  parts: any;
  created_at: string;
};

export function ChatWindow({ threadId, initialPrompt }: Props) {
  const [initial, setInitial] = useState<UIMessage[] | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const sentInitialRef = useRef(false);

  // Load session token + history
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: s } = await supabase.auth.getSession();
      if (cancelled) return;
      setToken(s.session?.access_token ?? null);

      const { data: rows, error } = await supabase
        .from("messages")
        .select("id, role, parts, created_at")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });
      if (cancelled) return;
      if (error) {
        toast.error(error.message);
        setInitial([]);
        return;
      }
      const ui: UIMessage[] = (rows as DBMessage[]).map((r) => ({
        id: r.id,
        role: r.role,
        parts: Array.isArray(r.parts) ? r.parts : [],
      })) as UIMessage[];
      setInitial(ui);
    })();
    return () => {
      cancelled = true;
    };
  }, [threadId]);

  if (!initial || !token) {
    return (
      <div className="flex h-full items-center justify-center">
        <Logo size={48} />
      </div>
    );
  }
  return <ChatInner threadId={threadId} initial={initial} token={token} initialPrompt={initialPrompt} input={input} setInput={setInput} sentInitialRef={sentInitialRef} />;
}

function ChatInner({
  threadId,
  initial,
  token,
  initialPrompt,
  input,
  setInput,
  sentInitialRef,
}: {
  threadId: string;
  initial: UIMessage[];
  token: string;
  initialPrompt?: string;
  input: string;
  setInput: Dispatch<SetStateAction<string>>;
  sentInitialRef: React.MutableRefObject<boolean>;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { messages, sendMessage, status, error } = useChat({
    id: threadId,
    messages: initial,
    transport: new DefaultChatTransport({
      api: "/api/chat",
      headers: { Authorization: `Bearer ${token}` },
      body: { threadId },
    }),
    onError: (e) => toast.error(e.message ?? "Chat error"),
  });

  const isLoading = status === "submitted" || status === "streaming";

  const handleSend = (text: string) => {
    if (!text.trim() || isLoading) return;
    sendMessage({ text: text.trim() });
    setInput("");
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  // Voice
  const voice = useVoiceRecognition({
    onFinal: (t) => {
      setInput((prev) => (prev ? prev + " " + t : t));
      textareaRef.current?.focus();
    },
    onError: (msg) => toast.error(msg),
  });

  // Auto-send initial prompt from /app/index
  useEffect(() => {
    if (initialPrompt && !sentInitialRef.current && messages.length === 0) {
      sentInitialRef.current = true;
      sendMessage({ text: initialPrompt });
    }
  }, [initialPrompt, messages.length, sendMessage, sentInitialRef]);

  // Focus textarea
  useEffect(() => {
    textareaRef.current?.focus();
  }, [threadId, isLoading]);

  return (
    <div className="flex h-full flex-col">
      <Conversation className="flex-1">
        <ConversationContent className="mx-auto w-full max-w-3xl px-4 py-6">
          {messages.length === 0 && (
            <ConversationEmptyState
              icon={<Logo size={56} />}
              title="Ask me anything about coding & automation"
              description="Type or click the mic to speak your task."
            />
          )}
          {messages.map((m) => {
            const text = m.parts
              .map((p) => (p.type === "text" ? p.text : ""))
              .join("");
            return (
              <Message key={m.id} from={m.role}>
                {m.role === "assistant" ? (
                  <MessageResponse>{text}</MessageResponse>
                ) : (
                  <MessageContent>
                    <p className="whitespace-pre-wrap text-sm">{text}</p>
                  </MessageContent>
                )}
              </Message>
            );
          })}
          {status === "submitted" && (
            <Message from="assistant">
              <Shimmer>Thinking...</Shimmer>
            </Message>
          )}
          {error && (
            <p className="text-center text-sm text-destructive">{error.message}</p>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border bg-card/50 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl px-4 py-4">
          <PromptInput
            onSubmit={(msg) => {
              const text = (msg as any)?.text ?? input;
              handleSend(text);
            }}
          >
            <PromptInputTextarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe what to automate, or ask a coding question..."
              disabled={isLoading}
            />
            <PromptInputFooter className="justify-between">
              <div className="flex items-center gap-2">
                {voice.supported ? (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant={voice.listening ? "default" : "ghost"}
                    onClick={() => (voice.listening ? voice.stop() : voice.start())}
                    className={voice.listening ? "bg-gradient-brand animate-pulse-ring" : ""}
                    aria-label={voice.listening ? "Stop listening" : "Start voice input"}
                  >
                    {voice.listening ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-4 w-4" />}
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Voice not supported in this browser
                  </span>
                )}
                {voice.listening && (
                  <span className="text-xs text-muted-foreground italic max-w-[260px] truncate">
                    {voice.interim || "Listening..."}
                  </span>
                )}
              </div>
              <PromptInputSubmit
                status={status}
                disabled={isLoading || !input.trim()}
              />
            </PromptInputFooter>
          </PromptInput>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            CodeVoice AI generates safe, ethical automation code only.
          </p>
        </div>
      </div>
    </div>
  );
}
