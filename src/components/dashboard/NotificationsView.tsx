import { useState } from "react";
import {
  Bell,
  UserPlus,
  UserCheck,
  Trophy,
  Brain,
  Flame,
  Sparkles,
  CheckCheck,
  Trash2,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AppNotification, NotificationKind } from "@/lib/api/notifications";
import type { Section } from "./types";

interface NotificationsViewProps {
  notifications: AppNotification[];
  unreadCount: number;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDelete: (id: string) => void;
  onClearRead: () => void;
  onNavigate: (s: Section) => void;
}

const KIND_META: Record<NotificationKind, { label: string; icon: any; tone: string }> = {
  friend_request: {
    label: "Friend Request",
    icon: UserPlus,
    tone: "bg-[oklch(0.75_0.15_250/0.35)] text-[oklch(0.38_0.18_250)]",
  },
  friend_accepted: {
    label: "Friend Accepted",
    icon: UserCheck,
    tone: "bg-[oklch(0.78_0.16_155/0.35)] text-[oklch(0.35_0.15_155)]",
  },
  achievement: {
    label: "Achievement",
    icon: Trophy,
    tone: "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.45_0.18_60)]",
  },
  quiz_reminder: {
    label: "Quiz Reminder",
    icon: Brain,
    tone: "bg-[oklch(0.7_0.2_320/0.3)] text-[oklch(0.42_0.2_320)]",
  },
  streak_reminder: {
    label: "Streak Reminder",
    icon: Flame,
    tone: "bg-[oklch(0.78_0.18_25/0.35)] text-[oklch(0.48_0.2_25)]",
  },
  app_update: {
    label: "App Update",
    icon: Sparkles,
    tone: "bg-primary/20 text-primary",
  },
  notification: {
    label: "Notification",
    icon: Bell,
    tone: "bg-primary/20 text-primary",
  },
  reminder: {
    label: "Reminder",
    icon: Flame,
    tone: "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.45_0.18_60)]",
  },
};

export function NotificationsView({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  onDelete,
  onClearRead,
  onNavigate,
}: NotificationsViewProps) {
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const filtered = notifications.filter((n) => {
    if (filter === "unread" && n.read) return false;
    if (typeFilter !== "all" && n.kind !== typeFilter) return false;
    return true;
  });

  function handleOpen(n: AppNotification) {
    if (!n.read) onMarkRead(n.id);
    if (n.action_section) {
      onNavigate(n.action_section as Section);
    } else if (n.kind === "friend_request" || n.kind === "friend_accepted") {
      onNavigate("friends");
    } else if (n.kind === "achievement") {
      onNavigate("achievements");
    } else if (n.kind === "quiz_reminder") {
      onNavigate("quiz");
    } else if (n.kind === "streak_reminder") {
      onNavigate("calendar");
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" /> Notifications
              {unreadCount > 0 && (
                <span className="rounded-full bg-[oklch(0.65_0.24_25)] px-2 py-0.5 text-xs font-bold text-white">
                  {unreadCount} unread
                </span>
              )}
            </h3>
            <p className="text-xs text-muted-foreground">
              Click any notification to jump directly to its section.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {unreadCount > 0 && (
              <Button size="sm" onClick={onMarkAllRead} className="gradient-primary text-white">
                <CheckCheck className="mr-1.5 h-4 w-4" /> Mark All Read
              </Button>
            )}
            {notifications.some((n) => n.read) && (
              <Button
                size="sm"
                variant="outline"
                onClick={onClearRead}
                className="glass-soft border-none"
              >
                <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Clear Read
              </Button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(["all", "unread"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                  filter === f
                    ? "gradient-primary text-white"
                    : "glass hover:bg-white/50 text-muted-foreground"
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All Types" },
              { id: "friend_request", label: "Friend Requests" },
              { id: "achievement", label: "Achievements" },
              { id: "quiz_reminder", label: "Quizzes" },
              { id: "streak_reminder", label: "Streaks" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTypeFilter(t.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  typeFilter === t.id
                    ? "gradient-coral text-white"
                    : "glass hover:bg-white/50 text-muted-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
            {notifications.length === 0
              ? "No notifications yet."
              : "No notifications match this filter."}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((n) => {
              const meta = KIND_META[n.kind] ?? KIND_META.notification;
              const Icon = meta.icon;
              return (
                <div
                  key={n.id}
                  className={`glass rounded-2xl p-4 flex items-start gap-3 transition ${
                    !n.read ? "ring-1 ring-primary/40 bg-white/45 dark:bg-white/10" : "opacity-80"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <button
                    onClick={() => handleOpen(n)}
                    className="flex-1 min-w-0 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold">{n.title}</p>
                      {!n.read && (
                        <span className="h-2 w-2 rounded-full bg-primary inline-block" />
                      )}
                      <span className="text-[10px] rounded-full bg-white/40 dark:bg-white/10 px-2 py-0.5 font-medium">
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{n.body}</p>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    {!n.read && (
                      <button
                        onClick={() => onMarkRead(n.id)}
                        title="Mark as read"
                        className="rounded-lg p-1.5 hover:bg-white/40 text-primary"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => onDelete(n.id)}
                      title="Delete notification"
                      className="rounded-lg p-1.5 hover:bg-red-100/50 text-muted-foreground hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
