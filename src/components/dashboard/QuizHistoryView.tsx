import { useMemo, useState } from "react";
import {
  History,
  Trophy,
  Target,
  CheckCircle2,
  XCircle,
  Search,
  Trash2,
  RotateCcw,
  Eye,
  Sparkles,
  Loader2,
  TrendingUp,
  TrendingDown,
  Brain,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  computeQuizAnalytics,
  fetchAttemptAnswers,
  deleteQuizAttempt,
  clearAllQuizAttempts,
  type QuizAttemptRecord,
  type QuizAnswerRecord,
} from "@/lib/api/quiz";
import { analyzeQuizPerformanceWithAI, explainQuizAnswer } from "@/lib/api/ai";
import type { SkillItem } from "@/lib/api/portfolio";
import { StatCard, formatDuration, type Section } from "./types";
import type { QuizLaunchPreset } from "./QuizView";

interface QuizHistoryViewProps {
  userId: string;
  attempts: QuizAttemptRecord[];
  skills: SkillItem[];
  onAttemptsChange: (next: QuizAttemptRecord[]) => void;
  onRetryQuiz: (preset: QuizLaunchPreset) => void;
  onNavigate: (s: Section) => void;
}

export function QuizHistoryView({
  userId,
  attempts,
  skills,
  onAttemptsChange,
  onRetryQuiz,
  onNavigate,
}: QuizHistoryViewProps) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "7d" | "30d">("all");
  const [sortBy, setSortBy] = useState<"latest" | "highest">("latest");
  const [chartWindow, setChartWindow] = useState<"weekly" | "monthly">("weekly");

  // Detailed answer review modal
  const [reviewAttempt, setReviewAttempt] = useState<QuizAttemptRecord | null>(null);
  const [reviewAnswers, setReviewAnswers] = useState<QuizAnswerRecord[]>([]);
  const [loadingReview, setLoadingReview] = useState(false);
  const [explainingIdx, setExplainingIdx] = useState<number | null>(null);
  const [aiExplanations, setAiExplanations] = useState<Record<number, string>>({});

  // Delete confirmations
  const [confirmDeleteOne, setConfirmDeleteOne] = useState<QuizAttemptRecord | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  // AI Performance analysis
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [analyzingAi, setAnalyzingAi] = useState(false);

  const analytics = useMemo(() => computeQuizAnalytics(attempts), [attempts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const todayStr = new Date().toISOString().slice(0, 10);

    const list = attempts.filter((a) => {
      if (categoryFilter !== "All" && a.category !== categoryFilter) return false;
      if (dateFilter === "today" && a.completed_at.slice(0, 10) !== todayStr) return false;
      if (dateFilter === "7d" && now - new Date(a.completed_at).getTime() > 7 * 864e5) return false;
      if (dateFilter === "30d" && now - new Date(a.completed_at).getTime() > 30 * 864e5) return false;
      if (q) {
        const hay = `${a.category} ${a.subcategory ?? ""} ${a.topic ?? ""} ${a.difficulty}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "highest") {
      return [...list].sort((a, b) => b.percentage - a.percentage);
    }
    return [...list].sort(
      (a, b) => new Date(b.completed_at).getTime() - new Date(a.completed_at).getTime(),
    );
  }, [attempts, search, categoryFilter, dateFilter, sortBy]);

  async function openReview(attempt: QuizAttemptRecord) {
    setReviewAttempt(attempt);
    setAiExplanations({});
    if (attempt.answers && attempt.answers.length > 0) {
      setReviewAnswers(attempt.answers);
      return;
    }
    setLoadingReview(true);
    const ans = await fetchAttemptAnswers(userId, attempt.id);
    setReviewAnswers(ans);
    setLoadingReview(false);
  }

  async function handleExplainAnswer(idx: number, ans: QuizAnswerRecord) {
    setExplainingIdx(idx);
    try {
      const text = await explainQuizAnswer({
        question: ans.question_text,
        options: ans.options,
        correctIndex: ans.correct_index,
        selectedIndex: ans.selected_index,
      });
      setAiExplanations((prev) => ({ ...prev, [idx]: text }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to get AI explanation");
    } finally {
      setExplainingIdx(null);
    }
  }

  async function handleDeleteOne(attempt: QuizAttemptRecord) {
    await deleteQuizAttempt(userId, attempt.id);
    onAttemptsChange(attempts.filter((a) => a.id !== attempt.id));
    setConfirmDeleteOne(null);
    toast.success("Quiz attempt deleted");
  }

  async function handleClearAll() {
    await clearAllQuizAttempts(userId);
    onAttemptsChange([]);
    setConfirmClearAll(false);
    toast.success("Quiz history cleared");
  }

  async function handleAnalyzeAI() {
    setAnalyzingAi(true);
    try {
      const text = await analyzeQuizPerformanceWithAI({
        totalAttempts: analytics.totalAttempts,
        avgPct: analytics.avgPercentage,
        bestPct: analytics.bestPercentage,
        strongTopics: analytics.strongTopics.map((t) => `${t.topic} (${t.avgPct}%)`),
        weakTopics: analytics.weakTopics.map((t) => `${t.topic} (${t.avgPct}%)`),
        skills: skills.map((s) => s.name),
      });
      setAiAnalysis(text);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI analysis failed");
    } finally {
      setAnalyzingAi(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Analytics */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <StatCard
          label="Quizzes Taken"
          value={analytics.totalAttempts}
          sub="completed"
          tone="primary"
          icon={<Brain className="h-5 w-5" />}
        />
        <StatCard
          label="Average Score"
          value={`${analytics.avgPercentage}%`}
          sub="across attempts"
          tone="info"
          icon={<Target className="h-5 w-5" />}
        />
        <StatCard
          label="Highest Score"
          value={`${analytics.bestPercentage}%`}
          sub="personal best"
          tone="success"
          icon={<Trophy className="h-5 w-5" />}
        />
        <StatCard
          label="Questions Answered"
          value={analytics.totalQuestionsAnswered}
          sub="total questions"
          tone="warning"
          icon={<History className="h-5 w-5" />}
        />
        <StatCard
          label="Accuracy"
          value={`${analytics.accuracyPct}%`}
          sub={`${analytics.totalCorrect} correct`}
          tone="coral"
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
      </div>

      {/* Charts + AI Analysis */}
      {attempts.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-strong rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-bold">Performance Trend</h3>
              <div className="glass flex rounded-xl p-0.5 text-xs">
                {(["weekly", "monthly"] as const).map((w) => (
                  <button
                    key={w}
                    onClick={() => setChartWindow(w)}
                    className={`px-2.5 py-1 rounded-lg capitalize transition ${
                      chartWindow === w ? "gradient-primary text-white" : "hover:bg-white/40"
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height={208}>
                <AreaChart
                  data={chartWindow === "weekly" ? analytics.weeklySeries : analytics.monthlySeries}
                >
                  <defs>
                    <linearGradient id="quizTrend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.62 0.22 295)" stopOpacity={0.55} />
                      <stop offset="100%" stopColor="oklch(0.62 0.22 295)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" axisLine={false} tickLine={false} fontSize={11} />
                  <YAxis domain={[0, 100]} axisLine={false} tickLine={false} fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(255,255,255,0.92)",
                      border: "none",
                      borderRadius: 12,
                      color: "#1e1b4b",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="avgPct"
                    name="Avg %"
                    stroke="oklch(0.62 0.22 295)"
                    strokeWidth={2.5}
                    fill="url(#quizTrend)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-strong rounded-3xl p-6 space-y-4">
            <h3 className="text-base sm:text-lg font-bold">Category-wise Performance</h3>
            <div className="h-52 w-full min-w-0">
              <ResponsiveContainer width="100%" height={208}>
                <BarChart data={analytics.categoryStats}>
                  <XAxis dataKey="category" axisLine={false} tickLine={false} fontSize={11} />
                  <YAxis domain={[0, 100]} axisLine={false} tickLine={false} fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: "rgba(255,255,255,0.92)",
                      border: "none",
                      borderRadius: 12,
                      color: "#1e1b4b",
                    }}
                  />
                  <Bar
                    dataKey="avgPct"
                    name="Avg %"
                    fill="oklch(0.65 0.2 310)"
                    radius={[10, 10, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Strong & Weak Topics + AI Performance Analyzer */}
      {attempts.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="glass-strong rounded-3xl p-5 space-y-3">
            <h4 className="text-sm font-bold flex items-center gap-1.5 text-[oklch(0.45_0.18_155)]">
              <TrendingUp className="h-4 w-4" /> Strong Topics
            </h4>
            {analytics.strongTopics.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Score 70%+ on topics to highlight your strengths.
              </p>
            ) : (
              analytics.strongTopics.map((t) => (
                <div key={t.topic} className="glass flex items-center justify-between rounded-xl px-3 py-2 text-xs">
                  <span className="font-medium truncate">{t.topic}</span>
                  <span className="font-bold text-[oklch(0.45_0.18_155)]">{t.avgPct}%</span>
                </div>
              ))
            )}
          </div>

          <div className="glass-strong rounded-3xl p-5 space-y-3">
            <h4 className="text-sm font-bold flex items-center gap-1.5 text-[oklch(0.55_0.22_25)]">
              <TrendingDown className="h-4 w-4" /> Weak Topics to Review
            </h4>
            {analytics.weakTopics.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No weak topics detected — great consistency!
              </p>
            ) : (
              analytics.weakTopics.map((t) => (
                <div key={t.topic} className="glass flex items-center justify-between rounded-xl px-3 py-2 text-xs">
                  <span className="font-medium truncate">{t.topic}</span>
                  <span className="font-bold text-[oklch(0.55_0.22_25)]">{t.avgPct}%</span>
                </div>
              ))
            )}
          </div>

          <div className="glass-strong rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold flex items-center gap-1.5 text-primary">
                <Sparkles className="h-4 w-4" /> AI Performance Coach
              </h4>
              <Button
                size="sm"
                onClick={handleAnalyzeAI}
                disabled={analyzingAi}
                className="gradient-primary text-white h-8 text-xs"
              >
                {analyzingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Analyze"}
              </Button>
            </div>
            {aiAnalysis ? (
              <p className="text-xs whitespace-pre-wrap max-h-44 overflow-y-auto pr-1">
                {aiAnalysis}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Click Analyze to get personalized topic recommendations and study focus from Groq AI.
              </p>
            )}
          </div>
        </div>
      )}

      {/* History List & Controls */}
      <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold">Attempt History ({filtered.length})</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              onClick={() => onNavigate("quiz")}
              className="gradient-primary text-white"
            >
              Take New Quiz
            </Button>
            {attempts.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmClearAll(true)}
                className="glass-soft border-none text-red-500 hover:bg-red-500/10"
              >
                <Trash2 className="mr-1 h-3.5 w-3.5" /> Clear History
              </Button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="glass relative rounded-2xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search topic or category..."
              className="border-none bg-transparent pl-9 h-9 text-sm focus-visible:ring-0"
            />
          </div>

          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="glass border-none h-9 text-xs sm:text-sm">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              {["All", "Java", "Aptitude", "GK", "Trending", "AI"].map((c) => (
                <SelectItem key={c} value={c}>
                  {c === "All" ? "All Categories" : c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={dateFilter} onValueChange={(v) => setDateFilter(v as any)}>
            <SelectTrigger className="glass border-none h-9 text-xs sm:text-sm">
              <SelectValue placeholder="Date range" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Time</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="7d">Last 7 Days</SelectItem>
              <SelectItem value="30d">Last 30 Days</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
            <SelectTrigger className="glass border-none h-9 text-xs sm:text-sm">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="latest">Latest Attempt</SelectItem>
              <SelectItem value="highest">Highest Score</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <div className="glass rounded-2xl p-10 text-center space-y-2">
            <p className="text-sm font-semibold">
              {attempts.length === 0 ? "No quiz attempts yet" : "No attempts match your filters"}
            </p>
            <p className="text-xs text-muted-foreground">
              {attempts.length === 0
                ? "Complete a Daily Quiz to unlock analytics and detailed reviews."
                : "Try adjusting your search or filter selections."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((a) => {
              const pct = Math.round(a.percentage);
              return (
                <div
                  key={a.id}
                  className="glass rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-primary/15 text-primary px-2.5 py-0.5 text-[11px] font-semibold">
                        {a.category}
                      </span>
                      <span className="text-sm font-bold truncate">
                        {a.topic || a.subcategory || a.category}
                      </span>
                      <span className="rounded-full bg-white/40 dark:bg-white/10 px-2 py-0.5 text-[10px] font-medium">
                        {a.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(a.completed_at).toLocaleString()} · Time:{" "}
                      {formatDuration(a.time_taken_seconds)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 justify-between sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-sm font-bold">
                        {a.score} / {a.question_count}
                      </p>
                      <p
                        className={`text-xs font-semibold ${
                          pct >= 75
                            ? "text-[oklch(0.5_0.18_155)]"
                            : pct >= 50
                              ? "text-[oklch(0.55_0.18_65)]"
                              : "text-red-500"
                        }`}
                      >
                        {pct}%
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openReview(a)}
                        className="glass-soft border-none h-8 text-xs"
                      >
                        <Eye className="mr-1 h-3.5 w-3.5" /> Review
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          onRetryQuiz({
                            category: a.category,
                            subcategory: a.subcategory ?? undefined,
                            topic: a.topic ?? undefined,
                            difficulty: a.difficulty,
                            count: a.question_count,
                          })
                        }
                        className="glass-soft border-none h-8 text-xs"
                      >
                        <RotateCcw className="mr-1 h-3.5 w-3.5" /> Retry
                      </Button>
                      <button
                        onClick={() => setConfirmDeleteOne(a)}
                        aria-label="Delete attempt"
                        className="rounded-lg p-1.5 hover:bg-red-100/50 text-muted-foreground hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Detailed Answer Review Dialog */}
      <Dialog open={!!reviewAttempt} onOpenChange={(o) => !o && setReviewAttempt(null)}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Review: {reviewAttempt?.category} —{" "}
              {reviewAttempt?.topic || reviewAttempt?.subcategory}
            </DialogTitle>
            <DialogDescription>
              Score: {reviewAttempt?.score}/{reviewAttempt?.question_count} (
              {Math.round(reviewAttempt?.percentage ?? 0)}%) · {reviewAttempt?.difficulty} ·{" "}
              {formatDuration(reviewAttempt?.time_taken_seconds ?? 0)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1 py-2">
            {loadingReview ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading answers...
              </div>
            ) : reviewAnswers.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                Per-question answers were not recorded for this legacy attempt.
              </p>
            ) : (
              reviewAnswers.map((ans, idx) => (
                <div key={idx} className="glass rounded-2xl p-4 space-y-2">
                  <div className="flex items-start gap-2">
                    {ans.is_correct ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[oklch(0.6_0.18_155)] mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-red-500 mt-0.5" />
                    )}
                    <p className="text-sm font-semibold">
                      {idx + 1}. {ans.question_text}
                    </p>
                  </div>
                  <div className="pl-6 space-y-1 text-xs">
                    <p>
                      <span className="text-muted-foreground">Your answer: </span>
                      <span className="font-medium">
                        {ans.selected_index !== null && ans.options[ans.selected_index]
                          ? ans.options[ans.selected_index]
                          : "Unanswered"}
                      </span>
                    </p>
                    <p>
                      <span className="text-muted-foreground">Correct answer: </span>
                      <span className="font-semibold text-[oklch(0.5_0.18_155)]">
                        {ans.options[ans.correct_index]}
                      </span>
                    </p>
                    {ans.explanation && (
                      <p className="text-muted-foreground">{ans.explanation}</p>
                    )}
                    <button
                      onClick={() => handleExplainAnswer(idx, ans)}
                      disabled={explainingIdx === idx}
                      className="inline-flex items-center gap-1 text-primary font-semibold hover:underline pt-1"
                    >
                      {explainingIdx === idx ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Sparkles className="h-3 w-3" />
                      )}
                      Explain with AI
                    </button>
                    {aiExplanations[idx] && (
                      <div className="glass rounded-xl p-2.5 mt-1 whitespace-pre-wrap">
                        {aiExplanations[idx]}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button onClick={() => setReviewAttempt(null)} className="gradient-primary text-white">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Delete One */}
      <Dialog open={!!confirmDeleteOne} onOpenChange={(o) => !o && setConfirmDeleteOne(null)}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Quiz Record</DialogTitle>
            <DialogDescription>
              Remove this {confirmDeleteOne?.category} attempt from your history?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDeleteOne(null)}
              className="glass-soft border-none"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => confirmDeleteOne && handleDeleteOne(confirmDeleteOne)}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirm Clear All */}
      <Dialog open={confirmClearAll} onOpenChange={setConfirmClearAll}>
        <DialogContent className="glass-strong border-white/40 sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Clear All Quiz History</DialogTitle>
            <DialogDescription>
              This permanently deletes all {attempts.length} recorded quiz attempts and analytics.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmClearAll(false)}
              className="glass-soft border-none"
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleClearAll}>
              Clear All
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
