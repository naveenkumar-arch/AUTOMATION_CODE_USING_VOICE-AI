
CREATE TABLE public.threads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New chat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  thread_id UUID NOT NULL REFERENCES public.threads(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user','assistant','system')),
  parts JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_threads_user ON public.threads(user_id, updated_at DESC);
CREATE INDEX idx_messages_thread ON public.messages(thread_id, created_at);

ALTER TABLE public.threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users select own threads" ON public.threads FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own threads" ON public.threads FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users update own threads" ON public.threads FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "users delete own threads" ON public.threads FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "users select own messages" ON public.messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "users insert own messages" ON public.messages FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "users delete own messages" ON public.messages FOR DELETE USING (auth.uid() = user_id);
