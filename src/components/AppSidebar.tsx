import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { Plus, MessageSquare, Trash2, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Logo } from "./Logo";
import { Button } from "./ui/button";
import { toast } from "sonner";

type Thread = { id: string; title: string; updated_at: string };

export function AppSidebar() {
  const { user, signOut } = useAuth();
  const nav = useNavigate();
  const params = useParams({ strict: false }) as { threadId?: string };
  const [threads, setThreads] = useState<Thread[]>([]);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("threads")
      .select("id,title,updated_at")
      .order("updated_at", { ascending: false });
    setThreads((data ?? []) as Thread[]);
  };

  useEffect(() => {
    load();
    if (!user) return;
    const ch = supabase
      .channel("threads-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "threads", filter: `user_id=eq.${user.id}` },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const newChat = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("threads")
      .insert({ user_id: user.id, title: "New chat" })
      .select("id")
      .single();
    if (error || !data) {
      toast.error(error?.message ?? "Could not create chat");
      return;
    }
    nav({ to: "/app/$threadId", params: { threadId: data.id } });
  };

  const removeThread = async (id: string) => {
    const { error } = await supabase.from("threads").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (params.threadId === id) nav({ to: "/app" });
  };

  const handleSignOut = async () => {
    await signOut();
    nav({ to: "/" });
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <div className="flex items-center gap-2 px-2 py-1">
          <Logo size={28} />
          <span className="text-sm font-semibold text-sidebar-foreground group-data-[collapsible=icon]:hidden">
            CodeVoice AI
          </span>
        </div>
        <Button
          onClick={newChat}
          className="mt-2 w-full justify-start bg-gradient-brand shadow-glow group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          size="sm"
        >
          <Plus className="h-4 w-4" />
          <span className="group-data-[collapsible=icon]:hidden">New chat</span>
        </Button>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Recent chats</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {threads.length === 0 && (
                <p className="px-2 py-3 text-xs text-sidebar-foreground/60 group-data-[collapsible=icon]:hidden">
                  No chats yet. Start one!
                </p>
              )}
              {threads.map((t) => {
                const active = params.threadId === t.id;
                return (
                  <SidebarMenuItem key={t.id}>
                    <div className="group/item flex items-center">
                      <SidebarMenuButton asChild isActive={active} className="flex-1">
                        <Link
                          to="/app/$threadId"
                          params={{ threadId: t.id }}
                          className="flex items-center gap-2"
                        >
                          <MessageSquare className="h-4 w-4 shrink-0" />
                          <span className="truncate">{t.title}</span>
                        </Link>
                      </SidebarMenuButton>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeThread(t.id);
                        }}
                        className="mr-1 hidden rounded p-1 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-destructive group-data-[collapsible=icon]:!hidden group-hover/item:inline-flex"
                        aria-label="Delete chat"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <div className="flex items-center justify-between gap-2 px-2 py-1">
          <span className="truncate text-xs text-sidebar-foreground/70 group-data-[collapsible=icon]:hidden">
            {user?.email}
          </span>
          <Button
            onClick={handleSignOut}
            variant="ghost"
            size="icon-sm"
            className="text-sidebar-foreground hover:bg-sidebar-accent"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
