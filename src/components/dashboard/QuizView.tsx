import { useEffect, useMemo, useRef, useState } from "react";
import {
  Brain,
  Code2,
  Calculator,
  Globe,
  TrendingUp,
  Sparkles,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Clock,
  CheckCircle2,
  XCircle,
  MinusCircle,
  RotateCcw,
  Home,
  Award,
  AlertTriangle,
  Send,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  QUIZ_CATEGORIES,
  type QuizCategoryId,
  type QuizDifficulty,
} from "@/lib/api/quiz-bank";
import {
  generateQuizSessionQuestions,
  submitQuizAttempt,
  type ActiveQuizQuestion,
  type QuizAttemptRecord,
} from "@/lib/api/quiz";
import { explainQuizAnswer } from "@/lib/api/ai";
import { formatDuration, type Section } from "./types";

export interface QuizLaunchPreset {
  category: QuizCategoryId;
  subcategory?: string;
  topic?: string;
  difficulty?: QuizDifficulty;
  count?: number;
}

interface QuizViewProps {
  userId: string;
  launchPreset?: QuizLaunchPreset | null;
  onClearPreset?: () => void;
  onAttemptSaved: (attempt: QuizAttemptRecord) => void;
  onNavigate: (s: Section) => void;
}

type QuizPhase = "setup" | "instructions" | "active" | "result";

const CATEGORY_ICONS: Record<QuizCategoryId, any> = {
  Java: Code2,
  Aptitude: Calculator,
  GK: Globe,
  Trending: TrendingUp,
  AI: Sparkles,
};

const QUESTION_COUNTS = [5, 10, 15, 20] as const;
const DIFFICULTIES: QuizDifficulty[] = ["Easy", "Medium", "Hard"];

export function QuizView({
  userId,
  launchPreset,
  onClearPreset,
  onAttemptSaved,
  onNavigate,
}: QuizViewProps) {
  const [phase, setPhase] = useState<QuizPhase>("setup");
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [category, setCategory] = useState<QuizCategoryId | null>(null);
  const [subcategory, setSubcategory] = useState<string>("");
  const [aiTopic, setAiTopic] = useState("");
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("Medium");
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [minutesLimit, setMinutesLimit] = useState<number>(10);

  // Active quiz state
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [questions, setQuestions] = useState<ActiveQuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [flaggedIndices, setFlaggedIndices] = useState<Set<number>>(new Set());
  const [secondsLeft, setSecondsLeft] = useState<number>(600);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [resultRecord, setResultRecord] = useState<QuizAttemptRecord | null>(null);

  // AI Explanation on result review
  const [explainingIdx, setExplainingIdx] = useState<number | null>(null);
  const [aiExplanations, setAiExplanations] = useState<Record<number, string>>({});

  const startedAtRef = useRef<number>(0);
  const submittedRef = useRef<boolean>(false);

  const draftKey = `taskflow.quiz.inprogress.${userId}`;

  // Apply external preset (from Retry in History or AI Assistant)
  useEffect(() => {
    if (!launchPreset) return;
    setCategory(launchPreset.category);
    const meta = QUIZ_CATEGORIES.find((c) => c.id === launchPreset.category);
    setSubcategory(launchPreset.subcategory || meta?.subcategories[0] || "Custom Topic");
    if (launchPreset.topic) setAiTopic(launchPreset.topic);
    if (launchPreset.difficulty) setDifficulty(launchPreset.difficulty);
    const cnt = launchPreset.count && QUESTION_COUNTS.includes(launchPreset.count as any)
      ? launchPreset.count
      : 10;
    setQuestionCount(cnt);
    setMinutesLimit(cnt);
    setStep(4);
    setPhase("instructions");
    onClearPreset?.();
  }, [launchPreset, onClearPreset]);

  // Restore unfinished active quiz if refreshed accidentally
  useEffect(() => {
    if (!userId || phase !== "setup") return;
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.questions) && saved.questions.length > 0 && saved.secondsLeft > 0) {
        setCategory(saved.category);
        setSubcategory(saved.subcategory);
        setAiTopic(saved.aiTopic || "");
        setDifficulty(saved.difficulty);
        setQuestionCount(saved.questionCount);
        setMinutesLimit(saved.minutesLimit);
        setQuestions(saved.questions);
        setCurrentIdx(saved.currentIdx ?? 0);
        setSelectedAnswers(saved.selectedAnswers ?? {});
        setFlaggedIndices(new Set(saved.flaggedIndices ?? []));
        setSecondsLeft(saved.secondsLeft);
        startedAtRef.current = saved.startedAt ?? Date.now();
        submittedRef.current = false;
        setPhase("active");
        toast.info("Restored your in-progress quiz");
      }
    } catch {}
  }, [userId]);

  // Save active quiz progress continuously
  useEffect(() => {
    if (phase !== "active" || questions.length === 0) return;
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          category,
          subcategory,
          aiTopic,
          difficulty,
          questionCount,
          minutesLimit,
          questions,
          currentIdx,
          selectedAnswers,
          flaggedIndices: Array.from(flaggedIndices),
          secondsLeft,
          startedAt: startedAtRef.current,
        }),
      );
    } catch {}
  }, [
    phase,
    questions,
    currentIdx,
    selectedAnswers,
    flaggedIndices,
    secondsLeft,
    category,
    subcategory,
    aiTopic,
    difficulty,
    questionCount,
    minutesLimit,
    draftKey,
  ]);

  // Countdown timer
  useEffect(() => {
    if (phase !== "active") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          finalizeQuiz(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  async function startQuiz() {
    if (!category) return;
    if (category === "AI" && !aiTopic.trim()) {
      toast.error("Please enter a custom topic");
      return;
    }

    setLoading(true);
    setLoadError("");
    submittedRef.current = false;
    setAiExplanations({});
    try {
      const qs = await generateQuizSessionQuestions({
        userId,
        category,
        subcategory: category === "AI" ? aiTopic.trim() : subcategory,
        difficulty,
        count: questionCount,
        aiTopic: aiTopic.trim(),
      });
      setQuestions(qs);
      setCurrentIdx(0);
      setSelectedAnswers({});
      setFlaggedIndices(new Set());
      const limitSec = Math.max(60, minutesLimit * 60);
      setSecondsLeft(limitSec);
      startedAtRef.current = Date.now();
      setPhase("active");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to generate quiz questions.";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }

  async function finalizeQuiz(expired = false) {
    if (submittedRef.current || !category || questions.length === 0) return;
    submittedRef.current = true;
    setConfirmSubmitOpen(false);
    try {
      sessionStorage.removeItem(draftKey);
    } catch {}

    const limitSec = Math.max(60, minutesLimit * 60);
    const elapsed = expired
      ? limitSec
      : Math.min(limitSec, Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000)));

    const attempt = await submitQuizAttempt({
      userId,
      category,
      subcategory: category === "AI" ? aiTopic.trim() : subcategory,
      topic: category === "AI" ? aiTopic.trim() : subcategory,
      difficulty,
      questions,
      selectedAnswers,
      flaggedIndices,
      timeTakenSeconds: elapsed,
      durationLimitSeconds: limitSec,
    });

    setResultRecord(attempt);
    setPhase("result");
    onAttemptSaved(attempt);
    if (expired) {
      toast.warning("Time expired — your quiz was submitted automatically.");
    } else {
      toast.success(`Quiz submitted! Score: ${attempt.score}/${attempt.question_count}`);
    }
  }

  function resetToSetup() {
    try {
      sessionStorage.removeItem(draftKey);
    } catch {}
    submittedRef.current = false;
    setPhase("setup");
    setStep(1);
    setCategory(null);
    setSubcategory("");
    setAiTopic("");
    setQuestions([]);
    setSelectedAnswers({});
    setFlaggedIndices(new Set());
    setResultRecord(null);
    setLoadError("");
  }

  function toggleFlag(idx: number) {
    setFlaggedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  async function askAiExplanation(qIdx: number, ans: NonNullable<QuizAttemptRecord["answers"]>[number]) {
    setExplainingIdx(qIdx);
    try {
      const explanation = await explainQuizAnswer({
        question: ans.question_text,
        options: ans.options,
        correctIndex: ans.correct_index,
        selectedIndex: ans.selected_index,
      });
      setAiExplanations((prev) => ({ ...prev, [qIdx]: explanation }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not get AI explanation");
    } finally {
      setExplainingIdx(null);
    }
  }

  const activeCategoryMeta = useMemo(
    () => QUIZ_CATEGORIES.find((c) => c.id === category) ?? null,
    [category],
  );

  // ── PHASE 1: SETUP WIZARD (Steps 1–4) ───────────────────────────────────────
  if (phase === "setup") {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Stepper Header */}
        <div className="glass-strong rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl gradient-primary text-white">
                <Brain className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Daily Quiz Builder</h2>
                <p className="text-xs text-muted-foreground">
                  Step {step} of 4 · Configure category, topic, difficulty & length
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigate("quiz-history")}
              className="glass-soft border-none"
            >
              <History className="mr-1.5 h-4 w-4" /> Quiz History
            </Button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[
              { n: 1, label: "Category" },
              { n: 2, label: "Subcategory" },
              { n: 3, label: "Difficulty" },
              { n: 4, label: "Length & Timer" },
            ].map((s) => (
              <button
                key={s.n}
                type="button"
                disabled={s.n > step && !(s.n === 2 && category)}
                onClick={() => s.n <= step && setStep(s.n as 1 | 2 | 3 | 4)}
                className={`rounded-2xl px-2 py-2 text-xs font-semibold transition ${
                  step === s.n
                    ? "gradient-primary text-white shadow"
                    : s.n < step
                      ? "glass text-primary"
                      : "glass opacity-50"
                }`}
              >
                {s.n}. {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Step 1: Category */}
        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {QUIZ_CATEGORIES.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.id];
              const selected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setCategory(cat.id);
                    setSubcategory(cat.subcategories[0]);
                    setStep(2);
                  }}
                  className={`glass-strong rounded-3xl p-6 text-left flex flex-col gap-3 transition hover:-translate-y-1 hover:shadow-2xl ${
                    selected ? "ring-2 ring-primary" : ""
                  }`}
                >
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-white"
                    style={{ background: cat.color }}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold">{cat.label}</h3>
                    <p className="text-xs text-muted-foreground mt-1">{cat.shortDesc}</p>
                  </div>
                  <span className="mt-auto inline-flex items-center gap-1 text-xs font-semibold text-primary">
                    Select {cat.label} <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Step 2: Subcategory or Custom AI Topic */}
        {step === 2 && activeCategoryMeta && (
          <div className="glass-strong rounded-3xl p-6 space-y-5 animate-float-up">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">
                  {category === "AI"
                    ? "Enter Your Custom Topic"
                    : `Choose ${activeCategoryMeta.label} Subcategory`}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {category === "AI"
                    ? "Groq AI will craft tailored questions with explanations."
                    : "Focus on a specific area or test across the entire category."}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep(1)}
                className="glass-soft border-none"
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Back
              </Button>
            </div>

            {category === "AI" ? (
              <div className="space-y-4">
                <Input
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="e.g. Spring Boot Microservices, React Hooks, System Design, Python..."
                  className="glass-soft h-12 text-sm"
                  autoFocus
                />
                <div className="flex flex-wrap gap-2">
                  {[
                    "Python Data Structures",
                    "Java Streams & Lambdas",
                    "React 19 & TypeScript",
                    "SQL & Indexing",
                    "Cloud & Kubernetes",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAiTopic(preset)}
                      className="glass rounded-full px-3 py-1 text-xs font-medium hover:bg-white/50"
                    >
                      + {preset}
                    </button>
                  ))}
                </div>
                <Button
                  disabled={!aiTopic.trim()}
                  onClick={() => setStep(3)}
                  className="gradient-primary text-white"
                >
                  Continue to Difficulty <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeCategoryMeta.subcategories.map((sub) => (
                  <button
                    key={sub}
                    onClick={() => {
                      setSubcategory(sub);
                      setStep(3);
                    }}
                    className={`glass rounded-2xl p-4 text-left text-sm font-semibold transition hover:bg-white/50 flex items-center justify-between ${
                      subcategory === sub ? "ring-2 ring-primary bg-white/40" : ""
                    }`}
                  >
                    <span className="truncate">{sub}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-primary" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Difficulty */}
        {step === 3 && (
          <div className="glass-strong rounded-3xl p-6 space-y-5 animate-float-up">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Select Difficulty Level</h3>
                <p className="text-xs text-muted-foreground">
                  {activeCategoryMeta?.label} · {category === "AI" ? aiTopic : subcategory}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep(2)}
                className="glass-soft border-none"
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Back
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  level: "Easy" as QuizDifficulty,
                  desc: "Foundational concepts and warm-up problems.",
                  tone: "text-[oklch(0.45_0.16_155)]",
                },
                {
                  level: "Medium" as QuizDifficulty,
                  desc: "Practical scenarios and intermediate reasoning.",
                  tone: "text-[oklch(0.5_0.18_65)]",
                },
                {
                  level: "Hard" as QuizDifficulty,
                  desc: "Deep edge cases, architecture & tricky problems.",
                  tone: "text-[oklch(0.5_0.22_25)]",
                },
              ].map((d) => (
                <button
                  key={d.level}
                  onClick={() => {
                    setDifficulty(d.level);
                    setStep(4);
                  }}
                  className={`glass rounded-3xl p-5 text-left space-y-2 transition hover:-translate-y-0.5 ${
                    difficulty === d.level ? "ring-2 ring-primary bg-white/40" : ""
                  }`}
                >
                  <p className={`text-lg font-bold ${d.tone}`}>{d.level}</p>
                  <p className="text-xs text-muted-foreground">{d.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 4: Number of questions & timer */}
        {step === 4 && (
          <div className="glass-strong rounded-3xl p-6 space-y-6 animate-float-up">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Question Count & Timer</h3>
                <p className="text-xs text-muted-foreground">
                  {activeCategoryMeta?.label} · {category === "AI" ? aiTopic : subcategory} ·{" "}
                  {difficulty}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setStep(3)}
                className="glass-soft border-none"
              >
                <ChevronLeft className="mr-1 h-4 w-4" /> Back
              </Button>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold">Number of Questions</p>
              <div className="grid grid-cols-4 gap-3">
                {QUESTION_COUNTS.map((cnt) => (
                  <button
                    key={cnt}
                    onClick={() => {
                      setQuestionCount(cnt);
                      setMinutesLimit(cnt);
                    }}
                    className={`rounded-2xl py-3 font-bold text-base transition ${
                      questionCount === cnt
                        ? "gradient-primary text-white shadow-md"
                        : "glass hover:bg-white/50"
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">Countdown Timer Duration</p>
                <span className="text-sm font-bold text-primary">{minutesLimit} minutes</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[5, 10, 15, 20, 30].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMinutesLimit(m)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      minutesLimit === m
                        ? "gradient-coral text-white"
                        : "glass hover:bg-white/50"
                    }`}
                  >
                    {m} min
                  </button>
                ))}
              </div>
              <input
                type="range"
                min={2}
                max={45}
                value={minutesLimit}
                onChange={(e) => setMinutesLimit(Number(e.target.value))}
                className="w-full accent-primary mt-2"
              />
            </div>

            <Button
              onClick={() => setPhase("instructions")}
              className="w-full gradient-primary text-white h-11"
            >
              Review Instructions <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    );
  }

  // ── PHASE 2: INSTRUCTIONS & START (Step 5) ──────────────────────────────────
  if (phase === "instructions") {
    return (
      <div className="mx-auto max-w-2xl space-y-5 animate-float-up">
        <div className="glass-strong rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl gradient-primary text-white">
              <Brain className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Ready to Begin?</h2>
              <p className="text-xs text-muted-foreground">
                {activeCategoryMeta?.label} · {category === "AI" ? aiTopic : subcategory}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="glass rounded-2xl p-3">
              <p className="text-xs text-muted-foreground">Questions</p>
              <p className="text-lg font-bold">{questionCount}</p>
            </div>
            <div className="glass rounded-2xl p-3">
              <p className="text-xs text-muted-foreground">Difficulty</p>
              <p className="text-lg font-bold">{difficulty}</p>
            </div>
            <div className="glass rounded-2xl p-3">
              <p className="text-xs text-muted-foreground">Time Limit</p>
              <p className="text-lg font-bold">{minutesLimit}m</p>
            </div>
          </div>

          <ul className="space-y-2 text-xs sm:text-sm text-foreground/85 glass rounded-2xl p-4">
            <li>• One question is shown at a time. Navigate freely with Previous & Next.</li>
            <li>• Flag tricky questions for review before submitting.</li>
            <li>• Correct answers & explanations are revealed only after final submission.</li>
            <li>• Your progress auto-saves in case of an accidental refresh.</li>
            <li>• When the countdown timer reaches 0:00, your quiz submits automatically.</li>
          </ul>

          {loadError && (
            <div className="glass rounded-2xl p-3 border border-red-400/50 text-xs text-red-500">
              {loadError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <Button
              variant="outline"
              onClick={() => setPhase("setup")}
              disabled={loading}
              className="glass-soft border-none sm:flex-1"
            >
              <ChevronLeft className="mr-1 h-4 w-4" /> Edit Setup
            </Button>
            <Button
              onClick={startQuiz}
              disabled={loading}
              className="gradient-primary text-white sm:flex-[2] h-11"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Preparing {questionCount} Questions...
                </>
              ) : (
                <>Start Quiz</>
              )}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ── PHASE 3: ACTIVE QUIZ RUNNER (Steps 6–12) ────────────────────────────────
  if (phase === "active" && questions.length > 0) {
    const q = questions[currentIdx];
    const answeredCount = Object.keys(selectedAnswers).length;
    const remainingCount = questions.length - answeredCount;
    const isFlagged = flaggedIndices.has(currentIdx);
    const lowTime = secondsLeft <= 60;

    return (
      <div className="mx-auto max-w-4xl grid gap-6 lg:grid-cols-[1fr_260px]">
        <div className="glass-strong rounded-3xl p-5 sm:p-7 space-y-5">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-primary/15 text-primary px-3 py-1">
                {activeCategoryMeta?.label} · {difficulty}
              </span>
              <span className="text-muted-foreground">
                Q {currentIdx + 1} / {questions.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono ${
                  lowTime
                    ? "bg-red-500/20 text-red-500 animate-pulse"
                    : "glass text-foreground"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
              </span>
              <button
                type="button"
                onClick={() => toggleFlag(currentIdx)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 transition ${
                  isFlagged
                    ? "bg-[oklch(0.82_0.16_65/0.5)] text-[oklch(0.42_0.18_60)]"
                    : "glass hover:bg-white/50 text-muted-foreground"
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {isFlagged ? "Flagged" : "Flag"}
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/30">
              <div
                className="h-full gradient-primary transition-all"
                style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-muted-foreground">
              <span>{answeredCount} answered</span>
              <span>{remainingCount} remaining</span>
            </div>
          </div>

          {/* Question */}
          <h3 className="text-lg sm:text-xl font-bold leading-snug">{q.q}</h3>

          {/* Options (no correct/incorrect reveal before submission!) */}
          <div className="grid gap-3">
            {q.opts.map((opt, i) => {
              const selected = selectedAnswers[currentIdx] === i;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() =>
                    setSelectedAnswers((prev) => ({
                      ...prev,
                      [currentIdx]: i,
                    }))
                  }
                  className={`glass flex items-center gap-3 rounded-2xl border-2 p-4 text-left text-sm font-medium transition ${
                    selected
                      ? "border-primary bg-primary/15 shadow-sm"
                      : "border-transparent hover:bg-white/40 dark:hover:bg-white/10"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      selected
                        ? "gradient-primary text-white"
                        : "bg-white/40 dark:bg-white/10 text-muted-foreground"
                    }`}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Prev / Clear / Next / Submit */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <Button
              variant="outline"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="glass-soft border-none"
            >
              <ChevronLeft className="mr-1 h-4 w-4" /> Previous
            </Button>

            <div className="flex items-center gap-2">
              {typeof selectedAnswers[currentIdx] === "number" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setSelectedAnswers((prev) => {
                      const next = { ...prev };
                      delete next[currentIdx];
                      return next;
                    })
                  }
                  className="text-xs text-muted-foreground"
                >
                  Clear Choice
                </Button>
              )}

              {currentIdx + 1 < questions.length ? (
                <Button
                  onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                  className="gradient-primary text-white"
                >
                  Next <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="gradient-coral text-white"
                >
                  <Send className="mr-1.5 h-4 w-4" /> Submit Quiz
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Question Palette Sidebar */}
        <div className="glass-strong rounded-3xl p-5 space-y-4 h-fit">
          <div>
            <h4 className="text-sm font-bold">Question Navigator</h4>
            <p className="text-[11px] text-muted-foreground">
              Tap any number to jump directly
            </p>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((_, i) => {
              const isCurr = i === currentIdx;
              const isAns = typeof selectedAnswers[i] === "number";
              const isFlg = flaggedIndices.has(i);
              return (
                <button
                  key={i}
                  onClick={() => setCurrentIdx(i)}
                  className={`relative flex h-9 items-center justify-center rounded-xl text-xs font-bold transition ${
                    isCurr
                      ? "gradient-primary text-white ring-2 ring-primary/40"
                      : isAns
                        ? "bg-[oklch(0.78_0.16_155/0.45)] text-[oklch(0.32_0.15_155)] dark:text-white"
                        : "glass hover:bg-white/50"
                  }`}
                >
                  {i + 1}
                  {isFlg && (
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[oklch(0.78_0.16_65)] ring-2 ring-white" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5 text-[11px] text-muted-foreground pt-2 border-t border-white/25">
            <div className="flex justify-between">
              <span>Answered</span>
              <span className="font-semibold text-foreground">{answeredCount}</span>
            </div>
            <div className="flex justify-between">
              <span>Unanswered</span>
              <span className="font-semibold text-foreground">{remainingCount}</span>
            </div>
            <div className="flex justify-between">
              <span>Flagged for review</span>
              <span className="font-semibold text-foreground">{flaggedIndices.size}</span>
            </div>
          </div>

          <Button
            onClick={() => setConfirmSubmitOpen(true)}
            className="w-full gradient-coral text-white"
          >
            Finish & Submit
          </Button>
        </div>

        {/* Submit Confirmation Dialog */}
        <Dialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
          <DialogContent className="glass-strong border-white/40 sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-[oklch(0.78_0.16_65)]" />
                Submit Quiz?
              </DialogTitle>
              <DialogDescription>
                Once submitted, answers are locked and your score will be recorded.
              </DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-3 gap-2 py-2 text-center">
              <div className="glass rounded-2xl p-3">
                <p className="text-xs text-muted-foreground">Answered</p>
                <p className="text-lg font-bold">{answeredCount}</p>
              </div>
              <div className="glass rounded-2xl p-3">
                <p className="text-xs text-muted-foreground">Unanswered</p>
                <p className="text-lg font-bold text-amber-500">{remainingCount}</p>
              </div>
              <div className="glass rounded-2xl p-3">
                <p className="text-xs text-muted-foreground">Flagged</p>
                <p className="text-lg font-bold text-primary">{flaggedIndices.size}</p>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setConfirmSubmitOpen(false)}
                className="glass-soft border-none"
              >
                Continue Quiz
              </Button>
              <Button onClick={() => finalizeQuiz(false)} className="gradient-primary text-white">
                Confirm Submit
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ── PHASE 4: RESULT PAGE & QUESTION-BY-QUESTION REVIEW (Step 13) ────────────
  if (phase === "result" && resultRecord) {
    const pct = Math.round(resultRecord.percentage);
    const perfLevel =
      pct >= 90
        ? "Master"
        : pct >= 75
          ? "Proficient"
          : pct >= 50
            ? "Developing"
            : "Needs Practice";

    return (
      <div className="mx-auto max-w-4xl space-y-6 animate-float-up">
        {/* Summary Card */}
        <div className="glass-strong rounded-3xl p-6 sm:p-8 text-center space-y-5">
          <Award className="mx-auto h-14 w-14 text-[oklch(0.7_0.2_320)]" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {resultRecord.category} · {resultRecord.topic || resultRecord.subcategory} ·{" "}
              {resultRecord.difficulty}
            </p>
            <h2 className="mt-1 text-4xl font-bold">
              {resultRecord.score} / {resultRecord.question_count} ({pct}%)
            </h2>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">
              Performance Level: <span className="text-primary">{perfLevel}</span>
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
            <div className="glass rounded-2xl p-3">
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="text-lg font-bold">{resultRecord.question_count}</p>
            </div>
            <div className="glass rounded-2xl p-3">
              <p className="text-xs text-muted-foreground">Correct</p>
              <p className="text-lg font-bold text-[oklch(0.55_0.18_155)]">
                {resultRecord.correct_count}
              </p>
            </div>
            <div className="glass rounded-2xl p-3">
              <p className="text-xs text-muted-foreground">Incorrect</p>
              <p className="text-lg font-bold text-[oklch(0.58_0.22_25)]">
                {resultRecord.incorrect_count}
              </p>
            </div>
            <div className="glass rounded-2xl p-3">
              <p className="text-xs text-muted-foreground">Unanswered</p>
              <p className="text-lg font-bold text-amber-500">
                {resultRecord.unanswered_count}
              </p>
            </div>
            <div className="glass rounded-2xl p-3 col-span-2 sm:col-span-1">
              <p className="text-xs text-muted-foreground">Time Taken</p>
              <p className="text-lg font-bold">{formatDuration(resultRecord.time_taken_seconds)}</p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            <Button
              onClick={() => setPhase("instructions")}
              className="gradient-primary text-white"
            >
              <RotateCcw className="mr-1.5 h-4 w-4" /> Retry Quiz
            </Button>
            <Button
              variant="outline"
              onClick={resetToSetup}
              className="glass-soft border-none"
            >
              New Quiz
            </Button>
            <Button
              variant="outline"
              onClick={() => onNavigate("quiz-history")}
              className="glass-soft border-none"
            >
              <History className="mr-1.5 h-4 w-4" /> View History
            </Button>
            <Button
              variant="outline"
              onClick={() => onNavigate("dashboard")}
              className="glass-soft border-none"
            >
              <Home className="mr-1.5 h-4 w-4" /> Dashboard
            </Button>
          </div>
        </div>

        {/* Question-by-question review */}
        <div className="glass-strong rounded-3xl p-5 sm:p-6 space-y-4">
          <h3 className="text-lg font-bold">Question-by-Question Review</h3>
          {(resultRecord.answers ?? []).map((ans, idx) => (
            <div key={idx} className="glass rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  {ans.is_correct ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-[oklch(0.6_0.18_155)] mt-0.5" />
                  ) : ans.selected_index === null ? (
                    <MinusCircle className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-red-500 mt-0.5" />
                  )}
                  <p className="text-sm sm:text-base font-semibold">
                    {idx + 1}. {ans.question_text}
                  </p>
                </div>
                {ans.is_flagged && (
                  <span className="shrink-0 rounded-full bg-[oklch(0.82_0.16_65/0.4)] px-2.5 py-0.5 text-[10px] font-semibold">
                    Flagged
                  </span>
                )}
              </div>

              <div className="grid gap-2 sm:grid-cols-2 pl-7">
                {ans.options.map((opt, optIdx) => {
                  const isCorrectOpt = optIdx === ans.correct_index;
                  const isUserOpt = optIdx === ans.selected_index;
                  return (
                    <div
                      key={optIdx}
                      className={`rounded-xl px-3 py-2 text-xs sm:text-sm border ${
                        isCorrectOpt
                          ? "border-[oklch(0.65_0.2_155)] bg-[oklch(0.8_0.18_155/0.25)] font-semibold"
                          : isUserOpt
                            ? "border-red-400 bg-red-500/15"
                            : "border-white/25 bg-white/20 dark:bg-white/5"
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}. {opt}
                      {isCorrectOpt && " ✓"}
                      {isUserOpt && !isCorrectOpt && " (Your answer)"}
                    </div>
                  );
                })}
              </div>

              <div className="pl-7 space-y-2">
                <p className="text-xs text-muted-foreground">
                  <strong className="text-foreground">Explanation:</strong> {ans.explanation}
                </p>

                <button
                  type="button"
                  onClick={() => askAiExplanation(idx, ans)}
                  disabled={explainingIdx === idx}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  {explainingIdx === idx ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Explain with AI
                </button>

                {aiExplanations[idx] && (
                  <div className="glass rounded-xl p-3 text-xs whitespace-pre-wrap border border-primary/25">
                    {aiExplanations[idx]}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

export default QuizView;
