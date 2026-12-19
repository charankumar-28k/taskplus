import { useMemo } from "react";
import {
  CheckSquare,
  Clock,
  Flame,
  Brain,
  Trophy,
  Rocket,
  Sparkles,
  ArrowRight,
  History,
} from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import type { Task, RealtimeStatus, ActivityEvent } from "@/hooks/use-realtime-tasks";
import type { QuizAttemptRecord } from "@/lib/api/quiz";
import {
  StatCard,
  LegendRow,
  PriorityBadge,
  priorityColor,
  formatDue,
  type Section,
} from "./types";
import {
  TasksTable,
  AddTaskDialog,
  CalendarCard,
  ActivityFeed,
  ProductivityCard,
} from "./TasksSection";

export function DashboardOverview(props: {
  tasks: Task[];
  search: string;
  total: number;
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  pct: (n: number) => string;
  currentStreak: number;
  streaks: Set<string>;
  toggleStreak: (d: string) => void;
  schedule: { title: string; time: string; color: string }[];
  openAdd: boolean;
  setOpenAdd: (b: boolean) => void;
  userId: string;
  onCreated: () => void;
  onToggle: (t: Task) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Omit<Task, "id" | "user_id">>) => void;
  onViewAllTasks: () => void;
  onViewSchedule: () => void;
  onNavigate: (s: Section) => void;
  wsStatus: RealtimeStatus;
  activity: ActivityEvent[];
  quizAttempts: QuizAttemptRecord[];
  achievementsEarned: number;
  achievementsTotal: number;
  projectsShipped: number;
}) {
  const {
    tasks,
    search,
    total,
    completed,
    inProgress,
    pending,
    overdue,
    pct,
    currentStreak,
    streaks,
    toggleStreak,
    schedule,
    openAdd,
    setOpenAdd,
    userId,
    onCreated,
    onToggle,
    onDelete,
    onUpdate,
    onViewAllTasks,
    onViewSchedule,
    onNavigate,
    wsStatus,
    activity,
    quizAttempts,
    achievementsEarned,
    achievementsTotal,
    projectsShipped,
  } = props;

  const pieData = [
    { name: "Completed", value: completed, color: "oklch(0.72 0.17 155)" },
    { name: "In Progress", value: inProgress, color: "oklch(0.65 0.18 250)" },
    { name: "Pending", value: pending, color: "oklch(0.78 0.16 65)" },
    { name: "Overdue", value: overdue, color: "oklch(0.68 0.22 15)" },
  ].filter((d) => d.value > 0);

  const upcoming = tasks.filter((t) => t.status !== "Completed").slice(0, 3);
  const filtered = useMemo(
    () =>
      tasks.filter(
        (t) =>
          !search ||
          t.title.toLowerCase().includes(search.toLowerCase()) ||
          (t.description ?? "").toLowerCase().includes(search.toLowerCase()),
      ),
    [tasks, search],
  );

  const avgQuizPct = useMemo(() => {
    if (quizAttempts.length === 0) return 0;
    return Math.round(
      quizAttempts.reduce((s, a) => s + a.percentage, 0) / quizAttempts.length,
    );
  }, [quizAttempts]);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="space-y-6 min-w-0">
        {/* Top metrics */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            label="Total Tasks"
            value={total}
            sub={`${completed} done`}
            tone="primary"
            icon={<CheckSquare className="h-5 w-5" />}
          />
          <StatCard
            label="Active"
            value={inProgress}
            sub={`${pct(inProgress)}%`}
            tone="info"
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            label="Streak"
            value={currentStreak}
            sub={currentStreak === 1 ? "day" : "days"}
            tone="coral"
            icon={<Flame className="h-5 w-5" />}
          />
          <StatCard
            label="Quiz Avg"
            value={`${avgQuizPct}%`}
            sub={`${quizAttempts.length} taken`}
            tone="success"
            icon={<Brain className="h-5 w-5" />}
          />
          <StatCard
            label="Badges"
            value={`${achievementsEarned}/${achievementsTotal}`}
            sub={`${projectsShipped} shipped`}
            tone="warning"
            icon={<Trophy className="h-5 w-5" />}
          />
        </div>

        {/* Quick Launchers across the platform */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Take Daily Quiz",
              sub: "Java, Aptitude, GK, AI",
              icon: Brain,
              section: "quiz" as Section,
              cls: "gradient-primary text-white",
            },
            {
              title: "My Portfolio",
              sub: `${projectsShipped} projects shipped`,
              icon: Rocket,
              section: "portfolio" as Section,
              cls: "glass-strong hover:bg-white/60",
            },
            {
              title: "Quiz History",
              sub: `${quizAttempts.length} completed`,
              icon: History,
              section: "quiz-history" as Section,
              cls: "glass-strong hover:bg-white/60",
            },
            {
              title: "AI Assistant",
              sub: "Mentor & analysis",
              icon: Sparkles,
              section: "ai-assistant" as Section,
              cls: "glass-strong hover:bg-white/60",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.section}
                onClick={() => onNavigate(card.section)}
                className={`rounded-3xl p-4 text-left transition hover:-translate-y-0.5 flex items-center justify-between gap-3 ${card.cls}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{card.title}</p>
                    <p className="text-[11px] opacity-80 truncate">{card.sub}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 opacity-75" />
              </button>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-strong rounded-3xl p-6">
            <h3 className="mb-4 text-lg font-semibold">Tasks Overview</h3>
            <div className="flex items-center gap-4">
              <div className="h-44 w-44 shrink-0" style={{ minWidth: 0, minHeight: 0 }}>
                <ResponsiveContainer width={176} height={176}>
                  <PieChart>
                    <Pie
                      data={
                        pieData.length
                          ? pieData
                          : [{ name: "Empty", value: 1, color: "oklch(0.9 0.02 280)" }]
                      }
                      innerRadius={45}
                      outerRadius={75}
                      dataKey="value"
                      stroke="none"
                    >
                      {(pieData.length ? pieData : [{ color: "oklch(0.9 0.02 280)" }]).map(
                        (e, i) => (
                          <Cell key={i} fill={e.color} />
                        ),
                      )}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2.5 text-sm min-w-0">
                <LegendRow
                  color="oklch(0.72 0.17 155)"
                  label="Completed"
                  value={`${completed} (${pct(completed)}%)`}
                />
                <LegendRow
                  color="oklch(0.65 0.18 250)"
                  label="In Progress"
                  value={`${inProgress} (${pct(inProgress)}%)`}
                />
                <LegendRow
                  color="oklch(0.78 0.16 65)"
                  label="Pending"
                  value={`${pending} (${pct(pending)}%)`}
                />
                <LegendRow
                  color="oklch(0.68 0.22 15)"
                  label="Overdue"
                  value={`${overdue} (${pct(overdue)}%)`}
                />
              </div>
            </div>
          </div>

          <div className="glass-strong rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Upcoming Tasks</h3>
              <button
                onClick={onViewAllTasks}
                className="text-sm font-medium text-primary hover:underline"
              >
                View All
              </button>
            </div>
            <div className="space-y-3">
              {upcoming.length === 0 && (
                <p className="text-sm text-muted-foreground">No upcoming tasks.</p>
              )}
              {upcoming.map((t) => (
                <div key={t.id} className="glass flex items-center gap-3 rounded-2xl p-3">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ background: priorityColor(t.priority) }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDue(t.due_date)}</p>
                  </div>
                  <PriorityBadge p={t.priority} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <TasksTable
          tasks={filtered}
          onToggle={onToggle}
          onDelete={onDelete}
          onUpdate={onUpdate}
          headerRight={
            <AddTaskDialog
              open={openAdd}
              setOpen={setOpenAdd}
              onCreated={onCreated}
              userId={userId}
            />
          }
          showFilters
          title="All Tasks"
        />
      </div>

      <aside className="space-y-6">
        <CalendarCard streaks={streaks} toggleStreak={toggleStreak} />

        <div className="glass-strong rounded-3xl p-6">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold">Today's Schedule</h3>
            <button onClick={onViewSchedule} className="text-sm text-primary hover:underline">
              View All
            </button>
          </div>
          <div className="space-y-3">
            {schedule.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No tasks due today. Add a daily task or set today's due date!
              </p>
            ) : (
              schedule.slice(0, 4).map((s, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
                  <span className="flex-1 text-sm font-medium truncate">{s.title}</span>
                  <span className="text-xs text-muted-foreground shrink-0">{s.time}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <ActivityFeed activity={activity} wsStatus={wsStatus} />
        <ProductivityCard tasks={tasks} quizAttempts={quizAttempts} streaks={streaks} />
      </aside>
    </div>
  );
}
