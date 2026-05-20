import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Mic, Sparkles, FileCode2, Mail, Database } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/Logo";
import { toast } from "sonner";

export const Route = createFileRoute("/app/")({
  component: AppHome,
});

const SUGGESTIONS = [
  { icon: FileCode2, text: "Python script to rename all files in a folder by date" },
  { icon: Mail, text: "Automate sending an email with an Excel attachment in Python" },
  { icon: Database, text: "SQL query to find duplicate rows and keep the latest" },
  { icon: Sparkles, text: "Selenium script to scrape product titles and prices" },
];

function AppHome() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [creating, setCreating] = useState(false);

  const startChat = async (firstPrompt?: string) => {
    if (!user) return;
    setCreating(true);
    const { data, error } = await supabase
      .from("threads")
      .insert({ user_id: user.id, title: firstPrompt?.slice(0, 60) ?? "New chat" })
      .select("id")
      .single();
    setCreating(false);
    if (error || !data) {
      toast.error(error?.message ?? "Could not create chat");
      return;
    }
    nav({
      to: "/app/$threadId",
      params: { threadId: data.id },
      search: firstPrompt ? { q: firstPrompt } : {},
    });
  };

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto px-6 py-12">
      <div className="w-full max-w-3xl text-center">
        <Logo size={64} />
        <h1 className="mt-6 text-4xl font-bold tracking-tight">
          What do you want to <span className="text-gradient-brand">automate</span>?
        </h1>
        <p className="mt-3 text-muted-foreground">
          Describe a task by voice or text. I'll generate a safe, ready-to-run script.
        </p>

        <div className="mt-10 grid gap-3 text-left sm:grid-cols-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s.text}
              onClick={() => startChat(s.text)}
              disabled={creating}
              className="group flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm transition hover:border-primary/50 hover:shadow-glow disabled:opacity-50"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-brand text-primary-foreground">
                <s.icon className="h-4 w-4" />
              </span>
              <span className="pt-1.5">{s.text}</span>
            </button>
          ))}
        </div>

        <Button
          onClick={() => startChat()}
          disabled={creating}
          size="lg"
          className="mt-10 bg-gradient-brand shadow-glow"
        >
          <Mic className="mr-2 h-4 w-4" />
          {creating ? "Creating..." : "Start a new chat"}
        </Button>
      </div>
    </div>
  );
}
