import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";

export type NotificationKind =
  | "friend_request"
  | "friend_accepted"
  | "achievement"
  | "quiz_reminder"
  | "streak_reminder"
  | "app_update"
  | "notification"
  | "reminder";

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  kind: NotificationKind;
  read: boolean;
  action_section: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

const LS_KEY = (userId: string) => `taskflow.notifications.${userId}`;

function loadLocal(userId: string): AppNotification[] {
  try {
    const raw = localStorage.getItem(LS_KEY(userId));
    return raw ? (JSON.parse(raw) as AppNotification[]) : [];
  } catch {
    return [];
  }
}

function saveLocal(userId: string, items: AppNotification[]) {
  try {
    localStorage.setItem(LS_KEY(userId), JSON.stringify(items.slice(0, 60)));
  } catch {}
}

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(60);

  if (error) {
    return loadLocal(userId);
  }
  const rows = (data ?? []).map((r) => ({
    ...r,
    kind: r.kind as NotificationKind,
    action_section: r.action_section ?? null,
    metadata: (r.metadata && typeof r.metadata === "object" && !Array.isArray(r.metadata)
      ? r.metadata
      : {}) as Record<string, unknown>,
  }));
  saveLocal(userId, rows);
  return rows;
}

export async function createNotification(params: {
  userId: string;
  title: string;
  body: string;
  kind: NotificationKind;
  actionSection?: string;
  metadata?: Record<string, unknown>;
}): Promise<AppNotification | null> {
  const { userId, title, body, kind, actionSection, metadata } = params;
  if (!userId) return null;

  const { data, error } = await supabase
    .from("notifications")
    .insert({
      user_id: userId,
      title,
      body,
      kind,
      read: false,
      action_section: actionSection ?? null,
      metadata: (metadata ?? {}) as Json,
    })
    .select()
    .single();

  if (error) {
    // Fallback if action_section / metadata columns aren't migrated yet
    const fallback = await supabase
      .from("notifications")
      .insert({ user_id: userId, title, body, kind, read: false })
      .select()
      .single();
    if (fallback.error || !fallback.data) {
      const localItem: AppNotification = {
        id: crypto.randomUUID(),
        user_id: userId,
        title,
        body,
        kind,
        read: false,
        action_section: actionSection ?? null,
        metadata: metadata ?? {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      saveLocal(userId, [localItem, ...loadLocal(userId)]);
      return localItem;
    }
    return {
      ...fallback.data,
      kind: fallback.data.kind as NotificationKind,
      action_section: actionSection ?? null,
      metadata: metadata ?? {},
    };
  }

  return {
    ...data,
    kind: data.kind as NotificationKind,
    action_section: data.action_section ?? null,
    metadata: (data.metadata ?? {}) as Record<string, unknown>,
  };
}

export async function markNotificationRead(userId: string, id: string): Promise<void> {
  const local = loadLocal(userId).map((n) => (n.id === id ? { ...n, read: true } : n));
  saveLocal(userId, local);
  await supabase.from("notifications").update({ read: true }).eq("id", id).eq("user_id", userId);
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const local = loadLocal(userId).map((n) => ({ ...n, read: true }));
  saveLocal(userId, local);
  await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", userId)
    .eq("read", false);
}

export async function deleteNotification(userId: string, id: string): Promise<void> {
  const local = loadLocal(userId).filter((n) => n.id !== id);
  saveLocal(userId, local);
  await supabase.from("notifications").delete().eq("id", id).eq("user_id", userId);
}

export async function clearReadNotifications(userId: string): Promise<void> {
  const local = loadLocal(userId).filter((n) => !n.read);
  saveLocal(userId, local);
  await supabase.from("notifications").delete().eq("user_id", userId).eq("read", true);
}

export function subscribeNotifications(userId: string, onChange: () => void) {
  return supabase
    .channel(`notifications:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      () => onChange(),
    )
    .subscribe();
}

export async function ensureDailyReminders(params: {
  userId: string;
  quizReminders: boolean;
  streakReminders: boolean;
  hasQuizToday: boolean;
  hasStreakToday: boolean;
}): Promise<boolean> {
  const { userId, quizReminders, streakReminders, hasQuizToday, hasStreakToday } = params;
  if (!userId) return false;
  const today = new Date().toISOString().slice(0, 10);
  const stampKey = `taskflow.reminders.sent.${userId}.${today}`;
  let sent: { quiz?: boolean; streak?: boolean; welcome?: boolean } = {};
  try {
    sent = JSON.parse(localStorage.getItem(stampKey) || "{}");
  } catch {}

  let createdAny = false;
  if (quizReminders && !hasQuizToday && !sent.quiz) {
    await createNotification({
      userId,
      title: "Daily Quiz Ready",
      body: "Sharpen your skills with today's 10-question Java, Aptitude, or GK challenge.",
      kind: "quiz_reminder",
      actionSection: "quiz",
    });
    sent.quiz = true;
    createdAny = true;
  }

  if (streakReminders && !hasStreakToday && !sent.streak) {
    await createNotification({
      userId,
      title: "Keep Your Streak Alive",
      body: "Mark today's activity on your calendar or complete a task to extend your streak.",
      kind: "streak_reminder",
      actionSection: "calendar",
    });
    sent.streak = true;
    createdAny = true;
  }

  const updateKey = `taskflow.app_update.v2.${userId}`;
  if (!localStorage.getItem(updateKey)) {
    await createNotification({
      userId,
      title: "Platform Upgrade Live",
      body: "Explore the new multi-step Daily Quiz, Quiz Analytics, Social Friends, and AI Assistant!",
      kind: "app_update",
      actionSection: "dashboard",
    });
    localStorage.setItem(updateKey, "1");
    createdAny = true;
  }

  try {
    localStorage.setItem(stampKey, JSON.stringify(sent));
  } catch {}
  return createdAny;
}
