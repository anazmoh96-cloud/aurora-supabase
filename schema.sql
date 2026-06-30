-- ============================================================
-- Aurora O-Gyne — Supabase Schema
-- Run this entire file in: Supabase > SQL Editor > New Query
-- ============================================================

-- 1. USERS TABLE (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  dob TEXT,
  phone_number TEXT,
  exam_date TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  subscription_status TEXT DEFAULT 'inactive' CHECK (subscription_status IN ('inactive', 'pending', 'active')),
  subscription_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, created_at)
  VALUES (NEW.id, NEW.email, NOW())
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. QUESTIONS TABLE
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  qbank_category TEXT NOT NULL CHECK (qbank_category IN ('obstetrics', 'gynaecology', 'basics')),
  topic TEXT,
  topic_slug TEXT,
  text TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]',
  correct_answer TEXT NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
  explanation TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_questions_category ON public.questions(qbank_category);
CREATE INDEX IF NOT EXISTS idx_questions_topic_slug ON public.questions(topic_slug);

-- 3. EXAM ATTEMPTS TABLE
CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  mode TEXT NOT NULL CHECK (mode IN ('study', 'mock')),
  score INTEGER DEFAULT 0,
  total_questions INTEGER DEFAULT 0,
  answers JSONB DEFAULT '{}',
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_exam_attempts_user ON public.exam_attempts(user_id);

-- 4. BOOKMARKS TABLE
CREATE TABLE IF NOT EXISTS public.bookmarks (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, question_id)
);

-- 5. FLAGS TABLE
CREATE TABLE IF NOT EXISTS public.flags (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, question_id)
);

-- 6. TOPIC PROGRESS TABLE
CREATE TABLE IF NOT EXISTS public.topic_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  topic_slug TEXT NOT NULL,
  topic_name TEXT,
  attempted INTEGER DEFAULT 0,
  correct INTEGER DEFAULT 0,
  last_attempted TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, topic_slug)
);

CREATE INDEX IF NOT EXISTS idx_topic_progress_user ON public.topic_progress(user_id);

-- 7. MOCK EXAM SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.mock_exam_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  subtopic TEXT,
  total_questions INTEGER DEFAULT 0,
  correct INTEGER DEFAULT 0,
  wrong INTEGER DEFAULT 0,
  accuracy INTEGER DEFAULT 0,
  time_taken INTEGER DEFAULT 0,
  questions JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mock_sessions_user ON public.mock_exam_sessions(user_id);

-- 8. MOCK EXAM PROGRESS (seen questions per category)
CREATE TABLE IF NOT EXISTS public.mock_exam_progress (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  seen_question_ids JSONB DEFAULT '[]',
  PRIMARY KEY (user_id, category)
);

-- 9. ONGOING SESSIONS TABLE
CREATE TABLE IF NOT EXISTS public.ongoing_sessions (
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  topic_slug TEXT NOT NULL,
  data JSONB DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, topic_slug)
);

-- 10. ANNOUNCEMENTS TABLE
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. SETTINGS TABLE (for pricing plans, payment info)
CREATE TABLE IF NOT EXISTS public.settings (
  key TEXT PRIMARY KEY,
  value JSONB DEFAULT '{}'
);

-- ============================================================
-- ROW LEVEL SECURITY (replaces Firestore rules)
-- ============================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_exam_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_exam_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ongoing_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Helper function: check if current user is admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid() AND (is_admin = TRUE OR role = 'admin')
  );
$$ LANGUAGE SQL SECURITY DEFINER STABLE;

-- USERS policies
CREATE POLICY "Users can read own profile" ON public.users FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users can insert own profile" ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users FOR UPDATE USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Only admins can delete users" ON public.users FOR DELETE USING (public.is_admin());

-- QUESTIONS policies
CREATE POLICY "Authenticated users can read questions" ON public.questions FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Only admins can write questions" ON public.questions FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Only admins can update questions" ON public.questions FOR UPDATE USING (public.is_admin());
CREATE POLICY "Only admins can delete questions" ON public.questions FOR DELETE USING (public.is_admin());

-- EXAM ATTEMPTS policies
CREATE POLICY "Users can read own attempts" ON public.exam_attempts FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users can insert own attempts" ON public.exam_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own attempts" ON public.exam_attempts FOR UPDATE USING (auth.uid() = user_id);

-- BOOKMARKS policies
CREATE POLICY "Users manage own bookmarks" ON public.bookmarks FOR ALL USING (auth.uid() = user_id);

-- FLAGS policies
CREATE POLICY "Users manage own flags" ON public.flags FOR ALL USING (auth.uid() = user_id);

-- TOPIC PROGRESS policies
CREATE POLICY "Users manage own progress" ON public.topic_progress FOR ALL USING (auth.uid() = user_id);

-- MOCK EXAM SESSIONS policies
CREATE POLICY "Users read own sessions" ON public.mock_exam_sessions FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users insert own sessions" ON public.mock_exam_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);

-- MOCK EXAM PROGRESS policies
CREATE POLICY "Users manage own mock progress" ON public.mock_exam_progress FOR ALL USING (auth.uid() = user_id);

-- ONGOING SESSIONS policies
CREATE POLICY "Users manage own ongoing sessions" ON public.ongoing_sessions FOR ALL USING (auth.uid() = user_id);

-- ANNOUNCEMENTS policies
CREATE POLICY "Anyone authenticated can read announcements" ON public.announcements FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Only admins can write announcements" ON public.announcements FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Only admins can delete announcements" ON public.announcements FOR DELETE USING (public.is_admin());

-- SETTINGS policies
CREATE POLICY "Authenticated users can read settings" ON public.settings FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Only admins can write settings" ON public.settings FOR ALL USING (public.is_admin());

-- ============================================================
-- Done! Your database is ready.
-- ============================================================
