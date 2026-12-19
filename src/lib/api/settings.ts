import { supabase } from "@/integrations/supabase/client";

export interface UserSettingsData {
  theme: "light" | "dark";
  email_notif: boolean;
  daily_reminder: boolean;
  quiz_reminders: boolean;
  streak_reminders: boolean;
  friend_notif: boolean;
  achievement_notif: boolean;
  is_portfolio_public: boolean;
  allow_friend_requests: boolean;
  show_achievements: boolean;
  show_quiz_stats: boolean;
  show_activity_feed: boolean;
}

export const DEFAULT_USER_SETTINGS: UserSettingsData = {
  theme: "light",
  email_notif: true,
  daily_reminder: true,
  quiz_reminders: true,
  streak_reminders: true,
  friend_notif: true,
  achievement_notif: true,
  is_portfolio_public: true,
  allow_friend_requests: true,
  show_achievements: true,
  show_quiz_stats: true,
  show_activity_feed: true,
};

const LS_KEY = (userId: string) => `taskflow.user_settings.${userId}`;

export function loadLocalSettings(userId: string): UserSettingsData {
  try {
    const raw = localStorage.getItem(LS_KEY(userId));
    if (raw) return { ...DEFAULT_USER_SETTINGS, ...JSON.parse(raw) };
  } catch {}
  return { ...DEFAULT_USER_SETTINGS };
}

export function saveLocalSettings(userId: string, data: UserSettingsData) {
  try {
    localStorage.setItem(LS_KEY(userId), JSON.stringify(data));
    localStorage.setItem("taskflow.theme", data.theme);
  } catch {}
}

export async function fetchUserSettings(userId: string): Promise<UserSettingsData> {
  if (!userId) return { ...DEFAULT_USER_SETTINGS };
  const local = loadLocalSettings(userId);

  const { data, error } = await supabase
    .from("user_settings")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (!error && data) {
    const merged: UserSettingsData = {
      theme: data.theme === "dark" ? "dark" : "light",
      email_notif: data.email_notif,
      daily_reminder: data.daily_reminder,
      quiz_reminders: data.quiz_reminders,
      streak_reminders: data.streak_reminders,
      friend_notif: data.friend_notif,
      achievement_notif: data.achievement_notif,
      is_portfolio_public: data.is_portfolio_public,
      allow_friend_requests: data.allow_friend_requests,
      show_achievements: data.show_achievements,
      show_quiz_stats: data.show_quiz_stats,
      show_activity_feed: data.show_activity_feed,
    };
    saveLocalSettings(userId, merged);
    return merged;
  }

  // Fallback to legacy `settings` table
  const legacy = await supabase
    .from("settings")
    .select("theme, email_notif, daily_reminder")
    .eq("user_id", userId)
    .maybeSingle();

  if (legacy.data) {
    const merged: UserSettingsData = {
      ...local,
      theme: legacy.data.theme === "dark" ? "dark" : "light",
      email_notif: legacy.data.email_notif,
      daily_reminder: legacy.data.daily_reminder,
    };
    saveLocalSettings(userId, merged);
    return merged;
  }

  return local;
}

export async function updateUserSettings(
  userId: string,
  patch: Partial<UserSettingsData>,
): Promise<{ data: UserSettingsData; error: string | null }> {
  const current = loadLocalSettings(userId);
  const next: UserSettingsData = { ...current, ...patch };
  saveLocalSettings(userId, next);

  // Sync legacy settings table as well
  await supabase
    .from("settings")
    .upsert(
      {
        user_id: userId,
        theme: next.theme,
        email_notif: next.email_notif,
        daily_reminder: next.daily_reminder,
      },
      { onConflict: "user_id" },
    );

  const { error } = await supabase
    .from("user_settings")
    .upsert({ user_id: userId, ...next }, { onConflict: "user_id" });

  return { data: next, error: error ? error.message : null };
}

export async function fetchSignInLogs(userId: string) {
  if (!userId) return [];
  const { data } = await supabase
    .from("sign_in_logs")
    .select("*")
    .eq("user_id", userId)
    .order("signed_in_at", { ascending: false })
    .limit(10);
  return data ?? [];
}

export async function exportAllUserData(userId: string, email: string) {
  const [profile, tasks, skills, projects, experiences, attempts, settings, streaks] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("tasks").select("*").eq("user_id", userId),
      supabase.from("skills").select("*").eq("user_id", userId),
      supabase.from("projects").select("*").eq("user_id", userId),
      supabase.from("experiences").select("*").eq("user_id", userId),
      supabase.from("quiz_attempts").select("*").eq("user_id", userId),
      fetchUserSettings(userId),
      supabase.from("streaks").select("*").eq("user_id", userId).maybeSingle(),
    ]);

  return {
    exported_at: new Date().toISOString(),
    account: { id: userId, email },
    profile: profile.data ?? null,
    settings,
    streaks: streaks.data?.days ?? [],
    tasks: tasks.data ?? [],
    skills: skills.data ?? [],
    projects: projects.data ?? [],
    experiences: experiences.data ?? [],
    quiz_attempts: attempts.data ?? [],
  };
}
