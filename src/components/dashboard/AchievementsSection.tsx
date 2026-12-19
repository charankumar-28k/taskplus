import { useState } from "react";
import {
  Trophy,
  CheckSquare,
  Rocket,
  Star,
  Award,
  Flame,
  Layers,
  Calendar as CalIcon,
  Zap,
  Brain,
  Code2,
  Lock,
  CheckCircle2,
} from "lucide-react";
import type { AchievementStatus } from "@/lib/api/portfolio";
import { StatCard } from "./types";

const ICON_MAP: Record<string, any> = {
  first_task: CheckSquare,
  tasks_5: Rocket,
  tasks_10: Trophy,
  tasks_25: Star,
  tasks_50: Award,
  all_cats: Layers,
  daily_task: CalIcon,
  high_prio_5: Zap,
  streak_3: Flame,
  streak_7: Flame,
  streak_30: Flame,
  quiz_first: Brain,
  quiz_5: Brain,
  quiz_perfect: Trophy,
  skill_builder: Code2,
  project_shipper: Rocket,
};

export function AchievementsSection({
  achievements,
  compact = false,
  onOpenFull,
}: {
  achievements: AchievementStatus[];
  compact?: boolean;
  onOpenFull?: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<"all" | "unlocked" | "locked">("all");
  const [catFilter, setCatFilter] = useState<string>("All");

  const earnedCount = achievements.filter((a) => a.earned).length;
  const pct = achievements.length ? Math.round((earnedCount / achievements.length) * 100) : 0;

  const filtered = achievements.filter((a) => {
    const matchStatus =
      statusFilter === "all" ||
      (statusFilter === "unlocked" && a.earned) ||
      (statusFilter === "locked" && !a.earned);
    const matchCat = catFilter === "All" || a.category === catFilter;
    return matchStatus && matchCat;
  });

  const shown = compact ? filtered.slice(0, 6) : filtered;

  return (
    <div className="space-y-6">
      {!compact && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <StatCard
            label="Unlocked"
            value={earnedCount}
            sub={`of ${achievements.length} badges`}
            tone="success"
            icon={<Trophy className="h-5 w-5" />}
          />
          <StatCard
            label="Completion"
            value={`${pct}%`}
            sub="overall progress"
            tone="primary"
            icon={<Award className="h-5 w-5" />}
          />
          <StatCard
            label="Remaining"
            value={achievements.length - earnedCount}
            sub="to unlock"
            tone="warning"
            icon={<Lock className="h-5 w-5" />}
          />
        </div>
      )}

      <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Trophy className="h-5 w-5 text-primary" /> Achievements ({earnedCount}/
              {achievements.length})
            </h3>
            <p className="text-xs text-muted-foreground">
              Badges unlock automatically from real tasks, streaks, quizzes, and projects.
            </p>
          </div>
          {compact && onOpenFull && (
            <button
              onClick={onOpenFull}
              className="glass rounded-full px-3 py-1.5 text-xs font-medium text-primary hover:bg-white/50"
            >
              View All Badges
            </button>
          )}
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(["all", "unlocked", "locked"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                    statusFilter === s
                      ? "gradient-primary text-white"
                      : "glass hover:bg-white/50 text-muted-foreground"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["All", "Tasks", "Streaks", "Quizzes", "Portfolio"].map((c) => (
                <button
                  key={c}
                  onClick={() => setCatFilter(c)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    catFilter === c
                      ? "gradient-coral text-white"
                      : "glass hover:bg-white/50 text-muted-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((a) => {
            const Icon = ICON_MAP[a.id] ?? Trophy;
            const progressPct = Math.min(100, Math.round((a.current / Math.max(1, a.target)) * 100));
            return (
              <div
                key={a.id}
                className={`glass rounded-2xl p-4 space-y-3 transition ${
                  a.earned ? "ring-1 ring-white/50" : "opacity-80"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${
                      a.earned ? "" : "grayscale opacity-60"
                    }`}
                    style={{ background: a.earned ? a.color : "oklch(0.6 0.02 280)" }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-sm font-bold truncate">{a.name}</p>
                      {a.earned ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[oklch(0.65_0.18_155)]" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{a.desc}</p>
                    <p className="text-[11px] font-medium text-primary mt-1">
                      Condition: {a.condition}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>{a.earned ? "Unlocked" : "Progress"}</span>
                    <span>
                      {a.current} / {a.target}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/30 overflow-hidden">
                    <div
                      className="h-full gradient-primary rounded-full transition-all"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
