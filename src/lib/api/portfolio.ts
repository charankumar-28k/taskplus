import { supabase } from "@/integrations/supabase/client";
import { createNotification } from "./notifications";

export const SKILL_CATEGORIES = [
  "Programming Languages",
  "Frameworks",
  "Databases",
  "Tools",
  "Soft Skills",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export interface SkillItem {
  id: string;
  user_id: string;
  name: string;
  category: SkillCategory;
  level: number;
  sort_order: number;
}

export type ProjectStatus = "Planning" | "In Progress" | "Completed";

export interface ProjectItem {
  id: string;
  user_id: string;
  title: string;
  description: string;
  tech_stack: string[];
  image_url: string;
  github_url: string;
  live_url: string;
  status: ProjectStatus;
  created_at: string;
  updated_at: string;
}

export type ExperienceType = "Job" | "Internship" | "Certification";

export interface ExperienceItem {
  id: string;
  user_id: string;
  entry_type: ExperienceType;
  company: string;
  position: string;
  duration: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  description: string;
  created_at: string;
}

export interface PortfolioProfile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string;
  headline: string;
  bio: string;
  location: string;
  website: string;
  github: string;
  linkedin: string;
}

export function normalizeExternalUrl(raw: string, basePrefix?: string): string {
  const val = raw.trim();
  if (!val) return "";
  if (/^https?:\/\//i.test(val)) return val;
  if (basePrefix && !val.includes(".")) {
    return `${basePrefix}${val.replace(/^@/, "")}`;
  }
  return `https://${val}`;
}

// ── Profile ───────────────────────────────────────────────────────────────────
export async function fetchPortfolioProfile(
  userId: string,
  fallbackName: string,
): Promise<PortfolioProfile> {
  const lsKey = `taskflow.portfolio.profile.${userId}`;
  let local: Partial<PortfolioProfile> = {};
  try {
    local = JSON.parse(localStorage.getItem(lsKey) || "{}");
  } catch {}

  const [{ data: prof }, { data: legacy }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("portfolio").select("*").eq("user_id", userId).maybeSingle(),
  ]);

  const result: PortfolioProfile = {
    id: userId,
    username: prof?.username ?? local.username ?? fallbackName.toLowerCase().replace(/[^a-z0-9_]/g, "") + "_" + userId.slice(0, 4),
    display_name: prof?.display_name || (legacy?.name as string) || local.display_name || fallbackName,
    avatar_url: prof?.avatar_url || local.avatar_url || "",
    headline: prof?.headline || (legacy?.title as string) || local.headline || "",
    bio: prof?.bio || (legacy?.bio as string) || local.bio || "",
    location: prof?.location || (legacy?.location as string) || local.location || "",
    website: prof?.website || (legacy?.website as string) || local.website || "",
    github: prof?.github || (legacy?.github as string) || local.github || "",
    linkedin: prof?.linkedin || (legacy?.linkedin as string) || local.linkedin || "",
  };

  try {
    localStorage.setItem(lsKey, JSON.stringify(result));
  } catch {}
  return result;
}

export async function savePortfolioProfile(
  userId: string,
  profile: Omit<PortfolioProfile, "id">,
): Promise<{ ok: boolean; error?: string }> {
  const cleanUsername = profile.username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, "");
  if (cleanUsername.length < 2) {
    return { ok: false, error: "Username must be at least 2 characters (letters, numbers, _ . -)." };
  }
  if (!profile.display_name.trim()) {
    return { ok: false, error: "Display name is required." };
  }

  // Check username uniqueness if profiles.username exists
  const { data: conflict } = await supabase
    .from("profiles")
    .select("id")
    .ilike("username", cleanUsername)
    .neq("id", userId)
    .maybeSingle();

  if (conflict) {
    return { ok: false, error: "That username is already taken. Please choose another." };
  }

  const payload = {
    display_name: profile.display_name.trim(),
    username: cleanUsername,
    avatar_url: profile.avatar_url.trim() || null,
    headline: profile.headline.trim() || null,
    bio: profile.bio.trim() || null,
    location: profile.location.trim() || null,
    website: profile.website.trim() || null,
    github: profile.github.trim() || null,
    linkedin: profile.linkedin.trim() || null,
  };

  try {
    localStorage.setItem(
      `taskflow.portfolio.profile.${userId}`,
      JSON.stringify({ id: userId, ...profile, username: cleanUsername }),
    );
  } catch {}

  const { error: profErr } = await supabase
    .from("profiles")
    .upsert({ id: userId, ...payload }, { onConflict: "id" });

  // Also sync auth metadata and legacy portfolio table
  await supabase.auth.updateUser({ data: { display_name: payload.display_name } });
  await supabase
    .from("portfolio")
    .upsert(
      {
        user_id: userId,
        name: payload.display_name,
        title: payload.headline,
        bio: payload.bio,
        location: payload.location,
        website: payload.website,
        github: payload.github,
        linkedin: payload.linkedin,
      },
      { onConflict: "user_id" },
    );

  if (profErr) {
    // Fallback if new profile columns aren't migrated yet
    await supabase
      .from("profiles")
      .upsert(
        { id: userId, display_name: payload.display_name, avatar_url: payload.avatar_url },
        { onConflict: "id" },
      );
  }

  return { ok: true };
}

// ── Skills ────────────────────────────────────────────────────────────────────
const SKILLS_LS = (userId: string) => `taskflow.skills.${userId}`;

export async function fetchSkills(userId: string): Promise<SkillItem[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("skills")
    .select("*")
    .eq("user_id", userId)
    .order("sort_order", { ascending: true });

  if (error) {
    try {
      return JSON.parse(localStorage.getItem(SKILLS_LS(userId)) || "[]") as SkillItem[];
    } catch {
      return [];
    }
  }

  const rows = (data ?? []).map((s) => ({
    id: s.id,
    user_id: s.user_id,
    name: s.name,
    category: (SKILL_CATEGORIES.includes(s.category as SkillCategory)
      ? s.category
      : "Programming Languages") as SkillCategory,
    level: s.level,
    sort_order: s.sort_order,
  }));
  try {
    localStorage.setItem(SKILLS_LS(userId), JSON.stringify(rows));
  } catch {}
  return rows;
}

export async function upsertSkill(
  userId: string,
  existingSkills: SkillItem[],
  skill: { id?: string; name: string; category: SkillCategory; level: number },
): Promise<{ data?: SkillItem[]; error?: string }> {
  const cleanName = skill.name.trim();
  if (!cleanName) return { error: "Skill name is required." };
  if (skill.level < 0 || skill.level > 100) return { error: "Proficiency must be 0–100." };

  const duplicate = existingSkills.find(
    (s) => s.name.trim().toLowerCase() === cleanName.toLowerCase() && s.id !== skill.id,
  );
  if (duplicate) {
    return { error: `"${duplicate.name}" is already in your skills list.` };
  }

  const id = skill.id ?? crypto.randomUUID();
  const sortOrder =
    existingSkills.find((s) => s.id === id)?.sort_order ?? existingSkills.length;

  const newRow: SkillItem = {
    id,
    user_id: userId,
    name: cleanName,
    category: skill.category,
    level: Math.round(skill.level),
    sort_order: sortOrder,
  };

  const { error } = await supabase.from("skills").upsert(newRow, { onConflict: "id" });
  if (error) {
    // Fallback without category if migration not yet applied
    const fallback = await supabase
      .from("skills")
      .upsert(
        { id, user_id: userId, name: cleanName, level: newRow.level, sort_order: sortOrder },
        { onConflict: "id" },
      );
    if (fallback.error) {
      const next = skill.id
        ? existingSkills.map((s) => (s.id === id ? newRow : s))
        : [...existingSkills, newRow];
      localStorage.setItem(SKILLS_LS(userId), JSON.stringify(next));
      return { data: next };
    }
  }

  const next = skill.id
    ? existingSkills.map((s) => (s.id === id ? newRow : s))
    : [...existingSkills, newRow];
  localStorage.setItem(SKILLS_LS(userId), JSON.stringify(next));
  return { data: next };
}

export async function deleteSkill(
  userId: string,
  existingSkills: SkillItem[],
  id: string,
): Promise<SkillItem[]> {
  const next = existingSkills.filter((s) => s.id !== id);
  localStorage.setItem(SKILLS_LS(userId), JSON.stringify(next));
  await supabase.from("skills").delete().eq("id", id).eq("user_id", userId);
  return next;
}

// ── Projects ──────────────────────────────────────────────────────────────────
const PROJ_LS = (userId: string) => `taskflow.projects.v2.${userId}`;

export async function fetchProjects(userId: string): Promise<ProjectItem[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (!error && data) {
    if (data.length > 0) {
      const rows = data.map((p) => ({
        id: p.id,
        user_id: p.user_id,
        title: p.title,
        description: p.description ?? "",
        tech_stack: Array.isArray(p.tech_stack) ? p.tech_stack : [],
        image_url: p.image_url ?? "",
        github_url: p.github_url ?? "",
        live_url: p.live_url ?? "",
        status: (["Planning", "In Progress", "Completed"].includes(p.status)
          ? p.status
          : "In Progress") as ProjectStatus,
        created_at: p.created_at,
        updated_at: p.updated_at,
      }));
      localStorage.setItem(PROJ_LS(userId), JSON.stringify(rows));
      return rows;
    }

    // One-time import from legacy portfolio.projects JSONB if present
    const legacy = await supabase
      .from("portfolio")
      .select("projects")
      .eq("user_id", userId)
      .maybeSingle();
    if (Array.isArray(legacy.data?.projects) && legacy.data.projects.length > 0) {
      const migrated: ProjectItem[] = (legacy.data.projects as any[])
        .filter((p) => p?.name || p?.title)
        .map((p) => ({
          id: crypto.randomUUID(),
          user_id: userId,
          title: String(p.title || p.name),
          description: String(p.description || p.role || ""),
          tech_stack: p.tag ? [String(p.tag)] : [],
          image_url: "",
          github_url: String(p.link || "").includes("github.com") ? String(p.link) : "",
          live_url: String(p.link || "").includes("github.com") ? "" : String(p.link || ""),
          status: "Completed" as ProjectStatus,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }));
      if (migrated.length > 0) {
        await supabase.from("projects").insert(
          migrated.map((m) => ({
            id: m.id,
            user_id: userId,
            title: m.title,
            description: m.description,
            tech_stack: m.tech_stack,
            github_url: m.github_url || null,
            live_url: m.live_url || null,
            status: m.status,
          })),
        );
        localStorage.setItem(PROJ_LS(userId), JSON.stringify(migrated));
        return migrated;
      }
    }
    return [];
  }

  try {
    return JSON.parse(localStorage.getItem(PROJ_LS(userId)) || "[]") as ProjectItem[];
  } catch {
    return [];
  }
}

export async function saveProject(
  userId: string,
  existing: ProjectItem[],
  proj: Omit<ProjectItem, "id" | "user_id" | "created_at" | "updated_at"> & { id?: string },
): Promise<{ data?: ProjectItem[]; error?: string }> {
  if (!proj.title.trim()) return { error: "Project title is required." };

  const id = proj.id ?? crypto.randomUUID();
  const now = new Date().toISOString();
  const item: ProjectItem = {
    id,
    user_id: userId,
    title: proj.title.trim(),
    description: proj.description.trim(),
    tech_stack: proj.tech_stack.map((t) => t.trim()).filter(Boolean),
    image_url: proj.image_url.trim(),
    github_url: proj.github_url.trim(),
    live_url: proj.live_url.trim(),
    status: proj.status,
    created_at: existing.find((p) => p.id === id)?.created_at ?? now,
    updated_at: now,
  };

  const { error } = await supabase.from("projects").upsert(
    {
      id: item.id,
      user_id: userId,
      title: item.title,
      description: item.description,
      tech_stack: item.tech_stack,
      image_url: item.image_url || null,
      github_url: item.github_url || null,
      live_url: item.live_url || null,
      status: item.status,
    },
    { onConflict: "id" },
  );

  const next = proj.id
    ? existing.map((p) => (p.id === id ? item : p))
    : [item, ...existing];
  localStorage.setItem(PROJ_LS(userId), JSON.stringify(next));

  // Mirror summary into legacy portfolio.projects
  await supabase.from("portfolio").upsert(
    {
      user_id: userId,
      projects: next.map((p) => ({
        id: p.id,
        name: p.title,
        role: p.status,
        tag: p.tech_stack.slice(0, 3).join(", "),
        link: p.live_url || p.github_url || "",
      })),
    },
    { onConflict: "user_id" },
  );

  if (error) {
    return { data: next };
  }
  return { data: next };
}

export async function removeProject(
  userId: string,
  existing: ProjectItem[],
  id: string,
): Promise<ProjectItem[]> {
  const next = existing.filter((p) => p.id !== id);
  localStorage.setItem(PROJ_LS(userId), JSON.stringify(next));
  await supabase.from("projects").delete().eq("id", id).eq("user_id", userId);
  await supabase.from("portfolio").upsert(
    {
      user_id: userId,
      projects: next.map((p) => ({
        id: p.id,
        name: p.title,
        role: p.status,
        tag: p.tech_stack.slice(0, 3).join(", "),
        link: p.live_url || p.github_url || "",
      })),
    },
    { onConflict: "user_id" },
  );
  return next;
}

// ── Experience ────────────────────────────────────────────────────────────────
const EXP_LS = (userId: string) => `taskflow.experiences.v2.${userId}`;

function sortExperiencesChrono(items: ExperienceItem[]): ExperienceItem[] {
  return [...items].sort((a, b) => {
    if (a.is_current !== b.is_current) return a.is_current ? -1 : 1;
    const da = a.start_date || a.created_at || "";
    const db = b.start_date || b.created_at || "";
    return db.localeCompare(da);
  });
}

export async function fetchExperiences(userId: string): Promise<ExperienceItem[]> {
  if (!userId) return [];
  const { data, error } = await supabase
    .from("experiences")
    .select("*")
    .eq("user_id", userId)
    .order("is_current", { ascending: false })
    .order("start_date", { ascending: false });

  if (!error && data) {
    if (data.length > 0) {
      const rows = sortExperiencesChrono(
        data.map((e) => ({
          id: e.id,
          user_id: e.user_id,
          entry_type: (["Job", "Internship", "Certification"].includes(e.entry_type)
            ? e.entry_type
            : "Job") as ExperienceType,
          company: e.company,
          position: e.position,
          duration: e.duration ?? "",
          start_date: e.start_date ?? "",
          end_date: e.end_date ?? "",
          is_current: !!e.is_current,
          description: e.description ?? "",
          created_at: e.created_at,
        })),
      );
      localStorage.setItem(EXP_LS(userId), JSON.stringify(rows));
      return rows;
    }

    const legacy = await supabase
      .from("portfolio")
      .select("experience")
      .eq("user_id", userId)
      .maybeSingle();
    if (Array.isArray(legacy.data?.experience) && legacy.data.experience.length > 0) {
      const migrated: ExperienceItem[] = (legacy.data.experience as any[])
        .filter((e) => e?.role || e?.position || e?.company)
        .map((e) => ({
          id: crypto.randomUUID(),
          user_id: userId,
          entry_type: "Job" as ExperienceType,
          company: String(e.company || "Organization"),
          position: String(e.position || e.role || "Role"),
          duration: String(e.duration || e.time || ""),
          start_date: "",
          end_date: "",
          is_current: false,
          description: String(e.description || ""),
          created_at: new Date().toISOString(),
        }));
      if (migrated.length > 0) {
        await supabase.from("experiences").insert(
          migrated.map((m) => ({
            id: m.id,
            user_id: userId,
            entry_type: m.entry_type,
            company: m.company,
            position: m.position,
            duration: m.duration,
            description: m.description,
          })),
        );
        localStorage.setItem(EXP_LS(userId), JSON.stringify(migrated));
        return migrated;
      }
    }
    return [];
  }

  try {
    return sortExperiencesChrono(
      JSON.parse(localStorage.getItem(EXP_LS(userId)) || "[]") as ExperienceItem[],
    );
  } catch {
    return [];
  }
}

export async function saveExperience(
  userId: string,
  existing: ExperienceItem[],
  exp: Omit<ExperienceItem, "id" | "user_id" | "created_at"> & { id?: string },
): Promise<{ data?: ExperienceItem[]; error?: string }> {
  if (!exp.position.trim() || !exp.company.trim()) {
    return { error: "Position and company/issuer are required." };
  }
  const id = exp.id ?? crypto.randomUUID();
  const computedDuration =
    exp.duration.trim() ||
    (exp.start_date
      ? `${exp.start_date.slice(0, 7)} — ${exp.is_current ? "Present" : exp.end_date ? exp.end_date.slice(0, 7) : "Completed"}`
      : "");

  const item: ExperienceItem = {
    id,
    user_id: userId,
    entry_type: exp.entry_type,
    company: exp.company.trim(),
    position: exp.position.trim(),
    duration: computedDuration,
    start_date: exp.start_date || "",
    end_date: exp.is_current ? "" : exp.end_date || "",
    is_current: exp.is_current,
    description: exp.description.trim(),
    created_at: existing.find((e) => e.id === id)?.created_at ?? new Date().toISOString(),
  };

  await supabase.from("experiences").upsert(
    {
      id: item.id,
      user_id: userId,
      entry_type: item.entry_type,
      company: item.company,
      position: item.position,
      duration: item.duration,
      start_date: item.start_date || null,
      end_date: item.end_date || null,
      is_current: item.is_current,
      description: item.description,
    },
    { onConflict: "id" },
  );

  const next = sortExperiencesChrono(
    exp.id ? existing.map((e) => (e.id === id ? item : e)) : [item, ...existing],
  );
  localStorage.setItem(EXP_LS(userId), JSON.stringify(next));

  await supabase.from("portfolio").upsert(
    {
      user_id: userId,
      experience: next.map((e) => ({
        id: e.id,
        role: e.position,
        company: e.company,
        time: e.duration,
      })),
    },
    { onConflict: "user_id" },
  );

  return { data: next };
}

export async function removeExperience(
  userId: string,
  existing: ExperienceItem[],
  id: string,
): Promise<ExperienceItem[]> {
  const next = existing.filter((e) => e.id !== id);
  localStorage.setItem(EXP_LS(userId), JSON.stringify(next));
  await supabase.from("experiences").delete().eq("id", id).eq("user_id", userId);
  await supabase.from("portfolio").upsert(
    {
      user_id: userId,
      experience: next.map((e) => ({
        id: e.id,
        role: e.position,
        company: e.company,
        time: e.duration,
      })),
    },
    { onConflict: "user_id" },
  );
  return next;
}

// ── Achievements ──────────────────────────────────────────────────────────────
export interface AchievementStatus {
  id: string;
  name: string;
  desc: string;
  condition: string;
  category: "Tasks" | "Streaks" | "Quizzes" | "Portfolio";
  color: string;
  current: number;
  target: number;
  earned: boolean;
  unlockedAt?: string;
}

export interface AchievementEvalInput {
  completedTasks: number;
  completedCategoriesCount: number;
  highPriorityCompleted: number;
  hasDailyTask: boolean;
  currentStreak: number;
  quizzesCompleted: number;
  bestQuizPct: number;
  skillsCount: number;
  shippedProjectsCount: number;
}

export function evaluateAchievementsList(
  input: AchievementEvalInput,
  unlockedMap: Record<string, string>,
): AchievementStatus[] {
  const defs: Omit<AchievementStatus, "earned" | "unlockedAt">[] = [
    {
      id: "first_task",
      name: "First Step",
      desc: "Complete your very first task.",
      condition: "Complete 1 task",
      category: "Tasks",
      color: "oklch(0.72 0.17 155)",
      current: Math.min(input.completedTasks, 1),
      target: 1,
    },
    {
      id: "tasks_5",
      name: "Getting Started",
      desc: "Build momentum by completing 5 tasks.",
      condition: "Complete 5 tasks",
      category: "Tasks",
      color: "oklch(0.65 0.18 250)",
      current: Math.min(input.completedTasks, 5),
      target: 5,
    },
    {
      id: "tasks_10",
      name: "Task Crusher",
      desc: "Reach double-digit completed tasks.",
      condition: "Complete 10 tasks",
      category: "Tasks",
      color: "oklch(0.78 0.16 65)",
      current: Math.min(input.completedTasks, 10),
      target: 10,
    },
    {
      id: "tasks_25",
      name: "Productivity Pro",
      desc: "Consistent execution across 25 completed tasks.",
      condition: "Complete 25 tasks",
      category: "Tasks",
      color: "oklch(0.7 0.2 320)",
      current: Math.min(input.completedTasks, 25),
      target: 25,
    },
    {
      id: "tasks_50",
      name: "Half Century",
      desc: "Complete 50 tasks in your workspace.",
      condition: "Complete 50 tasks",
      category: "Tasks",
      color: "oklch(0.68 0.22 25)",
      current: Math.min(input.completedTasks, 50),
      target: 50,
    },
    {
      id: "all_cats",
      name: "Well Rounded",
      desc: "Balance Work, Personal, and Health.",
      condition: "Complete tasks in all 3 categories",
      category: "Tasks",
      color: "oklch(0.72 0.17 155)",
      current: Math.min(input.completedCategoriesCount, 3),
      target: 3,
    },
    {
      id: "daily_task",
      name: "Daily Habit",
      desc: "Establish a recurring daily routine.",
      condition: "Create 1 daily repeating task",
      category: "Tasks",
      color: "oklch(0.65 0.18 250)",
      current: input.hasDailyTask ? 1 : 0,
      target: 1,
    },
    {
      id: "high_prio_5",
      name: "High Achiever",
      desc: "Tackle critical work head-on.",
      condition: "Complete 5 High-priority tasks",
      category: "Tasks",
      color: "oklch(0.78 0.16 65)",
      current: Math.min(input.highPriorityCompleted, 5),
      target: 5,
    },
    {
      id: "streak_3",
      name: "On a Roll",
      desc: "Show up three days straight.",
      condition: "3-day streak",
      category: "Streaks",
      color: "oklch(0.68 0.22 25)",
      current: Math.min(input.currentStreak, 3),
      target: 3,
    },
    {
      id: "streak_7",
      name: "Week Warrior",
      desc: "Maintain an uninterrupted 7-day streak.",
      condition: "7-day streak",
      category: "Streaks",
      color: "oklch(0.65 0.22 320)",
      current: Math.min(input.currentStreak, 7),
      target: 7,
    },
    {
      id: "streak_30",
      name: "30-Day Streak",
      desc: "An entire month of daily consistency.",
      condition: "30-day streak",
      category: "Streaks",
      color: "oklch(0.6 0.24 15)",
      current: Math.min(input.currentStreak, 30),
      target: 30,
    },
    {
      id: "quiz_first",
      name: "Quiz Taker",
      desc: "Test your knowledge in the Daily Quiz.",
      condition: "Complete 1 quiz",
      category: "Quizzes",
      color: "oklch(0.7 0.2 320)",
      current: Math.min(input.quizzesCompleted, 1),
      target: 1,
    },
    {
      id: "quiz_5",
      name: "Lifelong Learner",
      desc: "Complete 5 quiz sessions.",
      condition: "Complete 5 quizzes",
      category: "Quizzes",
      color: "oklch(0.65 0.18 250)",
      current: Math.min(input.quizzesCompleted, 5),
      target: 5,
    },
    {
      id: "quiz_perfect",
      name: "Perfect Score",
      desc: "Ace any quiz with 100% accuracy.",
      condition: "Score 100% on a quiz",
      category: "Quizzes",
      color: "oklch(0.68 0.22 25)",
      current: Math.min(Math.round(input.bestQuizPct), 100),
      target: 100,
    },
    {
      id: "skill_builder",
      name: "Skill Stacker",
      desc: "Document your technical capabilities.",
      condition: "Add 5 skills to your portfolio",
      category: "Portfolio",
      color: "oklch(0.62 0.22 295)",
      current: Math.min(input.skillsCount, 5),
      target: 5,
    },
    {
      id: "project_shipper",
      name: "Builder & Shipper",
      desc: "Deliver a completed project in your portfolio.",
      condition: "Mark 1 project as Completed",
      category: "Portfolio",
      color: "oklch(0.72 0.17 155)",
      current: Math.min(input.shippedProjectsCount, 1),
      target: 1,
    },
  ];

  return defs.map((d) => {
    const met = d.current >= d.target;
    return {
      ...d,
      earned: met,
      unlockedAt: met ? unlockedMap[d.id] : undefined,
    };
  });
}

export async function syncUnlockedAchievements(
  userId: string,
  statuses: AchievementStatus[],
  notifyOnNew: boolean,
): Promise<Record<string, string>> {
  const lsKey = `taskflow.achievements.unlocked.${userId}`;
  let existingMap: Record<string, string> = {};
  try {
    existingMap = JSON.parse(localStorage.getItem(lsKey) || "{}");
  } catch {}

  const { data: dbRows } = await supabase
    .from("user_achievements")
    .select("achievement_id, unlocked_at")
    .eq("user_id", userId);

  for (const row of dbRows ?? []) {
    existingMap[row.achievement_id] = row.unlocked_at;
  }

  const newlyEarned = statuses.filter((s) => s.earned && !existingMap[s.id]);
  if (newlyEarned.length > 0) {
    const now = new Date().toISOString();
    const inserts = newlyEarned.map((a) => ({
      user_id: userId,
      achievement_id: a.id,
      title: a.name,
      description: a.desc,
      unlocked_at: now,
    }));

    await supabase
      .from("user_achievements")
      .upsert(inserts, { onConflict: "user_id,achievement_id" });

    for (const a of newlyEarned) {
      existingMap[a.id] = now;
      if (notifyOnNew) {
        await createNotification({
          userId,
          title: `Achievement Unlocked: ${a.name}`,
          body: a.desc,
          kind: "achievement",
          actionSection: "achievements",
          metadata: { achievement_id: a.id },
        });
      }
    }

    // Keep legacy portfolio.achievements synced too
    const allEarned = statuses.filter((s) => s.earned);
    await supabase.from("portfolio").upsert(
      {
        user_id: userId,
        achievements: allEarned.map((a) => ({ id: a.id, name: a.name, desc: a.desc })),
      },
      { onConflict: "user_id" },
    );
  }

  try {
    localStorage.setItem(lsKey, JSON.stringify(existingMap));
  } catch {}
  return existingMap;
}
