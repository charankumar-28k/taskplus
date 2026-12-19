import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Home, Briefcase, Brain, UserPlus, Menu } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useRealtimeTasks, type Task } from "@/hooks/use-realtime-tasks";
import { markOverdueTasks } from "@/lib/api/tasks.functions";
import { DashboardSkeleton, ErrorState } from "@/components/ui/data-states";
import {
  fetchPortfolioProfile,
  fetchSkills,
  fetchProjects,
  fetchExperiences,
  evaluateAchievementsList,
  syncUnlockedAchievements,
  type PortfolioProfile,
  type SkillItem,
  type ProjectItem,
  type ExperienceItem,
} from "@/lib/api/portfolio";
import { fetchQuizAttempts, type QuizAttemptRecord } from "@/lib/api/quiz";
import {
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  clearReadNotifications,
  subscribeNotifications,
  ensureDailyReminders,
  type AppNotification,
} from "@/lib/api/notifications";
import {
  fetchUserSettings,
  updateUserSettings,
  DEFAULT_USER_SETTINGS,
  type UserSettingsData,
} from "@/lib/api/settings";
import { fetchFriendRequests, pingPresence } from "@/lib/api/friends";
import { GlobalHeader } from "./GlobalHeader";
import { GlobalSidebar } from "./GlobalSidebar";
import { DashboardOverview } from "./DashboardOverview";
import {
  FullTasksView,
  FullCalendarView,
  CategoriesView,
  TeamsView,
  StatisticsView,
  FullScheduleView,
} from "./TasksSection";
import { PortfolioView } from "./PortfolioView";
import { SkillsSection } from "./SkillsSection";
import { ProjectsSection } from "./ProjectsSection";
import { ExperienceSection } from "./ExperienceSection";
import { AchievementsSection } from "./AchievementsSection";
import { QuizView, type QuizLaunchPreset } from "./QuizView";
import { QuizHistoryView } from "./QuizHistoryView";
import { FriendsView } from "./FriendsView";
import { NotificationsView } from "./NotificationsView";
import { SettingsView } from "./SettingsView";
import { AiAssistantView } from "./AiAssistantView";
import type { Section, GlobalSearchHit } from "./types";

const VALID_SECTIONS: Section[] = [
  "dashboard",
  "portfolio",
  "quiz",
  "quiz-history",
  "friends",
  "achievements",
  "skills",
  "projects",
  "experience",
  "settings",
  "notifications",
  "ai-assistant",
  "tasks",
  "calendar",
  "categories",
  "teams",
  "statistics",
  "tasks-all",
  "schedule-all",
];

function getInitialSection(): Section {
  if (typeof window === "undefined") return "dashboard";
  const sp = new URLSearchParams(window.location.search).get("section");
  if (sp && VALID_SECTIONS.includes(sp as Section)) return sp as Section;
  return "dashboard";
}

export default function Dashboard() {
  const { user, role, signOut, updatePassword } = useAuth();
  const navigate = useNavigate();
  const userId = user?.id ?? "";

  const {
    tasks,
    isLoading,
    isError,
    fetchError,
    wsStatus,
    activity,
    reload: loadTasks,
    editTask,
    toggleTask,
    removeTask,
  } = useRealtimeTasks(user?.id);

  const [section, setSectionState] = useState<Section>(getInitialSection);
  const [navOpen, setNavOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );
  const [search, setSearch] = useState("");
  const [openAdd, setOpenAdd] = useState(false);

  const [profile, setProfile] = useState<PortfolioProfile>(() => ({
    id: userId,
    username: "",
    display_name: user?.display_name ?? user?.email?.split("@")[0] ?? "Learner",
    avatar_url: "",
    headline: "",
    bio: "",
    location: "",
    website: "",
    github: "",
    linkedin: "",
  }));
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptRecord[]>([]);
  const [streaks, setStreaks] = useState<Set<string>>(new Set());
  const [unlockedMap, setUnlockedMap] = useState<Record<string, string>>({});
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);
  const [settings, setSettings] = useState<UserSettingsData>(DEFAULT_USER_SETTINGS);
  const [quizLaunchPreset, setQuizLaunchPreset] = useState<QuizLaunchPreset | null>(null);

  const setSection = useCallback((next: Section) => {
    setSectionState(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("section", next);
      window.history.replaceState({}, "", url.toString());
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  // Apply dark/light theme class
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    try {
      localStorage.setItem("taskflow.theme", settings.theme);
    } catch {}
  }, [settings.theme]);

  // Initial theme hydration from localStorage before DB settings resolve
  useEffect(() => {
    try {
      const cached = localStorage.getItem("taskflow.theme");
      if (cached === "dark") {
        setSettings((s) => ({ ...s, theme: "dark" }));
      }
    } catch {}
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!userId) return;
    const list = await fetchNotifications(userId);
    setNotifications(list);
  }, [userId]);

  // Mark overdue tasks & load all user workspace data
  useEffect(() => {
    if (!userId) return;
    const fallbackName = user?.display_name ?? user?.email?.split("@")[0] ?? "Learner";

    markOverdueTasks({ data: { userId } }).catch(() => {});
    pingPresence(userId).catch(() => {});

    Promise.all([
      fetchPortfolioProfile(userId, fallbackName),
      fetchSkills(userId),
      fetchProjects(userId),
      fetchExperiences(userId),
      fetchQuizAttempts(userId),
      fetchUserSettings(userId),
      fetchNotifications(userId),
      fetchFriendRequests(userId),
      supabase.from("streaks").select("days").eq("user_id", userId).maybeSingle(),
    ]).then(([prof, sk, pr, ex, qz, stg, notifs, reqs, strk]) => {
      setProfile(prof);
      setSkills(sk);
      setProjects(pr);
      setExperiences(ex);
      setQuizAttempts(qz);
      setSettings(stg);
      setNotifications(notifs);
      setPendingRequestsCount(reqs.received.length);

      let streakSet = new Set<string>();
      if (strk.data?.days?.length) {
        streakSet = new Set(strk.data.days);
      } else {
        try {
          const raw = localStorage.getItem(`taskflow.streaks.${userId}`);
          if (raw) streakSet = new Set(JSON.parse(raw));
        } catch {}
      }
      setStreaks(streakSet);

      const today = new Date().toISOString().slice(0, 10);
      const hasQuizToday = qz.some((a) => a.completed_at.slice(0, 10) === today);
      const hasStreakToday = streakSet.has(today);
      ensureDailyReminders({
        userId,
        quizReminders: stg.quiz_reminders,
        streakReminders: stg.streak_reminders,
        hasQuizToday,
        hasStreakToday,
      }).then((created) => {
        if (created) refreshNotifications();
      });
    });

    const channel = subscribeNotifications(userId, () => {
      refreshNotifications();
    });
    const presenceTimer = setInterval(() => pingPresence(userId).catch(() => {}), 120_000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(presenceTimer);
    };
  }, [userId, user?.display_name, user?.email, refreshNotifications]);

  // Streaks persistence
  function toggleStreak(dateStr: string) {
    const next = new Set(streaks);
    if (next.has(dateStr)) next.delete(dateStr);
    else next.add(dateStr);
    setStreaks(new Set(next));
    if (userId) {
      try {
        localStorage.setItem(`taskflow.streaks.${userId}`, JSON.stringify(Array.from(next)));
      } catch {}
      supabase
        .from("streaks")
        .upsert({ user_id: userId, days: Array.from(next) }, { onConflict: "user_id" })
        .then(() => {});
    }
  }

  // Task aggregates
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "Completed").length;
  const inProgress = tasks.filter((t) => t.status === "In Progress").length;
  const pending = tasks.filter((t) => t.status === "Pending").length;
  const overdue = tasks.filter((t) => t.status === "Overdue").length;
  const pct = (n: number) => (total ? ((n / total) * 100).toFixed(1) : "0.0");

  const currentStreak = useMemo(() => {
    let n = 0;
    const d = new Date();
    while (true) {
      const k = d.toISOString().slice(0, 10);
      if (streaks.has(k)) {
        n++;
        d.setDate(d.getDate() - 1);
      } else break;
    }
    return n;
  }, [streaks]);

  // Evaluate achievements from real data
  const achievements = useMemo(() => {
    const completedList = tasks.filter((t) => t.status === "Completed");
    const completedCats = new Set(completedList.map((t) => t.category));
    const highPrioDone = completedList.filter((t) => t.priority === "High").length;
    const hasDaily = tasks.some((t) => t.is_daily);
    const bestQuizPct = quizAttempts.length
      ? Math.max(...quizAttempts.map((q) => q.percentage))
      : 0;
    const shippedProjectsCount = projects.filter((p) => p.status === "Completed").length;

    return evaluateAchievementsList(
      {
        completedTasks: completed,
        completedCategoriesCount: completedCats.size,
        highPriorityCompleted: highPrioDone,
        hasDailyTask: hasDaily,
        currentStreak,
        quizzesCompleted: quizAttempts.length,
        bestQuizPct,
        skillsCount: skills.length,
        shippedProjectsCount,
      },
      unlockedMap,
    );
  }, [tasks, completed, currentStreak, quizAttempts, skills.length, projects, unlockedMap]);

  useEffect(() => {
    if (!userId || isLoading) return;
    syncUnlockedAchievements(userId, achievements, settings.achievement_notif).then((map) => {
      if (Object.keys(map).length !== Object.keys(unlockedMap).length) {
        setUnlockedMap(map);
        refreshNotifications();
      }
    });
  }, [userId, isLoading, achievements, settings.achievement_notif]);

  // Real Today's Schedule derived from today's due tasks & daily tasks
  const schedule = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return tasks
      .filter((t) => t.status !== "Completed" && (t.is_daily || t.due_date === todayIso))
      .map((t) => ({
        title: t.title,
        time: t.is_daily ? "Daily" : "Due Today",
        color:
          t.priority === "High"
            ? "oklch(0.68 0.22 15)"
            : t.priority === "Medium"
              ? "oklch(0.78 0.16 65)"
              : "oklch(0.72 0.17 155)",
      }));
  }, [tasks]);

  // Global search across all modules
  const globalSearchResults = useMemo<GlobalSearchHit[]>(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    const hits: GlobalSearchHit[] = [];

    for (const t of tasks) {
      if (t.title.toLowerCase().includes(q) || (t.description ?? "").toLowerCase().includes(q)) {
        hits.push({
          id: `t-${t.id}`,
          label: t.title,
          sub: `${t.category} · ${t.status}`,
          group: "Task",
          section: "tasks",
        });
      }
    }
    for (const s of skills) {
      if (s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)) {
        hits.push({
          id: `s-${s.id}`,
          label: s.name,
          sub: `${s.category} · ${s.level}%`,
          group: "Skill",
          section: "skills",
        });
      }
    }
    for (const p of projects) {
      if (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.tech_stack.some((t) => t.toLowerCase().includes(q))
      ) {
        hits.push({
          id: `p-${p.id}`,
          label: p.title,
          sub: `${p.status} · ${p.tech_stack.slice(0, 3).join(", ")}`,
          group: "Project",
          section: "projects",
        });
      }
    }
    for (const e of experiences) {
      if (e.position.toLowerCase().includes(q) || e.company.toLowerCase().includes(q)) {
        hits.push({
          id: `e-${e.id}`,
          label: `${e.position} at ${e.company}`,
          sub: `${e.entry_type} · ${e.duration}`,
          group: "Experience",
          section: "experience",
        });
      }
    }
    for (const a of quizAttempts) {
      const label = `${a.category} — ${a.topic || a.subcategory || ""}`;
      if (label.toLowerCase().includes(q)) {
        hits.push({
          id: `q-${a.id}`,
          label,
          sub: `${a.score}/${a.question_count} (${Math.round(a.percentage)}%)`,
          group: "Quiz",
          section: "quiz-history",
        });
      }
    }
    for (const ach of achievements) {
      if (ach.name.toLowerCase().includes(q) || ach.desc.toLowerCase().includes(q)) {
        hits.push({
          id: `a-${ach.id}`,
          label: ach.name,
          sub: ach.earned ? "Unlocked" : ach.condition,
          group: "Badge",
          section: "achievements",
        });
      }
    }
    return hits;
  }, [search, tasks, skills, projects, experiences, quizAttempts, achievements]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  async function handleUpdateSettings(patch: Partial<UserSettingsData>) {
    if (!userId) return;
    const res = await updateUserSettings(userId, patch);
    setSettings(res.data);
  }

  async function handleToggleComplete(t: Task) {
    await toggleTask(t);
  }
  async function handleDeleteTask(id: string) {
    await removeTask(id);
  }
  async function handleUpdateTask(id: string, updates: Partial<Omit<Task, "id" | "user_id">>) {
    await editTask(id, updates);
  }

  async function handleSignOut() {
    await signOut();
    navigate({ to: "/auth" });
  }

  function handleRetryQuiz(preset: QuizLaunchPreset) {
    setQuizLaunchPreset(preset);
    setSection("quiz");
  }

  const bottomNavItems: { id: Section; label: string; icon: any }[] = [
    { id: "dashboard", label: "Home", icon: Home },
    { id: "portfolio", label: "Portfolio", icon: Briefcase },
    { id: "quiz", label: "Quiz", icon: Brain },
    { id: "friends", label: "Friends", icon: UserPlus },
  ];

  const shippedProjectsCount = projects.filter((p) => p.status === "Completed").length;
  const earnedAchievementsCount = achievements.filter((a) => a.earned).length;

  return (
    <div className="flex min-h-screen">
      <GlobalSidebar
        section={section}
        onSelect={setSection}
        navOpen={navOpen}
        onCloseMobile={() => setNavOpen(false)}
        profileName={profile.display_name}
        avatarUrl={profile.avatar_url}
        email={user?.email ?? ""}
        role={role}
        unreadNotifications={unreadCount}
        pendingFriendRequests={pendingRequestsCount}
        onSignOut={handleSignOut}
      />

      <main className="flex-1 min-w-0 px-3 py-4 md:px-6 md:py-6 main-with-bottom-nav">
        <GlobalHeader
          section={section}
          profileName={profile.display_name}
          avatarUrl={profile.avatar_url}
          email={user?.email ?? ""}
          role={role}
          onToggleSidebar={() => setNavOpen((v) => !v)}
          search={search}
          onSearchChange={setSearch}
          searchResults={globalSearchResults}
          onNavigate={setSection}
          wsStatus={wsStatus}
          dark={settings.theme === "dark"}
          onToggleDark={() =>
            handleUpdateSettings({ theme: settings.theme === "dark" ? "light" : "dark" })
          }
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={async (id) => {
            await markNotificationRead(userId, id);
            setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
          }}
          onMarkAllRead={async () => {
            await markAllNotificationsRead(userId);
            setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
          }}
          onSignOut={handleSignOut}
        />

        {isLoading && section === "dashboard" && <DashboardSkeleton />}

        {isError && (
          <ErrorState message={(fetchError as Error)?.message} onRetry={() => loadTasks()} />
        )}

        {!isLoading && !isError && section === "dashboard" && (
          <DashboardOverview
            tasks={tasks}
            search={search}
            total={total}
            completed={completed}
            inProgress={inProgress}
            pending={pending}
            overdue={overdue}
            pct={pct}
            currentStreak={currentStreak}
            streaks={streaks}
            toggleStreak={toggleStreak}
            schedule={schedule}
            openAdd={openAdd}
            setOpenAdd={setOpenAdd}
            userId={userId}
            onCreated={loadTasks}
            onToggle={handleToggleComplete}
            onDelete={handleDeleteTask}
            onUpdate={handleUpdateTask}
            onViewAllTasks={() => setSection("tasks-all")}
            onViewSchedule={() => setSection("schedule-all")}
            onNavigate={setSection}
            wsStatus={wsStatus}
            activity={activity}
            quizAttempts={quizAttempts}
            achievementsEarned={earnedAchievementsCount}
            achievementsTotal={achievements.length}
            projectsShipped={shippedProjectsCount}
          />
        )}

        {section === "portfolio" && (
          <PortfolioView
            userId={userId}
            email={user?.email ?? ""}
            profile={profile}
            onProfileChange={setProfile}
            skills={skills}
            onSkillsChange={setSkills}
            projects={projects}
            onProjectsChange={setProjects}
            experiences={experiences}
            onExperiencesChange={setExperiences}
            achievements={achievements}
            completedTasks={completed}
            totalTasks={total}
            currentStreak={currentStreak}
            onNavigate={setSection}
          />
        )}

        {section === "skills" && (
          <SkillsSection userId={userId} skills={skills} onSkillsChange={setSkills} />
        )}

        {section === "projects" && (
          <ProjectsSection userId={userId} projects={projects} onProjectsChange={setProjects} />
        )}

        {section === "experience" && (
          <ExperienceSection
            userId={userId}
            experiences={experiences}
            onExperiencesChange={setExperiences}
          />
        )}

        {section === "achievements" && <AchievementsSection achievements={achievements} />}

        {section === "quiz" && (
          <QuizView
            userId={userId}
            launchPreset={quizLaunchPreset}
            onClearPreset={() => setQuizLaunchPreset(null)}
            onAttemptSaved={(attempt) => setQuizAttempts((prev) => [attempt, ...prev])}
            onNavigate={setSection}
          />
        )}

        {section === "quiz-history" && (
          <QuizHistoryView
            userId={userId}
            attempts={quizAttempts}
            skills={skills}
            onAttemptsChange={setQuizAttempts}
            onRetryQuiz={handleRetryQuiz}
            onNavigate={setSection}
          />
        )}

        {section === "friends" && (
          <FriendsView userId={userId} onCountsChange={setPendingRequestsCount} />
        )}

        {section === "notifications" && (
          <NotificationsView
            notifications={notifications}
            unreadCount={unreadCount}
            onMarkRead={async (id) => {
              await markNotificationRead(userId, id);
              setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
            }}
            onMarkAllRead={async () => {
              await markAllNotificationsRead(userId);
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
            }}
            onDelete={async (id) => {
              await deleteNotification(userId, id);
              setNotifications((prev) => prev.filter((n) => n.id !== id));
            }}
            onClearRead={async () => {
              await clearReadNotifications(userId);
              setNotifications((prev) => prev.filter((n) => !n.read));
            }}
            onNavigate={setSection}
          />
        )}

        {section === "settings" && (
          <SettingsView
            userId={userId}
            email={user?.email ?? ""}
            role={role}
            profile={profile}
            onProfileChange={setProfile}
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onUpdatePassword={updatePassword}
            onQuizHistoryCleared={() => setQuizAttempts([])}
            onSignOut={handleSignOut}
          />
        )}

        {section === "ai-assistant" && (
          <AiAssistantView
            skills={skills}
            attempts={quizAttempts}
            onLaunchQuiz={handleRetryQuiz}
            onNavigate={setSection}
          />
        )}

        {(section === "tasks" || section === "tasks-all") && (
          <FullTasksView
            tasks={tasks}
            search={search}
            onToggle={handleToggleComplete}
            onDelete={handleDeleteTask}
            onUpdate={handleUpdateTask}
            openAdd={openAdd}
            setOpenAdd={setOpenAdd}
            userId={userId}
            onCreated={loadTasks}
            back={section === "tasks-all" ? () => setSection("dashboard") : undefined}
          />
        )}

        {section === "calendar" && (
          <FullCalendarView streaks={streaks} toggleStreak={toggleStreak} tasks={tasks} />
        )}

        {section === "categories" && <CategoriesView tasks={tasks} />}

        {section === "teams" && <TeamsView userId={userId} />}

        {section === "statistics" && (
          <StatisticsView
            completed={completed}
            inProgress={inProgress}
            pending={pending}
            overdue={overdue}
            currentStreak={currentStreak}
            streaks={streaks}
            tasks={tasks}
            quizAttempts={quizAttempts}
          />
        )}

        {section === "schedule-all" && (
          <FullScheduleView schedule={schedule} back={() => setSection("dashboard")} />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav md:hidden">
        <div className="flex items-center justify-around px-2 pt-2 pb-1">
          {bottomNavItems.map(({ id, label, icon: Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                onClick={() => setSection(id)}
                className={`flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 transition-all touch-target ${
                  active
                    ? "gradient-primary text-white shadow-md"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                aria-label={label}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setNavOpen(true)}
            className="flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 text-muted-foreground hover:text-foreground touch-target"
            aria-label="More sections"
          >
            <Menu className="h-5 w-5" />
            <span className="text-[10px] font-medium">More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
