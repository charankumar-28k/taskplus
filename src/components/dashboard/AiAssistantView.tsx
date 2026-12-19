import { useMemo, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  Loader2,
  Trash2,
  Brain,
  Code2,
  BarChart3,
  Rocket,
  Compass,
  HelpCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  callGroqChat,
  analyzeQuizPerformanceWithAI,
  writeProjectDescription,
  type AiChatMessage,
} from "@/lib/api/ai";
import { computeQuizAnalytics, type QuizAttemptRecord } from "@/lib/api/quiz";
import type { SkillItem } from "@/lib/api/portfolio";
import type { Section } from "./types";
import type { QuizLaunchPreset } from "./QuizView";

interface AiAssistantViewProps {
  skills: SkillItem[];
  attempts: QuizAttemptRecord[];
  onLaunchQuiz: (preset: QuizLaunchPreset) => void;
  onNavigate: (s: Section) => void;
}

export function AiAssistantView({
  skills,
  attempts,
  onLaunchQuiz,
  onNavigate,
}: AiAssistantViewProps) {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Quick Custom Quiz Launcher
  const [quizTopic, setQuizTopic] = useState("");
  // Quick Project Description Helper
  const [projTitle, setProjTitle] = useState("");
  const [projTech, setProjTech] = useState("");

  const bottomRef = useRef<HTMLDivElement>(null);
  const analytics = useMemo(() => computeQuizAnalytics(attempts), [attempts]);

  async function sendPrompt(text: string) {
    const clean = text.trim();
    if (!clean || loading) return;
    const next: AiChatMessage[] = [...messages, { role: "user", content: clean }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const reply = await callGroqChat(next);
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 80);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI request failed");
    } finally {
      setLoading(false);
    }
  }

  async function runPerformanceAnalysis() {
    if (loading) return;
    setMessages((prev) => [
      ...prev,
      { role: "user", content: "Analyze my quiz performance and recommend next learning topics." },
    ]);
    setLoading(true);
    try {
      const reply = await analyzeQuizPerformanceWithAI({
        totalAttempts: analytics.totalAttempts,
        avgPct: analytics.avgPercentage,
        bestPct: analytics.bestPercentage,
        strongTopics: analytics.strongTopics.map((t) => `${t.topic} (${t.avgPct}%)`),
        weakTopics: analytics.weakTopics.map((t) => `${t.topic} (${t.avgPct}%)`),
        skills: skills.map((s) => s.name),
      });
      setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI analysis failed");
    } finally {
      setLoading(false);
    }
  }

  async function runProjectHelper(e: React.FormEvent) {
    e.preventDefault();
    if (!projTitle.trim() || loading) return;
    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: `Write a portfolio project description for "${projTitle}" (${projTech || "Full-Stack"}).`,
      },
    ]);
    setLoading(true);
    try {
      const desc = await writeProjectDescription({
        title: projTitle.trim(),
        techStack: projTech
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        status: "Completed",
      });
      setMessages((prev) => [...prev, { role: "assistant", content: desc }]);
      setProjTitle("");
      setProjTech("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "AI request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      {/* Left Quick Workflows */}
      <div className="space-y-4">
        {/* Quick Custom Quiz */}
        <div className="glass-strong rounded-3xl p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" /> Generate Custom Quiz
          </h3>
          <Input
            className="glass-soft text-xs"
            value={quizTopic}
            onChange={(e) => setQuizTopic(e.target.value)}
            placeholder="Enter any topic (e.g. Java Multithreading)"
          />
          <Button
            size="sm"
            disabled={!quizTopic.trim()}
            onClick={() =>
              onLaunchQuiz({
                category: "AI",
                topic: quizTopic.trim(),
                difficulty: "Medium",
                count: 10,
              })
            }
            className="w-full gradient-primary text-white text-xs"
          >
            Launch AI Quiz
          </Button>
        </div>

        {/* One-Click AI Mentors */}
        <div className="glass-strong rounded-3xl p-5 space-y-2">
          <h3 className="text-sm font-bold mb-2 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> Smart Actions
          </h3>

          <button
            onClick={() =>
              sendPrompt(
                "Explain Java OOP principles (Encapsulation, Inheritance, Polymorphism, Abstraction) with concise code examples.",
              )
            }
            className="glass w-full rounded-2xl p-3 text-left text-xs font-medium hover:bg-white/50 flex items-center gap-2.5"
          >
            <Code2 className="h-4 w-4 text-primary shrink-0" />
            Explain Java Concepts
          </button>

          <button
            onClick={runPerformanceAnalysis}
            className="glass w-full rounded-2xl p-3 text-left text-xs font-medium hover:bg-white/50 flex items-center gap-2.5"
          >
            <BarChart3 className="h-4 w-4 text-primary shrink-0" />
            Analyze My Quiz Performance
          </button>

          <button
            onClick={() =>
              sendPrompt(
                `My current skills are: ${
                  skills.map((s) => `${s.name} (${s.level}%)`).join(", ") || "none listed yet"
                }. Suggest 5 high-value skills I should improve or learn next.`,
              )
            }
            className="glass w-full rounded-2xl p-3 text-left text-xs font-medium hover:bg-white/50 flex items-center gap-2.5"
          >
            <Compass className="h-4 w-4 text-primary shrink-0" />
            Suggest Skills & Learning Topics
          </button>

          <button
            onClick={() => onNavigate("quiz-history")}
            className="glass w-full rounded-2xl p-3 text-left text-xs font-medium hover:bg-white/50 flex items-center gap-2.5"
          >
            <HelpCircle className="h-4 w-4 text-primary shrink-0" />
            Review Incorrect Quiz Answers
          </button>
        </div>

        {/* Project Description Writer */}
        <form onSubmit={runProjectHelper} className="glass-strong rounded-3xl p-5 space-y-2.5">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Rocket className="h-4 w-4 text-primary" /> Write Project Description
          </h3>
          <Input
            className="glass-soft text-xs"
            value={projTitle}
            onChange={(e) => setProjTitle(e.target.value)}
            placeholder="Project title"
          />
          <Input
            className="glass-soft text-xs"
            value={projTech}
            onChange={(e) => setProjTech(e.target.value)}
            placeholder="Tech stack (e.g. React, Java, Postgres)"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!projTitle.trim() || loading}
            className="w-full gradient-coral text-white text-xs"
          >
            Generate Description
          </Button>
        </form>
      </div>

      {/* Main AI Chat Workspace */}
      <div className="glass-strong rounded-3xl p-5 sm:p-6 flex flex-col h-[640px]">
        <div className="flex items-center justify-between pb-3 border-b border-white/25">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold">TaskFlow AI Mentor</h3>
              <p className="text-[11px] text-muted-foreground">
                Powered by Groq · Server-side API proxy (no keys exposed)
              </p>
            </div>
          </div>
          {messages.length > 0 && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setMessages([])}
              className="text-xs text-muted-foreground hover:text-red-500"
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" /> Clear
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-3">
              <Sparkles className="h-10 w-10 text-primary" />
              <p className="text-base font-bold">How can I help you learn & build today?</p>
              <p className="text-xs text-muted-foreground max-w-md">
                Ask about Java concepts, request quiz performance analysis, get skill
                recommendations, or draft crisp project descriptions using the tools on the left.
              </p>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                    m.role === "user"
                      ? "gradient-primary text-white rounded-br-sm"
                      : "glass rounded-bl-sm"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="flex justify-start">
              <div className="glass rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" /> Thinking...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="pt-3 border-t border-white/25 flex items-center gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a Java question, request study tips, or brainstorm a project..."
            className="glass-soft flex-1"
            disabled={loading}
          />
          <Button
            type="submit"
            disabled={!input.trim() || loading}
            className="gradient-primary text-white"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
