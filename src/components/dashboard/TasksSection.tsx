import { useEffect, useMemo, useState } from "react";
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  Clock,
  Flame,
  ArrowLeft,
  AlarmClock,
  Users,
  FileText,
  Activity,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { supabase } from "@/integrations/supabase/client";
import type { Task, RealtimeStatus, ActivityEvent } from "@/hooks/use-realtime-tasks";
import type { QuizAttemptRecord } from "@/lib/api/quiz";
import { EmptyState } from "@/components/ui/data-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import {
  StatCard,
  LegendRow,
  FilterSelect,
  PriorityBadge,
  StatusBadge,
  Pill,
  PageBtn,
  WsStatusBadge,
  formatDate,
} from "./types";

type Range = "week" | "month" | "year";

export function ProductivityCard({
  tasks,
  quizAttempts,
  streaks,
}: {
  tasks: Task[];
  quizAttempts: QuizAttemptRecord[];
  streaks: Set<string>;
}) {
  const [range, setRange] = useState<Range>("week");

  const data = useMemo(() => {
    const now = new Date();
    const scoreForDate = (datePrefix: string) => {
      const doneTasks = tasks.filter(
        (t) =>
          t.status === "Completed" &&
          (t.updated_at?.slice(0, datePrefix.length) === datePrefix ||
            t.due_date?.slice(0, datePrefix.length) === datePrefix),
      ).length;
      const quizzes = quizAttempts.filter(
        (q) => q.completed_at.slice(0, datePrefix.length) === datePrefix,
      ).length;
      const streakDays = Array.from(streaks).filter((d) => d.startsWith(datePrefix)).length;
      return doneTasks * 15 + quizzes * 20 + streakDays * 10;
    };

    if (range === "week") {
      return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(now);
        d.setDate(now.getDate() - (6 - i));
        const iso = d.toISOString().slice(0, 10);
        return {
          k: d.toLocaleDateString("en-US", { weekday: "short" }),
          v: scoreForDate(iso),
        };
      });
    }

    if (range === "month") {
      return Array.from({ length: 4 }, (_, w) => {
        let sum = 0;
        for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
          const d = new Date(now);
          d.setDate(now.getDate() - ((3 - w) * 7 + dayOffset));
          sum += scoreForDate(d.toISOString().slice(0, 10));
        }
        return { k: `W${w + 1}`, v: sum };
      });
    }

    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const yr = now.getFullYear();
    return months.map((m, idx) => {
      const prefix = `${yr}-${String(idx + 1).padStart(2, "0")}`;
      return { k: m, v: scoreForDate(prefix) };
    });
  }, [range, tasks, quizAttempts, streaks]);

  return (
    <div className="glass-strong rounded-3xl p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold">Productivity Trend</h3>
        <div className="glass flex rounded-xl p-0.5 text-xs">
          {(["week", "month", "year"] as Range[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-2.5 py-1 rounded-lg capitalize transition ${
                range === r ? "gradient-primary text-white" : "hover:bg-white/40"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <div className="h-48 w-full min-w-0">
        <ResponsiveContainer width="100%" height={192}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.62 0.22 295)" stopOpacity={0.55} />
                <stop offset="100%" stopColor="oklch(0.62 0.22 295)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="k" axisLine={false} tickLine={false} fontSize={11} />
            <YAxis axisLine={false} tickLine={false} fontSize={11} />
            <Tooltip
              contentStyle={{
                background: "rgba(255,255,255,0.9)",
                border: "none",
                borderRadius: 12,
                backdropFilter: "blur(10px)",
                color: "#1e1b4b",
              }}
            />
            <Area
              type="monotone"
              dataKey="v"
              name="Points"
              stroke="oklch(0.62 0.22 295)"
              strokeWidth={2.5}
              fill="url(#g1)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function FullTasksView({
  tasks,
  search,
  onToggle,
  onDelete,
  onUpdate,
  openAdd,
  setOpenAdd,
  userId,
  onCreated,
  back,
}: {
  tasks: Task[];
  search: string;
  onToggle: (t: Task) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Omit<Task, "id" | "user_id">>) => void;
  openAdd: boolean;
  setOpenAdd: (b: boolean) => void;
  userId: string;
  onCreated: () => void;
  back?: () => void;
}) {
  const filtered = tasks.filter(
    (t) =>
      !search ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.description ?? "").toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-4">
      {back && (
        <button
          onClick={back}
          className="glass inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/50"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </button>
      )}
      <TasksTable
        tasks={filtered}
        onToggle={onToggle}
        onDelete={onDelete}
        onUpdate={onUpdate}
        title="All Tasks"
        showFilters
        headerRight={
          <AddTaskDialog
            open={openAdd}
            setOpen={setOpenAdd}
            onCreated={onCreated}
            userId={userId}
          />
        }
      />
    </div>
  );
}

export function TasksTable({
  tasks,
  onToggle,
  onDelete,
  onUpdate,
  headerRight,
  title,
  showFilters,
}: {
  tasks: Task[];
  onToggle: (t: Task) => void;
  onDelete: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Omit<Task, "id" | "user_id">>) => void;
  headerRight?: React.ReactNode;
  title: string;
  showFilters?: boolean;
}) {
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);

  const filtered = tasks.filter(
    (t) =>
      (statusFilter === "all" || t.status === statusFilter) &&
      (priorityFilter === "all" || t.priority === priorityFilter) &&
      (categoryFilter === "all" || t.category === categoryFilter),
  );
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageTasks = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <div className="glass-strong rounded-3xl p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h3 className="text-base md:text-lg font-semibold flex-1 min-w-0 truncate">{title}</h3>
        {showFilters && (
          <div className="flex flex-wrap gap-2">
            <FilterSelect
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              placeholder="Status"
              options={["In Progress", "Pending", "Completed", "Overdue"]}
            />
            <FilterSelect
              value={priorityFilter}
              onChange={(v) => {
                setPriorityFilter(v);
                setPage(1);
              }}
              placeholder="Priority"
              options={["High", "Medium", "Low"]}
            />
            <FilterSelect
              value={categoryFilter}
              onChange={(v) => {
                setCategoryFilter(v);
                setPage(1);
              }}
              placeholder="Category"
              options={["Work", "Personal", "Health"]}
            />
          </div>
        )}
        {headerRight}
      </div>

      {/* Mobile card list */}
      <div className="flex flex-col gap-3 sm:hidden">
        {pageTasks.length === 0 && tasks.length === 0 && (
          <div className="py-4">
            <EmptyState title="No tasks yet" body="Add your first task to get started." />
          </div>
        )}
        {pageTasks.length === 0 && tasks.length > 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No tasks match your filters.
          </p>
        )}
        {pageTasks.map((t) => (
          <div key={t.id} className="glass task-card animate-float-up">
            <div className="flex items-start gap-3">
              <Checkbox
                checked={t.status === "Completed"}
                onCheckedChange={() => onToggle(t)}
                className="mt-0.5 shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p
                  className={`text-sm font-medium leading-snug ${
                    t.status === "Completed" ? "line-through text-muted-foreground" : ""
                  }`}
                >
                  {t.title}
                </p>
                {t.description && (
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                    {t.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => setEditTask(t)}
                  className="rounded-lg p-1.5 hover:bg-white/40 text-muted-foreground touch-target"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onDelete(t.id)}
                  className="rounded-lg p-1.5 hover:bg-red-100/50 text-muted-foreground hover:text-red-500 touch-target"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pl-7">
              <Pill text={t.category} />
              <PriorityBadge p={t.priority} />
              <StatusBadge s={t.status} />
              {t.is_daily && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[oklch(0.75_0.15_250/0.4)] text-[oklch(0.35_0.18_250)] px-2.5 py-0.5 text-[11px] font-semibold">
                  <AlarmClock className="h-3 w-3" />
                  Daily
                </span>
              )}
              {t.due_date && (
                <span className="text-[11px] text-muted-foreground">{formatDate(t.due_date)}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table */}
      <div className="hidden sm:block overflow-x-auto table-scroll">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="pb-3 pl-2">Task</th>
              <th className="pb-3">Category</th>
              <th className="pb-3">Priority</th>
              <th className="pb-3">Due Date</th>
              <th className="pb-3">Status</th>
              <th className="pb-3 pr-2"></th>
            </tr>
          </thead>
          <tbody>
            {pageTasks.map((t) => (
              <tr key={t.id} className="border-t border-white/30">
                <td className="py-3 pl-2">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={t.status === "Completed"}
                      onCheckedChange={() => onToggle(t)}
                    />
                    <div className="min-w-0">
                      <span
                        className={
                          t.status === "Completed" ? "line-through text-muted-foreground" : ""
                        }
                      >
                        {t.title}
                      </span>
                      {t.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1 max-w-[240px]">
                          {t.description}
                        </p>
                      )}
                      {t.is_daily && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[oklch(0.75_0.15_250/0.4)] text-[oklch(0.35_0.18_250)] px-2 py-0.5 text-[10px] font-semibold mt-0.5">
                          <AlarmClock className="h-2.5 w-2.5" />
                          Daily
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td>
                  <Pill text={t.category} />
                </td>
                <td>
                  <PriorityBadge p={t.priority} />
                </td>
                <td className="text-muted-foreground whitespace-nowrap">
                  {formatDate(t.due_date)}
                </td>
                <td>
                  <StatusBadge s={t.status} />
                </td>
                <td className="pr-2 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => setEditTask(t)}
                      className="rounded-lg p-2 hover:bg-white/40 text-muted-foreground hover:text-primary transition-colors"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => onDelete(t.id)}
                      className="rounded-lg p-2 hover:bg-red-100/50 text-muted-foreground hover:text-red-500 transition-colors"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {pageTasks.length === 0 && (
              <tr>
                <td colSpan={6} className="py-4 text-center">
                  {tasks.length === 0 ? (
                    <EmptyState title="No tasks yet" body="Add your first task to get started." />
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      No tasks match your filters.
                    </span>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {editTask && (
        <EditTaskDialog
          task={editTask}
          open={!!editTask}
          setOpen={(o) => {
            if (!o) setEditTask(null);
          }}
          onUpdated={(updates) => {
            onUpdate(editTask.id, updates);
            setEditTask(null);
          }}
        />
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-xs text-muted-foreground">
          {filtered.length === 0
            ? "No results"
            : `${(safePage - 1) * pageSize + 1}–${Math.min(safePage * pageSize, filtered.length)} of ${filtered.length}`}
        </span>
        <div className="flex items-center gap-1">
          <PageBtn disabled={safePage === 1} onClick={() => setPage(safePage - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </PageBtn>
          {Array.from({ length: totalPages }, (_, i) => (
            <PageBtn key={i} active={safePage === i + 1} onClick={() => setPage(i + 1)}>
              {i + 1}
            </PageBtn>
          ))}
          <PageBtn disabled={safePage === totalPages} onClick={() => setPage(safePage + 1)}>
            <ChevronRight className="h-4 w-4" />
          </PageBtn>
        </div>
      </div>
    </div>
  );
}

export function FullCalendarView({
  streaks,
  toggleStreak,
  tasks,
}: {
  streaks: Set<string>;
  toggleStreak: (d: string) => void;
  tasks: Task[];
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = new Date();
  const firstDow = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const monthLabel = month.toLocaleString("en-US", { month: "long", year: "numeric" });

  function keyFor(day: number) {
    const d = new Date(month.getFullYear(), month.getMonth(), day);
    return d.toISOString().slice(0, 10);
  }
  function tasksOn(day: number) {
    const k = keyFor(day);
    return tasks.filter((t) => t.due_date === k);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="glass-strong rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
          <h3 className="text-xl font-semibold">{monthLabel}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
              className="glass rounded-lg p-2 hover:bg-white/50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setMonth(new Date(today.getFullYear(), today.getMonth(), 1))}
              className="glass rounded-lg px-3 py-2 text-sm hover:bg-white/50"
            >
              Today
            </button>
            <button
              onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
              className="glass rounded-lg p-2 hover:bg-white/50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center text-xs text-muted-foreground">
          {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
            <div key={d} className="py-1 font-medium">
              {d}
            </div>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2 text-sm">
          {cells.map((c, i) => {
            if (!c) return <div key={i} className="h-16 sm:h-20" />;
            const k = keyFor(c);
            const isToday =
              c === today.getDate() &&
              month.getMonth() === today.getMonth() &&
              month.getFullYear() === today.getFullYear();
            const onStreak = streaks.has(k);
            const has = tasksOn(c).length;
            return (
              <button
                key={i}
                onClick={() => toggleStreak(k)}
                className={`relative h-16 sm:h-20 rounded-2xl p-1.5 sm:p-2 text-left transition ${
                  onStreak
                    ? "gradient-coral text-white shadow-md"
                    : isToday
                      ? "gradient-primary text-white"
                      : "glass hover:bg-white/50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs sm:text-sm">{c}</span>
                  {onStreak && <Flame className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
                </div>
                {has > 0 && (
                  <span
                    className={`mt-1 inline-block rounded-full px-1.5 py-0.5 text-[9px] sm:text-[10px] ${
                      onStreak || isToday ? "bg-white/30" : "bg-white/60 dark:bg-white/20"
                    }`}
                  >
                    {has} task{has > 1 ? "s" : ""}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Tip: click any day to toggle a 🔥 streak mark.
        </p>
      </div>

      <div className="space-y-6">
        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-3 text-lg font-semibold flex items-center gap-2">
            <Flame className="h-5 w-5 text-[oklch(0.68_0.22_25)]" /> Streak summary
          </h3>
          <p className="text-3xl font-bold">
            {streaks.size}{" "}
            <span className="text-sm font-normal text-muted-foreground">total days marked</span>
          </p>
        </div>
        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-3 text-lg font-semibold">Legend</h3>
          <div className="space-y-2 text-sm">
            <LegendRow color="oklch(0.7 0.2 320)" label="Today" value="" />
            <LegendRow color="oklch(0.7 0.22 25)" label="Streak day" value="" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CategoriesView({ tasks }: { tasks: Task[] }) {
  const cats = ["Work", "Personal", "Health"];
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {cats.map((c) => {
        const list = tasks.filter((t) => t.category === c);
        const done = list.filter((t) => t.status === "Completed").length;
        return (
          <div key={c} className="glass-strong rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">{c}</h3>
              <Pill text={`${list.length} tasks`} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">{done} completed</p>
            <div className="mt-4 space-y-2">
              {list.slice(0, 6).map((t) => (
                <div
                  key={t.id}
                  className="glass flex items-center justify-between rounded-2xl p-3 text-sm"
                >
                  <span
                    className={
                      t.status === "Completed" ? "line-through text-muted-foreground truncate" : "truncate"
                    }
                  >
                    {t.title}
                  </span>
                  <PriorityBadge p={t.priority} />
                </div>
              ))}
              {list.length === 0 && (
                <p className="text-sm text-muted-foreground">No tasks in this category.</p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function TeamsView({ userId }: { userId: string }) {
  type TeamTask = { id: string; title: string; assignee: string; done: boolean };
  type Team = { id: string; name: string; members: string[]; tasks: TeamTask[] };
  const key = `taskflow.teams.${userId}`;
  const [teams, setTeams] = useState<Team[]>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as Team[]) : [];
    } catch {
      return [];
    }
  });
  const [newTeam, setNewTeam] = useState("");
  const [taskModalTeam, setTaskModalTeam] = useState<Team | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskAssignee, setTaskAssignee] = useState("You");

  useEffect(() => {
    if (!userId) return;
    supabase
      .from("teams")
      .select("list")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.list && Array.isArray(data.list) && (data.list as Team[]).length > 0) {
          setTeams(data.list as Team[]);
          localStorage.setItem(key, JSON.stringify(data.list));
        }
      });
  }, [userId, key]);

  function save(next: Team[]) {
    setTeams(next);
    localStorage.setItem(key, JSON.stringify(next));
    supabase
      .from("teams")
      .upsert({ user_id: userId, list: next }, { onConflict: "user_id" })
      .then(() => {});
  }

  function addTeam() {
    if (!newTeam.trim()) return;
    save([
      ...teams,
      { id: crypto.randomUUID(), name: newTeam.trim(), members: ["You"], tasks: [] },
    ]);
    setNewTeam("");
    toast.success("Team created");
  }

  function submitTeamTask() {
    if (!taskModalTeam || !taskTitle.trim()) return;
    save(
      teams.map((t) =>
        t.id === taskModalTeam.id
          ? {
              ...t,
              tasks: [
                ...t.tasks,
                {
                  id: crypto.randomUUID(),
                  title: taskTitle.trim(),
                  assignee: taskAssignee.trim() || "You",
                  done: false,
                },
              ],
            }
          : t,
      ),
    );
    setTaskTitle("");
    setTaskModalTeam(null);
    toast.success("Team task added");
  }

  function toggle(team: Team, task: TeamTask) {
    save(
      teams.map((t) =>
        t.id === team.id
          ? { ...t, tasks: t.tasks.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x)) }
          : t,
      ),
    );
  }

  return (
    <div className="space-y-6">
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-3 text-lg font-semibold">Create a team</h3>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            className="glass-soft"
            placeholder="Team name"
            value={newTeam}
            onChange={(e) => setNewTeam(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTeam()}
          />
          <Button onClick={addTeam} className="gradient-primary text-white">
            <Users className="mr-1 h-4 w-4" />
            Create
          </Button>
        </div>
      </div>

      {teams.length === 0 ? (
        <div className="glass-strong rounded-3xl p-10 text-center">
          <Users className="mx-auto h-10 w-10 text-primary mb-2" />
          <p className="font-semibold">No teams yet</p>
          <p className="text-xs text-muted-foreground mt-1">
            Create a team above to organize shared tasks.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {teams.map((team, i) => (
            <div
              key={team.id}
              className="glass-strong rounded-3xl p-6 animate-float-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">{team.name}</h3>
                  <p className="text-xs text-muted-foreground">{team.members.length} members</p>
                </div>
                <div className="flex -space-x-2">
                  {team.members.slice(0, 4).map((m, idx) => (
                    <div
                      key={idx}
                      className="flex h-8 w-8 items-center justify-center rounded-full gradient-coral text-xs font-bold text-white ring-2 ring-white/60"
                    >
                      {m[0]}
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-4 space-y-2">
                {team.tasks.map((t) => (
                  <div key={t.id} className="glass flex items-center gap-3 rounded-2xl p-3">
                    <Checkbox checked={t.done} onCheckedChange={() => toggle(team, t)} />
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          t.done ? "line-through text-muted-foreground" : ""
                        }`}
                      >
                        {t.title}
                      </p>
                      <p className="text-xs text-muted-foreground">Assigned to {t.assignee}</p>
                    </div>
                  </div>
                ))}
                {team.tasks.length === 0 && (
                  <p className="text-sm text-muted-foreground">No team tasks yet.</p>
                )}
              </div>
              <Button
                onClick={() => {
                  setTaskModalTeam(team);
                  setTaskAssignee(team.members[0] ?? "You");
                }}
                variant="outline"
                className="mt-4 w-full glass-soft border-none"
              >
                <Plus className="mr-1 h-4 w-4" />
                Add team task
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!taskModalTeam} onOpenChange={(o) => !o && setTaskModalTeam(null)}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Team Task</DialogTitle>
            <DialogDescription>Assign a task in {taskModalTeam?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>Task title</Label>
              <Input
                className="glass-soft mt-1"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="e.g. Review PR #42"
              />
            </div>
            <div>
              <Label>Assignee</Label>
              <Input
                className="glass-soft mt-1"
                value={taskAssignee}
                onChange={(e) => setTaskAssignee(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setTaskModalTeam(null)}
              className="glass-soft border-none"
            >
              Cancel
            </Button>
            <Button onClick={submitTeamTask} className="gradient-primary text-white">
              Add Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function StatisticsView({
  completed,
  inProgress,
  pending,
  overdue,
  currentStreak,
  streaks,
  tasks,
  quizAttempts,
}: {
  completed: number;
  inProgress: number;
  pending: number;
  overdue: number;
  currentStreak: number;
  streaks: Set<string>;
  tasks: Task[];
  quizAttempts: QuizAttemptRecord[];
}) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="Completed"
          value={completed}
          sub=""
          tone="success"
          icon={<CheckSquare className="h-5 w-5" />}
        />
        <StatCard
          label="In Progress"
          value={inProgress}
          sub=""
          tone="info"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Pending"
          value={pending}
          sub=""
          tone="warning"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Overdue"
          value={overdue}
          sub=""
          tone="coral"
          icon={<Clock className="h-5 w-5" />}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <ProductivityCard tasks={tasks} quizAttempts={quizAttempts} streaks={streaks} />
        <div className="glass-strong rounded-3xl p-6">
          <h3 className="mb-3 text-lg font-semibold flex items-center gap-2">
            <Flame className="h-5 w-5 text-[oklch(0.68_0.22_25)]" /> Streak
          </h3>
          <p className="text-4xl font-bold">
            {currentStreak}{" "}
            <span className="text-base font-normal text-muted-foreground">
              day{currentStreak === 1 ? "" : "s"} in a row
            </span>
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {streaks.size} total days marked overall.
          </p>
        </div>
      </div>
    </div>
  );
}

export function FullScheduleView({
  schedule,
  back,
}: {
  schedule: { title: string; time: string; color: string }[];
  back: () => void;
}) {
  return (
    <div className="space-y-4">
      <button
        onClick={back}
        className="glass inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-white/50"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Dashboard
      </button>
      <div className="glass-strong rounded-3xl p-6">
        <h3 className="mb-4 text-lg font-semibold">Today's full schedule</h3>
        {schedule.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No tasks scheduled for today. Mark tasks as Daily or set today's due date.
          </p>
        ) : (
          <div className="space-y-3">
            {schedule.map((s, idx) => (
              <div key={idx} className="glass flex items-center gap-3 rounded-2xl p-4">
                <span className="h-3 w-3 rounded-full shrink-0" style={{ background: s.color }} />
                <span className="flex-1 text-sm font-medium">{s.title}</span>
                <span className="text-xs text-muted-foreground">{s.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function CalendarCard({
  streaks,
  toggleStreak,
}: {
  streaks: Set<string>;
  toggleStreak: (d: string) => void;
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const today = new Date();
  const firstDow = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  const monthLabel = month.toLocaleString("en-US", { month: "long", year: "numeric" });

  return (
    <div className="glass-strong rounded-3xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold">Calendar</h3>
        <div className="flex items-center gap-2 text-sm">
          <button
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            className="rounded-lg p-1 hover:bg-white/50"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="font-medium">{monthLabel}</span>
          <button
            onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            className="rounded-lg p-1 hover:bg-white/50"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"].map((d) => (
          <div key={d} className="py-1 font-medium">
            {d}
          </div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1 text-center text-sm">
        {cells.map((c, i) => {
          if (!c) return <div key={i} className="h-8" />;
          const k = new Date(month.getFullYear(), month.getMonth(), c).toISOString().slice(0, 10);
          const isToday =
            c === today.getDate() &&
            month.getMonth() === today.getMonth() &&
            month.getFullYear() === today.getFullYear();
          const onStreak = streaks.has(k);
          return (
            <button
              key={i}
              onClick={() => toggleStreak(k)}
              className={`relative flex h-8 items-center justify-center rounded-lg transition ${
                onStreak
                  ? "gradient-coral text-white font-semibold"
                  : isToday
                    ? "gradient-primary text-white font-semibold"
                    : "hover:bg-white/40"
              }`}
            >
              {c}
              {onStreak && <Flame className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5" />}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Tap a date to toggle a streak 🔥</p>
    </div>
  );
}

function TaskFormFields({
  title,
  setTitle,
  description,
  setDescription,
  category,
  setCategory,
  priority,
  setPriority,
  status,
  setStatus,
  dueDate,
  setDueDate,
  isDaily,
  setIsDaily,
}: {
  title: string;
  setTitle: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  priority: string;
  setPriority: (v: string) => void;
  status: string;
  setStatus: (v: string) => void;
  dueDate: string;
  setDueDate: (v: string) => void;
  isDaily: boolean;
  setIsDaily: (v: boolean) => void;
}) {
  return (
    <div className="space-y-4 py-2">
      <div>
        <Label>Title</Label>
        <Input
          className="glass-soft mt-1"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title"
        />
      </div>
      <div>
        <Label className="flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5" />
          Description
        </Label>
        <textarea
          className="glass-soft mt-1 w-full rounded-xl border border-white/30 bg-white/25 px-3 py-2 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional task description..."
        />
      </div>
      <div className="glass flex items-center justify-between rounded-2xl px-4 py-3">
        <div>
          <p className="text-sm font-medium">Daily Task</p>
          <p className="text-xs text-muted-foreground">Repeats every day until deleted</p>
        </div>
        <Checkbox checked={isDaily} onCheckedChange={(v) => setIsDaily(!!v)} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="glass-soft mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["Work", "Personal", "Health"].map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Priority</Label>
          <Select value={priority} onValueChange={setPriority}>
            <SelectTrigger className="glass-soft mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["High", "Medium", "Low"].map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="glass-soft mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["Pending", "In Progress", "Completed", "Overdue"].map((o) => (
                <SelectItem key={o} value={o}>
                  {o}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label>Due date</Label>
          <Input
            type="date"
            className="glass-soft mt-1"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

export function AddTaskDialog({
  open,
  setOpen,
  onCreated,
  userId,
}: {
  open: boolean;
  setOpen: (b: boolean) => void;
  onCreated: () => void;
  userId: string;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Work");
  const [priority, setPriority] = useState("Medium");
  const [status, setStatus] = useState("Pending");
  const [dueDate, setDueDate] = useState("");
  const [isDaily, setIsDaily] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!title.trim()) {
      toast.error("Please enter a task title");
      return;
    }
    if (!userId) return;
    setBusy(true);
    const { error } = await supabase.from("tasks").insert({
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority,
      status,
      due_date: dueDate || null,
      user_id: userId,
      is_daily: isDaily,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(
      isDaily ? "Daily task added — it will appear every day until deleted" : "Task added",
    );
    setTitle("");
    setDescription("");
    setDueDate("");
    setIsDaily(false);
    setOpen(false);
    onCreated();
  }
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gradient-primary text-white">
          <Plus className="h-4 w-4 mr-1" /> Add Task
        </Button>
      </DialogTrigger>
      <DialogContent className="glass-strong border-white/40 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
          <DialogDescription>Fill in the details to create a new task.</DialogDescription>
        </DialogHeader>
        <TaskFormFields
          title={title}
          setTitle={setTitle}
          description={description}
          setDescription={setDescription}
          category={category}
          setCategory={setCategory}
          priority={priority}
          setPriority={setPriority}
          status={status}
          setStatus={setStatus}
          dueDate={dueDate}
          setDueDate={setDueDate}
          isDaily={isDaily}
          setIsDaily={setIsDaily}
        />
        <DialogFooter>
          <Button onClick={submit} disabled={busy} className="gradient-primary text-white">
            {busy ? "Saving..." : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EditTaskDialog({
  task,
  open,
  setOpen,
  onUpdated,
}: {
  task: Task;
  open: boolean;
  setOpen: (b: boolean) => void;
  onUpdated: (updates: Partial<Omit<Task, "id" | "user_id">>) => void;
}) {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [category, setCategory] = useState(task.category);
  const [priority, setPriority] = useState<string>(task.priority);
  const [status, setStatus] = useState<string>(task.status);
  const [dueDate, setDueDate] = useState(task.due_date ?? "");
  const [isDaily, setIsDaily] = useState(task.is_daily ?? false);
  const [busy, setBusy] = useState(false);

  function submit() {
    if (!title.trim()) {
      toast.error("Task title is required");
      return;
    }
    setBusy(true);
    onUpdated({
      title: title.trim(),
      description: description.trim() || null,
      category,
      priority: priority as Task["priority"],
      status: status as Task["status"],
      due_date: dueDate || null,
      is_daily: isDaily,
    });
    setBusy(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="glass-strong border-white/40 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Task</DialogTitle>
          <DialogDescription>Update the task details below.</DialogDescription>
        </DialogHeader>
        <TaskFormFields
          title={title}
          setTitle={setTitle}
          description={description}
          setDescription={setDescription}
          category={category}
          setCategory={setCategory}
          priority={priority}
          setPriority={setPriority}
          status={status}
          setStatus={setStatus}
          dueDate={dueDate}
          setDueDate={setDueDate}
          isDaily={isDaily}
          setIsDaily={setIsDaily}
        />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            className="glass-soft border-none"
          >
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy} className="gradient-primary text-white">
            {busy ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ActivityFeed({
  activity,
  wsStatus,
}: {
  activity: ActivityEvent[];
  wsStatus: RealtimeStatus;
}) {
  const kindStyle: Record<ActivityEvent["kind"], { dot: string; label: string }> = {
    INSERT: { dot: "bg-[oklch(0.72_0.17_155)]", label: "Added" },
    UPDATE: { dot: "bg-[oklch(0.65_0.18_250)]", label: "Updated" },
    DELETE: { dot: "bg-[oklch(0.68_0.22_15)]", label: "Deleted" },
  };
  return (
    <div className="glass-strong rounded-3xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" /> Live Activity
        </h3>
        <WsStatusBadge status={wsStatus} />
      </div>
      {activity.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No changes yet. Create or edit a task to see live updates.
        </p>
      ) : (
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {activity.map((e) => (
            <div
              key={e.id}
              className="glass flex items-start gap-2.5 rounded-xl p-2.5 animate-float-up"
            >
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${kindStyle[e.kind].dot}`} />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium truncate">{e.title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {kindStyle[e.kind].label} ·{" "}
                  {e.at.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
