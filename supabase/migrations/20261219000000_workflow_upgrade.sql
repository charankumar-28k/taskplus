-- ============================================================
-- TaskFlow — Complete Self-Contained Supabase Schema & Upgrade
-- Works on BOTH a brand-new Supabase project AND an existing one.
-- Safe & non-destructive (preserves existing data).
-- Run in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── 0. Shared trigger helper ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ── 1. public.profiles ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id           uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  username     text,
  avatar_url   text,
  headline     text,
  bio          text,
  location     text,
  website      text,
  github       text,
  linkedin     text,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS display_name text,
  ADD COLUMN IF NOT EXISTS username text,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS headline text,
  ADD COLUMN IF NOT EXISTS bio text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS github text,
  ADD COLUMN IF NOT EXISTS linkedin text,
  ADD COLUMN IF NOT EXISTS last_seen_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL AND length(trim(username)) > 0;

DROP TRIGGER IF EXISTS set_updated_at_profiles ON public.profiles;
CREATE TRIGGER set_updated_at_profiles
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "profiles: own row" ON public.profiles;
DROP POLICY IF EXISTS "profiles: authenticated read" ON public.profiles;
DROP POLICY IF EXISTS "profiles: own insert" ON public.profiles;
DROP POLICY IF EXISTS "profiles: own update" ON public.profiles;
DROP POLICY IF EXISTS "profiles: own delete" ON public.profiles;

CREATE POLICY "profiles: authenticated read" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles: own insert" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "profiles: own update" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "profiles: own delete" ON public.profiles
  FOR DELETE TO authenticated USING (id = auth.uid());

-- ── 2. public.tasks ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tasks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text,
  category    text NOT NULL DEFAULT 'Work',
  priority    text NOT NULL DEFAULT 'Medium',
  status      text NOT NULL DEFAULT 'Pending',
  due_date    date,
  is_daily    boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS is_daily boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_tasks_user_id  ON public.tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON public.tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_status   ON public.tasks(status);

DROP TRIGGER IF EXISTS set_updated_at_tasks ON public.tasks;
CREATE TRIGGER set_updated_at_tasks
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "tasks: own rows" ON public.tasks;
CREATE POLICY "tasks: own rows" ON public.tasks
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 3. public.settings & public.user_settings ────────────────
CREATE TABLE IF NOT EXISTS public.settings (
  user_id        uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme          text NOT NULL DEFAULT 'light',
  display_name   text,
  email_notif    boolean NOT NULL DEFAULT true,
  daily_reminder boolean NOT NULL DEFAULT true,
  updated_at     timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS set_updated_at_settings ON public.settings;
CREATE TRIGGER set_updated_at_settings
  BEFORE UPDATE ON public.settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "settings: own row" ON public.settings;
CREATE POLICY "settings: own row" ON public.settings
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id               uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme                 text NOT NULL DEFAULT 'light',
  email_notif           boolean NOT NULL DEFAULT true,
  daily_reminder        boolean NOT NULL DEFAULT true,
  quiz_reminders        boolean NOT NULL DEFAULT true,
  streak_reminders      boolean NOT NULL DEFAULT true,
  friend_notif          boolean NOT NULL DEFAULT true,
  achievement_notif     boolean NOT NULL DEFAULT true,
  is_portfolio_public   boolean NOT NULL DEFAULT true,
  allow_friend_requests boolean NOT NULL DEFAULT true,
  show_achievements     boolean NOT NULL DEFAULT true,
  show_quiz_stats       boolean NOT NULL DEFAULT true,
  show_activity_feed    boolean NOT NULL DEFAULT true,
  updated_at            timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS set_updated_at_user_settings ON public.user_settings;
CREATE TRIGGER set_updated_at_user_settings
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_settings: own row" ON public.user_settings;
CREATE POLICY "user_settings: own row" ON public.user_settings
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 4. public.streaks ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.streaks (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  days       text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS set_updated_at_streaks ON public.streaks;
CREATE TRIGGER set_updated_at_streaks
  BEFORE UPDATE ON public.streaks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "streaks: own row" ON public.streaks;
CREATE POLICY "streaks: own row" ON public.streaks
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 5. public.portfolio (legacy summary + compatibility) ─────
CREATE TABLE IF NOT EXISTS public.portfolio (
  user_id      uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name         text,
  title        text,
  bio          text,
  location     text,
  website      text,
  github       text,
  linkedin     text,
  skills       jsonb NOT NULL DEFAULT '[]',
  experience   jsonb NOT NULL DEFAULT '[]',
  projects     jsonb NOT NULL DEFAULT '[]',
  achievements jsonb NOT NULL DEFAULT '[]',
  updated_at   timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS set_updated_at_portfolio ON public.portfolio;
CREATE TRIGGER set_updated_at_portfolio
  BEFORE UPDATE ON public.portfolio
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.portfolio ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "portfolio: own row" ON public.portfolio;
CREATE POLICY "portfolio: own row" ON public.portfolio
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 6. public.skills ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.skills (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name       text NOT NULL,
  category   text NOT NULL DEFAULT 'Programming Languages',
  level      integer NOT NULL DEFAULT 75 CHECK (level >= 0 AND level <= 100),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.skills
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'Programming Languages',
  ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_skills_user_id ON public.skills(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_skills_user_name_unique
  ON public.skills (user_id, lower(trim(name)));

DROP TRIGGER IF EXISTS set_updated_at_skills ON public.skills;
CREATE TRIGGER set_updated_at_skills
  BEFORE UPDATE ON public.skills
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "skills: own rows" ON public.skills;
CREATE POLICY "skills: own rows" ON public.skills
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 7. public.projects ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.projects (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text NOT NULL DEFAULT '',
  tech_stack  text[] NOT NULL DEFAULT '{}',
  image_url   text,
  github_url  text,
  live_url    text,
  status      text NOT NULL DEFAULT 'In Progress' CHECK (status IN ('Planning', 'In Progress', 'Completed')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_projects_user_id ON public.projects(user_id);

DROP TRIGGER IF EXISTS set_updated_at_projects ON public.projects;
CREATE TRIGGER set_updated_at_projects
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "projects: own rows" ON public.projects;
CREATE POLICY "projects: own rows" ON public.projects
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 8. public.experiences ────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.experiences (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_type  text NOT NULL DEFAULT 'Job' CHECK (entry_type IN ('Job', 'Internship', 'Certification')),
  company     text NOT NULL,
  position    text NOT NULL,
  duration    text NOT NULL DEFAULT '',
  start_date  date,
  end_date    date,
  is_current  boolean NOT NULL DEFAULT false,
  description text NOT NULL DEFAULT '',
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_experiences_user_id ON public.experiences(user_id);

DROP TRIGGER IF EXISTS set_updated_at_experiences ON public.experiences;
CREATE TRIGGER set_updated_at_experiences
  BEFORE UPDATE ON public.experiences
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.experiences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "experiences: own rows" ON public.experiences;
CREATE POLICY "experiences: own rows" ON public.experiences
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 9. public.user_achievements ──────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_achievements (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id text NOT NULL,
  title          text NOT NULL,
  description    text NOT NULL DEFAULT '',
  unlocked_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON public.user_achievements(user_id);

ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_achievements: own rows" ON public.user_achievements;
CREATE POLICY "user_achievements: own rows" ON public.user_achievements
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 10. Quiz Tables ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.quiz_questions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category      text NOT NULL,
  subcategory   text NOT NULL DEFAULT 'General',
  difficulty    text NOT NULL DEFAULT 'Medium' CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  question      text NOT NULL,
  options       jsonb NOT NULL,
  correct_index integer NOT NULL CHECK (correct_index >= 0 AND correct_index <= 3),
  explanation   text NOT NULL DEFAULT '',
  created_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_cat ON public.quiz_questions(category, subcategory, difficulty);
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "quiz_questions: read all" ON public.quiz_questions;
CREATE POLICY "quiz_questions: read all" ON public.quiz_questions
  FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "quiz_questions: insert own" ON public.quiz_questions;
CREATE POLICY "quiz_questions: insert own" ON public.quiz_questions
  FOR INSERT TO authenticated WITH CHECK (created_by = auth.uid() OR created_by IS NULL);

CREATE TABLE IF NOT EXISTS public.quiz_attempts (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category               text NOT NULL,
  subcategory            text,
  topic                  text,
  difficulty             text NOT NULL DEFAULT 'Medium',
  question_count         integer NOT NULL DEFAULT 10,
  score                  integer NOT NULL DEFAULT 0,
  correct_count          integer NOT NULL DEFAULT 0,
  incorrect_count        integer NOT NULL DEFAULT 0,
  unanswered_count       integer NOT NULL DEFAULT 0,
  percentage             numeric(5,2) NOT NULL DEFAULT 0,
  time_taken_seconds     integer NOT NULL DEFAULT 0,
  duration_limit_seconds integer NOT NULL DEFAULT 0,
  completed_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_id ON public.quiz_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_completed ON public.quiz_attempts(completed_at DESC);

ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "quiz_attempts: own rows" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts: own rows" ON public.quiz_attempts
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.quiz_answers (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id     uuid NOT NULL REFERENCES public.quiz_attempts(id) ON DELETE CASCADE,
  user_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_index integer NOT NULL,
  question_text  text NOT NULL,
  options        jsonb NOT NULL,
  selected_index integer,
  correct_index  integer NOT NULL,
  is_correct     boolean NOT NULL DEFAULT false,
  is_flagged     boolean NOT NULL DEFAULT false,
  explanation    text NOT NULL DEFAULT '',
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_answers_attempt ON public.quiz_answers(attempt_id, question_index);
CREATE INDEX IF NOT EXISTS idx_quiz_answers_user ON public.quiz_answers(user_id);

ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "quiz_answers: own rows" ON public.quiz_answers;
CREATE POLICY "quiz_answers: own rows" ON public.quiz_answers
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.quiz_history (
  id       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL,
  topic    text,
  score    integer NOT NULL DEFAULT 0,
  total    integer NOT NULL DEFAULT 10,
  date     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_quiz_history_user_id ON public.quiz_history(user_id);
CREATE INDEX IF NOT EXISTS idx_quiz_history_date ON public.quiz_history(date DESC);

ALTER TABLE public.quiz_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "quiz_history: own rows" ON public.quiz_history;
CREATE POLICY "quiz_history: own rows" ON public.quiz_history
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 11. Friends, Requests, Teams, Daily Repeat ───────────────
CREATE TABLE IF NOT EXISTS public.friend_requests (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (sender_id <> receiver_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_friend_requests_unique_pending_pair
  ON public.friend_requests (LEAST(sender_id, receiver_id), GREATEST(sender_id, receiver_id))
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_friend_requests_sender   ON public.friend_requests(sender_id);
CREATE INDEX IF NOT EXISTS idx_friend_requests_receiver ON public.friend_requests(receiver_id);

DROP TRIGGER IF EXISTS set_updated_at_friend_requests ON public.friend_requests;
CREATE TRIGGER set_updated_at_friend_requests
  BEFORE UPDATE ON public.friend_requests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.friend_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "friend_requests: own involved" ON public.friend_requests;
CREATE POLICY "friend_requests: own involved" ON public.friend_requests
  USING (sender_id = auth.uid() OR receiver_id = auth.uid())
  WITH CHECK (sender_id = auth.uid() OR receiver_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.friendships (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  friend_id  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_id <> friend_id),
  UNIQUE (user_id, friend_id)
);

CREATE INDEX IF NOT EXISTS idx_friendships_user_id ON public.friendships(user_id);
CREATE INDEX IF NOT EXISTS idx_friendships_friend_id ON public.friendships(friend_id);

ALTER TABLE public.friendships ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "friendships: own rows" ON public.friendships;
CREATE POLICY "friendships: own rows" ON public.friendships
  USING (user_id = auth.uid() OR friend_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.friends (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  list       jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS set_updated_at_friends ON public.friends;
CREATE TRIGGER set_updated_at_friends
  BEFORE UPDATE ON public.friends
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "friends: own row" ON public.friends;
CREATE POLICY "friends: own row" ON public.friends
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.teams (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  list       jsonb NOT NULL DEFAULT '[]',
  updated_at timestamptz NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS set_updated_at_teams ON public.teams;
CREATE TRIGGER set_updated_at_teams
  BEFORE UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "teams: own row" ON public.teams;
CREATE POLICY "teams: own row" ON public.teams
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.daily_repeat (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  templates  jsonb NOT NULL DEFAULT '[]',
  last_run   timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
DROP TRIGGER IF EXISTS set_updated_at_daily_repeat ON public.daily_repeat;
CREATE TRIGGER set_updated_at_daily_repeat
  BEFORE UPDATE ON public.daily_repeat
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
ALTER TABLE public.daily_repeat ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "daily_repeat: own row" ON public.daily_repeat;
CREATE POLICY "daily_repeat: own row" ON public.daily_repeat
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 12. Notifications, Activity, Sign-In Logs ────────────────
CREATE TABLE IF NOT EXISTS public.notifications (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title          text NOT NULL,
  body           text NOT NULL DEFAULT '',
  kind           text NOT NULL DEFAULT 'notification',
  read           boolean NOT NULL DEFAULT false,
  action_section text,
  metadata       jsonb NOT NULL DEFAULT '{}',
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS action_section text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);

DROP TRIGGER IF EXISTS set_updated_at_notifications ON public.notifications;
CREATE TRIGGER set_updated_at_notifications
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notifications: own rows" ON public.notifications;
CREATE POLICY "notifications: own rows" ON public.notifications
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.activity (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind    text NOT NULL,
  detail  jsonb NOT NULL DEFAULT '{}',
  ts      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activity_user_id ON public.activity(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_ts      ON public.activity(ts DESC);
ALTER TABLE public.activity ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "activity: own rows" ON public.activity;
CREATE POLICY "activity: own rows" ON public.activity
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.sign_in_logs (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email        text NOT NULL,
  signed_in_at timestamptz NOT NULL DEFAULT now(),
  ip_address   text,
  user_agent   text
);
CREATE INDEX IF NOT EXISTS idx_sign_in_logs_user_id ON public.sign_in_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_sign_in_logs_at      ON public.sign_in_logs(signed_in_at DESC);
ALTER TABLE public.sign_in_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "sign_in_logs: own rows" ON public.sign_in_logs;
CREATE POLICY "sign_in_logs: own rows" ON public.sign_in_logs
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ── 13. Auto-create Profile & Settings on Sign-up + Backfill ─
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  base_name text;
  gen_username text;
BEGIN
  base_name := COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1), 'user');
  gen_username := lower(regexp_replace(base_name, '[^a-zA-Z0-9_]+', '', 'g'));
  IF length(gen_username) < 2 THEN
    gen_username := 'user';
  END IF;
  gen_username := gen_username || '_' || substr(NEW.id::text, 1, 4);

  INSERT INTO public.profiles (id, display_name, username)
  VALUES (NEW.id, base_name, gen_username)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_settings (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Backfill any existing auth.users into profiles & user_settings
INSERT INTO public.profiles (id, display_name, username)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1), 'User'),
  lower(regexp_replace(COALESCE(u.raw_user_meta_data->>'display_name', split_part(u.email, '@', 1), 'user'), '[^a-zA-Z0-9_]+', '', 'g')) || '_' || substr(u.id::text, 1, 4)
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

UPDATE public.profiles p
SET username = lower(regexp_replace(coalesce(p.display_name, 'user'), '[^a-zA-Z0-9_]+', '', 'g')) || '_' || substr(p.id::text, 1, 4)
WHERE p.username IS NULL OR length(trim(p.username)) = 0;

INSERT INTO public.user_settings (user_id, theme, email_notif, daily_reminder)
SELECT u.id, COALESCE(s.theme, 'light'), COALESCE(s.email_notif, true), COALESCE(s.daily_reminder, true)
FROM auth.users u
LEFT JOIN public.settings s ON s.user_id = u.id
ON CONFLICT (user_id) DO NOTHING;

-- ── 14. Enable Realtime ──────────────────────────────────────
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.tasks;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── 15. Transactional Social & Privacy RPCs ──────────────────

CREATE OR REPLACE FUNCTION public.search_discoverable_users(query_text text)
RETURNS TABLE (
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  headline text,
  location text,
  allow_friend_requests boolean,
  is_friend boolean,
  request_direction text,
  request_id uuid
)
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.headline,
    p.location,
    COALESCE(us.allow_friend_requests, true) AS allow_friend_requests,
    EXISTS (
      SELECT 1 FROM public.friendships f
      WHERE f.user_id = auth.uid() AND f.friend_id = p.id
    ) AS is_friend,
    (
      SELECT CASE
        WHEN fr.sender_id = auth.uid() THEN 'sent'
        WHEN fr.receiver_id = auth.uid() THEN 'received'
        ELSE NULL
      END
      FROM public.friend_requests fr
      WHERE fr.status = 'pending'
        AND ((fr.sender_id = auth.uid() AND fr.receiver_id = p.id)
          OR (fr.sender_id = p.id AND fr.receiver_id = auth.uid()))
      LIMIT 1
    ) AS request_direction,
    (
      SELECT fr.id
      FROM public.friend_requests fr
      WHERE fr.status = 'pending'
        AND ((fr.sender_id = auth.uid() AND fr.receiver_id = p.id)
          OR (fr.sender_id = p.id AND fr.receiver_id = auth.uid()))
      LIMIT 1
    ) AS request_id
  FROM public.profiles p
  LEFT JOIN public.user_settings us ON us.user_id = p.id
  WHERE p.id <> auth.uid()
    AND (
      trim(coalesce(query_text, '')) = ''
      OR lower(coalesce(p.username, '')) LIKE '%' || lower(trim(query_text)) || '%'
      OR lower(coalesce(p.display_name, '')) LIKE '%' || lower(trim(query_text)) || '%'
    )
  ORDER BY p.display_name NULLS LAST, p.username NULLS LAST
  LIMIT 25;
$$;

CREATE OR REPLACE FUNCTION public.send_friend_request(target_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  sender_name text;
  allows boolean;
  new_req_id uuid;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF target_user_id = me THEN RAISE EXCEPTION 'Cannot send a friend request to yourself'; END IF;

  SELECT COALESCE(us.allow_friend_requests, true) INTO allows
  FROM public.user_settings us WHERE us.user_id = target_user_id;
  IF allows = false THEN
    RAISE EXCEPTION 'This user is not accepting friend requests';
  END IF;

  IF EXISTS (SELECT 1 FROM public.friendships WHERE user_id = me AND friend_id = target_user_id) THEN
    RAISE EXCEPTION 'You are already friends';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.friend_requests
    WHERE status = 'pending'
      AND ((sender_id = me AND receiver_id = target_user_id)
        OR (sender_id = target_user_id AND receiver_id = me))
  ) THEN
    RAISE EXCEPTION 'A pending friend request already exists';
  END IF;

  INSERT INTO public.friend_requests (sender_id, receiver_id, status)
  VALUES (me, target_user_id, 'pending')
  RETURNING id INTO new_req_id;

  SELECT COALESCE(display_name, username, 'Someone') INTO sender_name
  FROM public.profiles WHERE id = me;

  IF COALESCE((SELECT friend_notif FROM public.user_settings WHERE user_id = target_user_id), true) THEN
    INSERT INTO public.notifications (user_id, title, body, kind, action_section, metadata)
    VALUES (
      target_user_id,
      'New Friend Request',
      sender_name || ' sent you a friend request.',
      'friend_request',
      'friends',
      jsonb_build_object('request_id', new_req_id, 'sender_id', me)
    );
  END IF;

  RETURN new_req_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.respond_friend_request(request_id uuid, action text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  req public.friend_requests%ROWTYPE;
  responder_name text;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  SELECT * INTO req FROM public.friend_requests WHERE id = request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Friend request not found'; END IF;
  IF req.status <> 'pending' THEN RAISE EXCEPTION 'Request is no longer pending'; END IF;

  IF action = 'cancel' THEN
    IF req.sender_id <> me THEN RAISE EXCEPTION 'Only sender can cancel'; END IF;
    UPDATE public.friend_requests SET status = 'cancelled' WHERE id = request_id;
  ELSIF action = 'reject' THEN
    IF req.receiver_id <> me THEN RAISE EXCEPTION 'Only receiver can reject'; END IF;
    UPDATE public.friend_requests SET status = 'rejected' WHERE id = request_id;
  ELSIF action = 'accept' THEN
    IF req.receiver_id <> me THEN RAISE EXCEPTION 'Only receiver can accept'; END IF;
    UPDATE public.friend_requests SET status = 'accepted' WHERE id = request_id;
    INSERT INTO public.friendships (user_id, friend_id)
    VALUES (req.sender_id, req.receiver_id), (req.receiver_id, req.sender_id)
    ON CONFLICT (user_id, friend_id) DO NOTHING;

    SELECT COALESCE(display_name, username, 'Your friend') INTO responder_name
    FROM public.profiles WHERE id = me;

    IF COALESCE((SELECT friend_notif FROM public.user_settings WHERE user_id = req.sender_id), true) THEN
      INSERT INTO public.notifications (user_id, title, body, kind, action_section, metadata)
      VALUES (
        req.sender_id,
        'Friend Request Accepted',
        responder_name || ' accepted your friend request!',
        'friend_accepted',
        'friends',
        jsonb_build_object('friend_id', me)
      );
    END IF;
  ELSE
    RAISE EXCEPTION 'Invalid action: %', action;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.remove_friend(target_friend_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  DELETE FROM public.friendships
  WHERE (user_id = me AND friend_id = target_friend_id)
     OR (user_id = target_friend_id AND friend_id = me);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_friend_profile(target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  is_friend boolean;
  is_public boolean;
  show_ach boolean;
  show_quiz boolean;
  prof jsonb;
  skills_arr jsonb;
  proj_arr jsonb;
  ach_arr jsonb;
  quiz_summary jsonb;
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  is_friend := EXISTS (
    SELECT 1 FROM public.friendships WHERE user_id = me AND friend_id = target_user_id
  );

  SELECT
    COALESCE(us.is_portfolio_public, true),
    COALESCE(us.show_achievements, true),
    COALESCE(us.show_quiz_stats, true)
  INTO is_public, show_ach, show_quiz
  FROM public.user_settings us WHERE us.user_id = target_user_id;

  is_public := COALESCE(is_public, true);
  show_ach  := COALESCE(show_ach, true);
  show_quiz := COALESCE(show_quiz, true);

  SELECT jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'display_name', p.display_name,
    'avatar_url', p.avatar_url,
    'headline', p.headline,
    'bio', CASE WHEN is_public OR is_friend OR target_user_id = me THEN p.bio ELSE NULL END,
    'location', CASE WHEN is_public OR is_friend OR target_user_id = me THEN p.location ELSE NULL END,
    'website', CASE WHEN is_public OR is_friend OR target_user_id = me THEN p.website ELSE NULL END,
    'github', CASE WHEN is_public OR is_friend OR target_user_id = me THEN p.github ELSE NULL END,
    'linkedin', CASE WHEN is_public OR is_friend OR target_user_id = me THEN p.linkedin ELSE NULL END,
    'last_seen_at', p.last_seen_at,
    'is_portfolio_public', is_public,
    'is_friend', is_friend
  ) INTO prof
  FROM public.profiles p WHERE p.id = target_user_id;

  IF prof IS NULL THEN RETURN NULL; END IF;

  IF is_public OR is_friend OR target_user_id = me THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', s.id, 'name', s.name, 'category', s.category, 'level', s.level
    ) ORDER BY s.sort_order), '[]'::jsonb)
    INTO skills_arr FROM public.skills s WHERE s.user_id = target_user_id;

    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'id', pr.id, 'title', pr.title, 'description', pr.description,
      'tech_stack', pr.tech_stack, 'image_url', pr.image_url,
      'github_url', pr.github_url, 'live_url', pr.live_url, 'status', pr.status
    ) ORDER BY pr.created_at DESC), '[]'::jsonb)
    INTO proj_arr FROM public.projects pr WHERE pr.user_id = target_user_id;
  ELSE
    skills_arr := '[]'::jsonb;
    proj_arr   := '[]'::jsonb;
  END IF;

  IF (show_ach AND (is_public OR is_friend)) OR target_user_id = me THEN
    SELECT COALESCE(jsonb_agg(jsonb_build_object(
      'achievement_id', ua.achievement_id, 'title', ua.title,
      'description', ua.description, 'unlocked_at', ua.unlocked_at
    ) ORDER BY ua.unlocked_at DESC), '[]'::jsonb)
    INTO ach_arr FROM public.user_achievements ua WHERE ua.user_id = target_user_id;
  ELSE
    ach_arr := '[]'::jsonb;
  END IF;

  IF (show_quiz AND (is_public OR is_friend)) OR target_user_id = me THEN
    SELECT jsonb_build_object(
      'visible', true,
      'total_quizzes', COUNT(*),
      'avg_percentage', COALESCE(ROUND(AVG(qa.percentage), 1), 0),
      'best_percentage', COALESCE(ROUND(MAX(qa.percentage), 1), 0)
    ) INTO quiz_summary
    FROM public.quiz_attempts qa WHERE qa.user_id = target_user_id;
  ELSE
    quiz_summary := jsonb_build_object('visible', false, 'total_quizzes', 0, 'avg_percentage', 0, 'best_percentage', 0);
  END IF;

  RETURN jsonb_build_object(
    'profile', prof,
    'skills', skills_arr,
    'projects', proj_arr,
    'achievements', ach_arr,
    'quiz_summary', quiz_summary
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_friends_social_feed()
RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH my_friends AS (
    SELECT friend_id FROM public.friendships WHERE user_id = auth.uid()
  ),
  events AS (
    SELECT
      'achievement'::text AS event_type,
      ua.user_id,
      COALESCE(p.display_name, p.username, 'Friend') AS actor_name,
      p.avatar_url AS actor_avatar,
      'Unlocked badge: ' || ua.title AS summary,
      ua.description AS detail,
      ua.unlocked_at AS occurred_at
    FROM public.user_achievements ua
    JOIN my_friends mf ON mf.friend_id = ua.user_id
    JOIN public.profiles p ON p.id = ua.user_id
    LEFT JOIN public.user_settings us ON us.user_id = ua.user_id
    WHERE COALESCE(us.show_activity_feed, true) = true
      AND COALESCE(us.show_achievements, true) = true

    UNION ALL

    SELECT
      'project'::text AS event_type,
      pr.user_id,
      COALESCE(p.display_name, p.username, 'Friend') AS actor_name,
      p.avatar_url AS actor_avatar,
      CASE WHEN pr.status = 'Completed' THEN 'Shipped project: ' ELSE 'Updated project: ' END || pr.title AS summary,
      pr.status AS detail,
      pr.updated_at AS occurred_at
    FROM public.projects pr
    JOIN my_friends mf ON mf.friend_id = pr.user_id
    JOIN public.profiles p ON p.id = pr.user_id
    LEFT JOIN public.user_settings us ON us.user_id = pr.user_id
    WHERE COALESCE(us.show_activity_feed, true) = true
      AND COALESCE(us.is_portfolio_public, true) = true

    UNION ALL

    SELECT
      'quiz'::text AS event_type,
      qa.user_id,
      COALESCE(p.display_name, p.username, 'Friend') AS actor_name,
      p.avatar_url AS actor_avatar,
      'Scored ' || ROUND(qa.percentage)::text || '% in ' || qa.category || COALESCE(' (' || qa.topic || ')', '') AS summary,
      qa.difficulty AS detail,
      qa.completed_at AS occurred_at
    FROM public.quiz_attempts qa
    JOIN my_friends mf ON mf.friend_id = qa.user_id
    JOIN public.profiles p ON p.id = qa.user_id
    LEFT JOIN public.user_settings us ON us.user_id = qa.user_id
    WHERE COALESCE(us.show_activity_feed, true) = true
      AND COALESCE(us.show_quiz_stats, true) = true
  )
  SELECT COALESCE(jsonb_agg(e ORDER BY e.occurred_at DESC), '[]'::jsonb)
  FROM (SELECT * FROM events ORDER BY occurred_at DESC LIMIT 30) e;
$$;

CREATE OR REPLACE FUNCTION public.get_friends_comparison()
RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  WITH target_users AS (
    SELECT auth.uid() AS uid, true AS is_self
    UNION
    SELECT friend_id AS uid, false AS is_self FROM public.friendships WHERE user_id = auth.uid()
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'user_id', tu.uid,
    'is_self', tu.is_self,
    'display_name', COALESCE(p.display_name, p.username, 'User'),
    'username', p.username,
    'avatar_url', p.avatar_url,
    'quiz_visible', tu.is_self OR COALESCE(us.show_quiz_stats, true),
    'achievements_visible', tu.is_self OR COALESCE(us.show_achievements, true),
    'quizzes_completed', CASE WHEN tu.is_self OR COALESCE(us.show_quiz_stats, true)
      THEN (SELECT COUNT(*) FROM public.quiz_attempts qa WHERE qa.user_id = tu.uid) ELSE NULL END,
    'avg_score', CASE WHEN tu.is_self OR COALESCE(us.show_quiz_stats, true)
      THEN (SELECT COALESCE(ROUND(AVG(qa.percentage), 1), 0) FROM public.quiz_attempts qa WHERE qa.user_id = tu.uid) ELSE NULL END,
    'achievements_count', CASE WHEN tu.is_self OR COALESCE(us.show_achievements, true)
      THEN (SELECT COUNT(*) FROM public.user_achievements ua WHERE ua.user_id = tu.uid) ELSE NULL END,
    'streak_days', (SELECT COALESCE(array_length(st.days, 1), 0) FROM public.streaks st WHERE st.user_id = tu.uid)
  ) ORDER BY tu.is_self DESC, p.display_name), '[]'::jsonb)
  FROM target_users tu
  JOIN public.profiles p ON p.id = tu.uid
  LEFT JOIN public.user_settings us ON us.user_id = tu.uid;
$$;

-- ── 16. Schema & Function Permissions ────────────────────────
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.search_discoverable_users(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_friend_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_friend_request(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.remove_friend(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_friend_profile(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_friends_social_feed() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_friends_comparison() TO authenticated;
