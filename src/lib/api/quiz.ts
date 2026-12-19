import { supabase } from "@/integrations/supabase/client";
import { generateCustomQuizQuestions } from "./ai";
import {
  QUIZ_BANK,
  type BankQuestion,
  type QuizCategoryId,
  type QuizDifficulty,
} from "./quiz-bank";

export interface ActiveQuizQuestion {
  id: string;
  q: string;
  opts: [string, string, string, string];
  a: number;
  explanation: string;
  subcategory: string;
  difficulty: QuizDifficulty;
}

export interface QuizAnswerRecord {
  question_index: number;
  question_text: string;
  options: string[];
  selected_index: number | null;
  correct_index: number;
  is_correct: boolean;
  is_flagged: boolean;
  explanation: string;
}

export interface QuizAttemptRecord {
  id: string;
  user_id: string;
  category: QuizCategoryId;
  subcategory: string | null;
  topic: string | null;
  difficulty: QuizDifficulty;
  question_count: number;
  score: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  percentage: number;
  time_taken_seconds: number;
  duration_limit_seconds: number;
  completed_at: string;
  answers?: QuizAnswerRecord[];
}

const ATTEMPTS_LS = (userId: string) => `taskflow.quiz.attempts.v2.${userId}`;
const SEEN_TODAY_LS = (userId: string) =>
  `taskflow.quiz.seen.${userId}.${new Date().toISOString().slice(0, 10)}`;

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function randomizeOptions(q: {
  id: string;
  q: string;
  opts: [string, string, string, string];
  a: number;
  explanation: string;
  subcategory: string;
  difficulty: QuizDifficulty;
}): ActiveQuizQuestion {
  const indexed = q.opts.map((text, idx) => ({ text, isCorrect: idx === q.a }));
  const shuffled = shuffleArray(indexed);
  const correctIdx = shuffled.findIndex((x) => x.isCorrect);
  return {
    id: q.id,
    q: q.q,
    opts: shuffled.map((x) => x.text) as [string, string, string, string],
    a: correctIdx >= 0 ? correctIdx : 0,
    explanation: q.explanation,
    subcategory: q.subcategory,
    difficulty: q.difficulty,
  };
}

function getSeenTodayIds(userId: string): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_TODAY_LS(userId));
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

export function markQuestionsSeenToday(userId: string, ids: string[]): void {
  if (!userId || ids.length === 0) return;
  try {
    const seen = getSeenTodayIds(userId);
    for (const id of ids) seen.add(id);
    localStorage.setItem(SEEN_TODAY_LS(userId), JSON.stringify(Array.from(seen)));
  } catch {}
}

export async function generateQuizSessionQuestions(params: {
  userId: string;
  category: QuizCategoryId;
  subcategory: string;
  difficulty: QuizDifficulty;
  count: number;
  aiTopic?: string;
}): Promise<ActiveQuizQuestion[]> {
  const { userId, category, subcategory, difficulty, count, aiTopic } = params;

  if (category === "AI") {
    const topic = (aiTopic ?? "").trim();
    if (!topic) throw new Error("Please enter a topic for your AI Custom Quiz.");
    const generated = await generateCustomQuizQuestions({ topic, difficulty, count });
    return shuffleArray(generated).map((g, i) =>
      randomizeOptions({
        id: `ai-${Date.now()}-${i}`,
        q: g.q,
        opts: g.opts,
        a: g.a,
        explanation: g.explanation,
        subcategory: topic,
        difficulty,
      }),
    );
  }

  // Filter curated bank avoiding already-seen today questions when possible
  const seen = getSeenTodayIds(userId);
  const inCat = QUIZ_BANK.filter((q) => q.category === category);
  const isAllSub = subcategory.startsWith("All ");
  const exactSubDiff = inCat.filter(
    (q) => (isAllSub || q.subcategory === subcategory) && q.difficulty === difficulty,
  );
  const sameSubOtherDiff = inCat.filter(
    (q) => (isAllSub || q.subcategory === subcategory) && q.difficulty !== difficulty,
  );
  const sameCatOther = inCat.filter((q) => !isAllSub && q.subcategory !== subcategory);

  const prioritizeFresh = (arr: BankQuestion[]) => {
    const fresh = shuffleArray(arr.filter((q) => !seen.has(q.id)));
    const repeat = shuffleArray(arr.filter((q) => seen.has(q.id)));
    return [...fresh, ...repeat];
  };

  const pool: BankQuestion[] = [];
  const usedIds = new Set<string>();
  const pushUnique = (list: BankQuestion[]) => {
    for (const item of prioritizeFresh(list)) {
      if (!usedIds.has(item.id)) {
        usedIds.add(item.id);
        pool.push(item);
      }
    }
  };

  // For Trending, try live AI tech questions first, fall back cleanly to curated bank
  if (category === "Trending") {
    try {
      const liveTopic = isAllSub
        ? "current software engineering, cloud, and AI technology trends"
        : subcategory;
      const aiTrending = await generateCustomQuizQuestions({
        topic: liveTopic,
        difficulty,
        count: Math.min(count, 10),
      });
      if (aiTrending.length > 0) {
        const mapped: ActiveQuizQuestion[] = aiTrending.map((g, i) =>
          randomizeOptions({
            id: `trend-live-${Date.now()}-${i}`,
            q: g.q,
            opts: g.opts,
            a: g.a,
            explanation: g.explanation,
            subcategory,
            difficulty,
          }),
        );
        if (mapped.length >= count) {
          return mapped.slice(0, count);
        }
        pushUnique(exactSubDiff);
        pushUnique(sameSubOtherDiff);
        pushUnique(sameCatOther);
        const combined = [
          ...mapped,
          ...pool.slice(0, count - mapped.length).map((b) => randomizeOptions(b)),
        ];
        return combined.slice(0, count);
      }
    } catch {
      // Fall back silently to curated Trending bank
    }
  }

  pushUnique(exactSubDiff);
  pushUnique(sameSubOtherDiff);
  pushUnique(sameCatOther);

  // If user selected 15 or 20 and bank is smaller for that exact subcategory, top up via AI if available
  if (pool.length < count) {
    try {
      const needed = count - pool.length;
      const extra = await generateCustomQuizQuestions({
        topic: `${category} - ${isAllSub ? "General" : subcategory}`,
        difficulty,
        count: needed,
      });
      const base = pool.map((b) => randomizeOptions(b));
      const added = extra.map((g, i) =>
        randomizeOptions({
          id: `topup-${Date.now()}-${i}`,
          q: g.q,
          opts: g.opts,
          a: g.a,
          explanation: g.explanation,
          subcategory,
          difficulty,
        }),
      );
      return [...base, ...added].slice(0, count);
    } catch {
      // If AI top-up isn't reachable, pad from full bank across categories if needed
      pushUnique(QUIZ_BANK);
    }
  }

  return pool.slice(0, count).map((b) => randomizeOptions(b));
}

export async function submitQuizAttempt(params: {
  userId: string;
  category: QuizCategoryId;
  subcategory: string | null;
  topic: string | null;
  difficulty: QuizDifficulty;
  questions: ActiveQuizQuestion[];
  selectedAnswers: Record<number, number>;
  flaggedIndices: Set<number>;
  timeTakenSeconds: number;
  durationLimitSeconds: number;
}): Promise<QuizAttemptRecord> {
  const {
    userId,
    category,
    subcategory,
    topic,
    difficulty,
    questions,
    selectedAnswers,
    flaggedIndices,
    timeTakenSeconds,
    durationLimitSeconds,
  } = params;

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const answers: QuizAnswerRecord[] = questions.map((q, idx) => {
    const selected = typeof selectedAnswers[idx] === "number" ? selectedAnswers[idx] : null;
    const isCorrect = selected !== null && selected === q.a;
    if (selected === null) unansweredCount++;
    else if (isCorrect) correctCount++;
    else incorrectCount++;

    return {
      question_index: idx,
      question_text: q.q,
      options: q.opts,
      selected_index: selected,
      correct_index: q.a,
      is_correct: isCorrect,
      is_flagged: flaggedIndices.has(idx),
      explanation: q.explanation,
    };
  });

  const total = questions.length;
  const percentage = total > 0 ? Math.round((correctCount / total) * 10000) / 100 : 0;
  const attemptId = crypto.randomUUID();
  const completedAt = new Date().toISOString();

  const record: QuizAttemptRecord = {
    id: attemptId,
    user_id: userId,
    category,
    subcategory,
    topic: topic || subcategory || null,
    difficulty,
    question_count: total,
    score: correctCount,
    correct_count: correctCount,
    incorrect_count: incorrectCount,
    unanswered_count: unansweredCount,
    percentage,
    time_taken_seconds: Math.max(0, Math.round(timeTakenSeconds)),
    duration_limit_seconds: durationLimitSeconds,
    completed_at: completedAt,
    answers,
  };

  // Mark seen today
  markQuestionsSeenToday(
    userId,
    questions.map((q) => q.id),
  );

  // Save locally first so data is never lost
  try {
    const existing = JSON.parse(localStorage.getItem(ATTEMPTS_LS(userId)) || "[]") as QuizAttemptRecord[];
    localStorage.setItem(ATTEMPTS_LS(userId), JSON.stringify([record, ...existing].slice(0, 100)));
    localStorage.setItem(
      `taskflow.quiz.score.${Date.now()}`,
      JSON.stringify({
        category,
        score: correctCount,
        total,
        date: completedAt,
        topic: record.topic ?? undefined,
      }),
    );
  } catch {}

  // Save to Supabase normalized tables + legacy quiz_history
  if (userId) {
    const { error: attErr } = await supabase.from("quiz_attempts").insert({
      id: attemptId,
      user_id: userId,
      category,
      subcategory,
      topic: record.topic,
      difficulty,
      question_count: total,
      score: correctCount,
      correct_count: correctCount,
      incorrect_count: incorrectCount,
      unanswered_count: unansweredCount,
      percentage,
      time_taken_seconds: record.time_taken_seconds,
      duration_limit_seconds: durationLimitSeconds,
      completed_at: completedAt,
    });

    if (!attErr) {
      await supabase.from("quiz_answers").insert(
        answers.map((ans) => ({
          attempt_id: attemptId,
          user_id: userId,
          question_index: ans.question_index,
          question_text: ans.question_text,
          options: ans.options,
          selected_index: ans.selected_index,
          correct_index: ans.correct_index,
          is_correct: ans.is_correct,
          is_flagged: ans.is_flagged,
          explanation: ans.explanation,
        })),
      );
    }

    await supabase.from("quiz_history").insert({
      user_id: userId,
      category,
      topic: record.topic,
      score: correctCount,
      total,
      date: completedAt,
    });
  }

  return record;
}

export async function fetchQuizAttempts(userId: string): Promise<QuizAttemptRecord[]> {
  if (!userId) return [];
  let local: QuizAttemptRecord[] = [];
  try {
    local = JSON.parse(localStorage.getItem(ATTEMPTS_LS(userId)) || "[]") as QuizAttemptRecord[];
  } catch {}
  const localMap = new Map(local.map((a) => [a.id, a]));

  const { data: attempts, error } = await supabase
    .from("quiz_attempts")
    .select("*")
    .eq("user_id", userId)
    .order("completed_at", { ascending: false })
    .limit(100);

  if (!error && attempts && attempts.length > 0) {
    const merged = attempts.map((a) => ({
      id: a.id,
      user_id: a.user_id,
      category: a.category as QuizCategoryId,
      subcategory: a.subcategory,
      topic: a.topic,
      difficulty: (a.difficulty as QuizDifficulty) || "Medium",
      question_count: a.question_count,
      score: a.score,
      correct_count: a.correct_count,
      incorrect_count: a.incorrect_count,
      unanswered_count: a.unanswered_count,
      percentage: Number(a.percentage),
      time_taken_seconds: a.time_taken_seconds,
      duration_limit_seconds: a.duration_limit_seconds,
      completed_at: a.completed_at,
      answers: localMap.get(a.id)?.answers,
    }));
    return merged;
  }

  if (local.length > 0) return local;

  // Fallback to legacy quiz_history
  const { data: legacy } = await supabase
    .from("quiz_history")
    .select("*")
    .eq("user_id", userId)
    .order("date", { ascending: false })
    .limit(50);

  return (legacy ?? []).map((h) => ({
    id: h.id,
    user_id: h.user_id,
    category: h.category as QuizCategoryId,
    subcategory: h.topic,
    topic: h.topic,
    difficulty: "Medium" as QuizDifficulty,
    question_count: h.total,
    score: h.score,
    correct_count: h.score,
    incorrect_count: Math.max(0, h.total - h.score),
    unanswered_count: 0,
    percentage: h.total > 0 ? Math.round((h.score / h.total) * 100) : 0,
    time_taken_seconds: 0,
    duration_limit_seconds: 0,
    completed_at: h.date,
  }));
}

export async function fetchAttemptAnswers(
  userId: string,
  attemptId: string,
): Promise<QuizAnswerRecord[]> {
  const { data, error } = await supabase
    .from("quiz_answers")
    .select("*")
    .eq("attempt_id", attemptId)
    .eq("user_id", userId)
    .order("question_index", { ascending: true });

  if (!error && data && data.length > 0) {
    return data.map((r) => ({
      question_index: r.question_index,
      question_text: r.question_text,
      options: Array.isArray(r.options) ? (r.options as string[]) : [],
      selected_index: r.selected_index,
      correct_index: r.correct_index,
      is_correct: r.is_correct,
      is_flagged: r.is_flagged,
      explanation: r.explanation ?? "",
    }));
  }

  try {
    const local = JSON.parse(localStorage.getItem(ATTEMPTS_LS(userId)) || "[]") as QuizAttemptRecord[];
    return local.find((a) => a.id === attemptId)?.answers ?? [];
  } catch {
    return [];
  }
}

export async function deleteQuizAttempt(userId: string, attemptId: string): Promise<void> {
  try {
    const local = JSON.parse(localStorage.getItem(ATTEMPTS_LS(userId)) || "[]") as QuizAttemptRecord[];
    localStorage.setItem(
      ATTEMPTS_LS(userId),
      JSON.stringify(local.filter((a) => a.id !== attemptId)),
    );
  } catch {}
  await supabase.from("quiz_attempts").delete().eq("id", attemptId).eq("user_id", userId);
  await supabase.from("quiz_history").delete().eq("id", attemptId).eq("user_id", userId);
}

export async function clearAllQuizAttempts(userId: string): Promise<void> {
  try {
    localStorage.removeItem(ATTEMPTS_LS(userId));
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith("taskflow.quiz.score.")) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {}
  await supabase.from("quiz_attempts").delete().eq("user_id", userId);
  await supabase.from("quiz_history").delete().eq("user_id", userId);
}

export interface QuizAnalytics {
  totalAttempts: number;
  avgPercentage: number;
  bestPercentage: number;
  totalQuestionsAnswered: number;
  totalCorrect: number;
  accuracyPct: number;
  categoryStats: { category: string; attempts: number; avgPct: number }[];
  weeklySeries: { label: string; avgPct: number; attempts: number }[];
  monthlySeries: { label: string; avgPct: number; attempts: number }[];
  strongTopics: { topic: string; avgPct: number; attempts: number }[];
  weakTopics: { topic: string; avgPct: number; attempts: number }[];
}

export function computeQuizAnalytics(attempts: QuizAttemptRecord[]): QuizAnalytics {
  if (attempts.length === 0) {
    return {
      totalAttempts: 0,
      avgPercentage: 0,
      bestPercentage: 0,
      totalQuestionsAnswered: 0,
      totalCorrect: 0,
      accuracyPct: 0,
      categoryStats: [],
      weeklySeries: [],
      monthlySeries: [],
      strongTopics: [],
      weakTopics: [],
    };
  }

  const totalAttempts = attempts.length;
  const avgPercentage = Math.round(
    attempts.reduce((sum, a) => sum + a.percentage, 0) / totalAttempts,
  );
  const bestPercentage = Math.round(Math.max(...attempts.map((a) => a.percentage)));
  const totalQuestionsAnswered = attempts.reduce((sum, a) => sum + a.question_count, 0);
  const totalCorrect = attempts.reduce((sum, a) => sum + a.correct_count, 0);
  const accuracyPct =
    totalQuestionsAnswered > 0 ? Math.round((totalCorrect / totalQuestionsAnswered) * 100) : 0;

  // Category-wise
  const catMap = new Map<string, { total: number; count: number }>();
  const topicMap = new Map<string, { total: number; count: number }>();
  for (const a of attempts) {
    const c = catMap.get(a.category) ?? { total: 0, count: 0 };
    c.total += a.percentage;
    c.count += 1;
    catMap.set(a.category, c);

    const tName = a.topic || a.subcategory || a.category;
    const t = topicMap.get(tName) ?? { total: 0, count: 0 };
    t.total += a.percentage;
    t.count += 1;
    topicMap.set(tName, t);
  }

  const categoryStats = Array.from(catMap.entries()).map(([category, v]) => ({
    category,
    attempts: v.count,
    avgPct: Math.round(v.total / v.count),
  }));

  const topicList = Array.from(topicMap.entries()).map(([topic, v]) => ({
    topic,
    attempts: v.count,
    avgPct: Math.round(v.total / v.count),
  }));

  const strongTopics = [...topicList]
    .filter((t) => t.avgPct >= 70)
    .sort((a, b) => b.avgPct - a.avgPct)
    .slice(0, 4);
  const weakTopics = [...topicList]
    .filter((t) => t.avgPct < 70)
    .sort((a, b) => a.avgPct - b.avgPct)
    .slice(0, 4);

  // Weekly series (last 7 days)
  const weeklySeries: { label: string; avgPct: number; attempts: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    const dayAttempts = attempts.filter((a) => a.completed_at.slice(0, 10) === iso);
    weeklySeries.push({
      label,
      attempts: dayAttempts.length,
      avgPct: dayAttempts.length
        ? Math.round(dayAttempts.reduce((s, a) => s + a.percentage, 0) / dayAttempts.length)
        : 0,
    });
  }

  // Monthly series (last 4 weeks)
  const monthlySeries: { label: string; avgPct: number; attempts: number }[] = [];
  const nowMs = Date.now();
  for (let w = 3; w >= 0; w--) {
    const startMs = nowMs - (w + 1) * 7 * 864e5;
    const endMs = nowMs - w * 7 * 864e5;
    const bucket = attempts.filter((a) => {
      const t = new Date(a.completed_at).getTime();
      return t >= startMs && t <= endMs;
    });
    monthlySeries.push({
      label: `Week ${4 - w}`,
      attempts: bucket.length,
      avgPct: bucket.length
        ? Math.round(bucket.reduce((s, a) => s + a.percentage, 0) / bucket.length)
        : 0,
    });
  }

  return {
    totalAttempts,
    avgPercentage,
    bestPercentage,
    totalQuestionsAnswered,
    totalCorrect,
    accuracyPct,
    categoryStats,
    weeklySeries,
    monthlySeries,
    strongTopics,
    weakTopics,
  };
}
