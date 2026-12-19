import type { ReactNode } from "react";
import { Wifi, WifiOff, Radio } from "lucide-react";
import type { RealtimeStatus, Task } from "@/hooks/use-realtime-tasks";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type Section =
  | "dashboard"
  | "portfolio"
  | "quiz"
  | "quiz-history"
  | "friends"
  | "achievements"
  | "skills"
  | "projects"
  | "experience"
  | "settings"
  | "notifications"
  | "ai-assistant"
  | "tasks"
  | "calendar"
  | "categories"
  | "teams"
  | "statistics"
  | "tasks-all"
  | "schedule-all";

export interface GlobalSearchHit {
  id: string;
  label: string;
  sub: string;
  group: string;
  section: Section;
}

export function sectionTitle(s: Section, name: string): string {
  switch (s) {
    case "dashboard":
      return `Welcome back, ${name}!`;
    case "portfolio":
      return "My Portfolio";
    case "quiz":
      return "Daily Quiz";
    case "quiz-history":
      return "Quiz History & Analytics";
    case "friends":
      return "Friends & Community";
    case "achievements":
      return "Achievements";
    case "skills":
      return "Skills";
    case "projects":
      return "Projects";
    case "experience":
      return "Experience";
    case "settings":
      return "Settings";
    case "notifications":
      return "Notifications";
    case "ai-assistant":
      return "AI Assistant";
    case "tasks":
    case "tasks-all":
      return "All Tasks";
    case "calendar":
      return "Calendar & Streaks";
    case "categories":
      return "Categories";
    case "teams":
      return "Teams";
    case "statistics":
      return "Statistics";
    case "schedule-all":
      return "Today's Schedule";
  }
}

export function sectionSubtitle(s: Section): string {
  switch (s) {
    case "dashboard":
      return "Your tasks, streaks, learning progress, and shortcuts in one view.";
    case "portfolio":
      return "Showcase your developer profile, skills, projects, experience, and badges.";
    case "quiz":
      return "Guided quizzes across Java, Aptitude, GK, Trending Tech & AI Custom.";
    case "quiz-history":
      return "Track accuracy, category mastery, weekly/monthly trends, and answer reviews.";
    case "friends":
      return "Connect with learners, share progress, and compare milestones.";
    case "achievements":
      return "Earn badges automatically from real tasks, streaks, quizzes, and projects.";
    case "skills":
      return "Organize your technical & soft skills with visual proficiency tracking.";
    case "projects":
      return "Manage shipped and in-progress projects with tech stacks and live links.";
    case "experience":
      return "Chronological timeline of your jobs, internships, and certifications.";
    case "settings":
      return "Manage profile, privacy, notifications, theme, security, and data.";
    case "notifications":
      return "Friend requests, unlocked achievements, quiz & streak reminders.";
    case "ai-assistant":
      return "Your Groq-powered AI mentor for quizzes, concepts, analysis & project copy.";
    case "tasks":
    case "tasks-all":
      return "Create, filter, edit, and track all tasks in real time.";
    case "calendar":
      return "Tap any date to mark your daily learning streak.";
    case "categories":
      return "Tasks organized across Work, Personal, and Health.";
    case "teams":
      return "Collaborate on shared team tasks.";
    case "statistics":
      return "Task status breakdown and streak overview.";
    case "schedule-all":
      return "Today's prioritized tasks and daily routines.";
  }
}

export function Cube3D() {
  return (
    <div className="scene-3d hidden md:block">
      <div className="cube-3d">
        <div className="face f1">✓</div>
        <div className="face f2">★</div>
        <div className="face f3">⚡</div>
        <div className="face f4">🔥</div>
        <div className="face f5">◆</div>
        <div className="face f6">✦</div>
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  tone,
  icon,
}: {
  label: string;
  value: number | string;
  sub: string;
  tone: "primary" | "success" | "info" | "warning" | "coral";
  icon: ReactNode;
}) {
  const tones: Record<string, string> = {
    primary: "bg-[oklch(0.7_0.2_320/0.35)] text-[oklch(0.45_0.22_320)] dark:text-[oklch(0.85_0.15_320)]",
    success: "bg-[oklch(0.78_0.16_155/0.35)] text-[oklch(0.4_0.15_155)] dark:text-[oklch(0.82_0.14_155)]",
    info: "bg-[oklch(0.75_0.15_250/0.35)] text-[oklch(0.4_0.18_250)] dark:text-[oklch(0.82_0.14_250)]",
    warning: "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.5_0.18_65)] dark:text-[oklch(0.85_0.14_65)]",
    coral: "bg-[oklch(0.78_0.18_25/0.4)] text-[oklch(0.5_0.2_25)] dark:text-[oklch(0.85_0.16_25)]",
  };
  return (
    <div className="glass-strong rounded-3xl p-4 md:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs md:text-sm text-muted-foreground truncate">{label}</p>
          <p className="mt-1 text-2xl md:text-3xl font-bold">{value}</p>
          {sub && <p className="mt-0.5 text-[11px] md:text-xs text-muted-foreground truncate">{sub}</p>}
        </div>
        <div
          className={`flex h-9 w-9 md:h-11 md:w-11 shrink-0 items-center justify-center rounded-2xl ${tones[tone]}`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}

export function LegendRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-2 min-w-0 truncate">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
        <span className="truncate">{label}</span>
      </span>
      <span className="text-muted-foreground shrink-0">{value}</span>
    </div>
  );
}

export function FilterSelect({
  value,
  onChange,
  placeholder,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: string[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="glass w-28 sm:w-36 border-none text-xs sm:text-sm h-9">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{placeholder}</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function PriorityBadge({ p }: { p: Task["priority"] }) {
  const map = {
    High: "bg-[oklch(0.85_0.16_15/0.5)] text-[oklch(0.45_0.22_15)] dark:text-[oklch(0.88_0.14_15)]",
    Medium: "bg-[oklch(0.85_0.14_65/0.5)] text-[oklch(0.45_0.18_60)] dark:text-[oklch(0.88_0.12_65)]",
    Low: "bg-[oklch(0.85_0.14_155/0.5)] text-[oklch(0.4_0.15_155)] dark:text-[oklch(0.86_0.12_155)]",
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${map[p]}`}>{p}</span>
  );
}

export function StatusBadge({ s }: { s: Task["status"] }) {
  const map: Record<string, string> = {
    "In Progress":
      "bg-[oklch(0.78_0.14_250/0.5)] text-[oklch(0.4_0.18_250)] dark:text-[oklch(0.88_0.12_250)]",
    Pending:
      "bg-[oklch(0.85_0.14_65/0.5)] text-[oklch(0.45_0.18_60)] dark:text-[oklch(0.88_0.12_65)]",
    Completed:
      "bg-[oklch(0.83_0.16_155/0.5)] text-[oklch(0.38_0.15_155)] dark:text-[oklch(0.86_0.12_155)]",
    Overdue:
      "bg-[oklch(0.85_0.16_15/0.5)] text-[oklch(0.45_0.22_15)] dark:text-[oklch(0.88_0.14_15)]",
  };
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${map[s]}`}>{s}</span>
  );
}

export function Pill({ text }: { text: string }) {
  return (
    <span className="inline-flex rounded-full bg-white/40 dark:bg-white/10 px-3 py-1 text-xs font-medium">
      {text}
    </span>
  );
}

export function PageBtn({
  children,
  active,
  disabled,
  onClick,
}: {
  children: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm transition ${
        active ? "gradient-primary text-white" : "glass hover:bg-white/50"
      } disabled:opacity-40`}
    >
      {children}
    </button>
  );
}

export function WsStatusBadge({ status }: { status: RealtimeStatus }) {
  const map: Record<RealtimeStatus, { icon: ReactNode; label: string; cls: string }> = {
    live: {
      icon: <Wifi className="h-3.5 w-3.5" />,
      label: "Live",
      cls: "bg-[oklch(0.78_0.16_155/0.4)] text-[oklch(0.35_0.15_155)] dark:text-[oklch(0.85_0.14_155)]",
    },
    connecting: {
      icon: <Radio className="h-3.5 w-3.5 animate-pulse" />,
      label: "Syncing",
      cls: "bg-[oklch(0.82_0.16_65/0.4)] text-[oklch(0.45_0.18_60)] dark:text-[oklch(0.88_0.14_65)]",
    },
    offline: {
      icon: <WifiOff className="h-3.5 w-3.5" />,
      label: "Offline",
      cls: "bg-[oklch(0.85_0.16_15/0.4)] text-[oklch(0.45_0.22_15)] dark:text-[oklch(0.88_0.14_15)]",
    },
  };
  const { icon, label, cls } = map[status];
  return (
    <div
      className={`glass inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-semibold ${cls}`}
      title={`Realtime connection: ${label}`}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </div>
  );
}

export function priorityColor(p: Task["priority"]) {
  return p === "High"
    ? "oklch(0.68 0.22 15)"
    : p === "Medium"
      ? "oklch(0.78 0.16 65)"
      : "oklch(0.72 0.17 155)";
}

export function formatDate(d: string | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDue(d: string | null) {
  if (!d) return "No due date";
  const due = new Date(d);
  const now = new Date();
  const diff = Math.round((due.getTime() - now.getTime()) / 36e5);
  if (diff < 0) return "Overdue";
  if (diff < 24) return `Due in ${Math.max(1, diff)} hrs`;
  return `Due in ${Math.round(diff / 24)} day${diff >= 48 ? "s" : ""}`;
}

export function formatDuration(seconds: number) {
  if (!seconds || seconds < 0) return "0s";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}
