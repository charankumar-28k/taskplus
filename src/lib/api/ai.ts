export type AiChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export interface GeneratedQuizQuestion {
  q: string;
  opts: [string, string, string, string];
  a: number;
  explanation: string;
}

const GROQ_PROXY_URL = "/api/groq/openai/v1/chat/completions";
const DEFAULT_MODEL = "openai/gpt-oss-20b";

const TUTOR_SYSTEM_PROMPT = `You are TaskFlow AI — an expert full-stack software engineering mentor, Java/DSA coach, and learning analyst.
You help users with:
- Explaining Java & programming concepts clearly with concise examples
- Explaining incorrect quiz answers step-by-step
- Recommending personalized learning topics and skills to improve
- Analyzing quiz performance and spotting weak/strong areas
- Writing crisp, professional portfolio project descriptions

Keep answers accurate, structured, and actionable. Use bullet points and short code blocks when helpful.`;

export async function callGroqChat(
  messages: AiChatMessage[],
  opts?: { systemPrompt?: string; maxTokens?: number; temperature?: number },
): Promise<string> {
  const res = await fetch(GROQ_PROXY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      reasoning_effort: "low",
      messages: [
        { role: "system", content: opts?.systemPrompt ?? TUTOR_SYSTEM_PROMPT },
        ...messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: opts?.temperature ?? 0.6,
      max_tokens: opts?.maxTokens ?? 2048,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string } })?.error?.message ?? `AI API error (${res.status})`,
    );
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new Error("Empty response from AI assistant.");
  }
  return content.trim();
}

export async function generateCustomQuizQuestions(params: {
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
  count: number;
}): Promise<GeneratedQuizQuestion[]> {
  const { topic, difficulty, count } = params;
  const prompt = `Generate exactly ${count} ${difficulty}-level multiple-choice quiz questions about "${topic}".
Return ONLY a valid JSON array (no markdown fences, no commentary).
Each element must strictly follow:
{"q":"question text","opts":["Option A","Option B","Option C","Option D"],"a":0,"explanation":"brief explanation of why the answer is correct"}
Rules:
- Exactly 4 distinct options in "opts".
- "a" is the 0-based integer index (0, 1, 2, or 3) of the correct option.
- "explanation" must be 1-2 clear sentences.
- Do not repeat questions.`;

  const res = await fetch(GROQ_PROXY_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      reasoning_effort: "low",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.6,
      max_tokens: Math.max(4096, count * 350),
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { error?: { message?: string } })?.error?.message ?? `Groq API error (${res.status})`,
    );
  }

  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content ?? "";
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) {
    throw new Error("Could not parse quiz questions from AI response.");
  }

  const parsed = JSON.parse(match[0]) as unknown[];
  const valid = parsed
    .filter(
      (item): item is GeneratedQuizQuestion =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as GeneratedQuizQuestion).q === "string" &&
        Array.isArray((item as GeneratedQuizQuestion).opts) &&
        (item as GeneratedQuizQuestion).opts.length === 4 &&
        (item as GeneratedQuizQuestion).opts.every((o) => typeof o === "string" && o.trim() !== "") &&
        typeof (item as GeneratedQuizQuestion).a === "number" &&
        Number.isInteger((item as GeneratedQuizQuestion).a) &&
        (item as GeneratedQuizQuestion).a >= 0 &&
        (item as GeneratedQuizQuestion).a < 4,
    )
    .map((item) => ({
      q: item.q.trim(),
      opts: item.opts.map((o) => o.trim()) as [string, string, string, string],
      a: item.a,
      explanation:
        typeof item.explanation === "string" && item.explanation.trim()
          ? item.explanation.trim()
          : `The correct answer is "${item.opts[item.a]}".`,
    }));

  if (valid.length === 0) {
    throw new Error("AI returned invalid question format. Please try again.");
  }
  return valid.slice(0, count);
}

export async function explainQuizAnswer(params: {
  question: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number | null;
}): Promise<string> {
  const { question, options, correctIndex, selectedIndex } = params;
  const userChoice =
    selectedIndex !== null && options[selectedIndex]
      ? options[selectedIndex]
      : "No answer selected";
  const correctChoice = options[correctIndex] ?? "N/A";
  return callGroqChat([
    {
      role: "user",
      content: `Explain this quiz question clearly:
Question: ${question}
Options: ${options.map((o, i) => `${i + 1}. ${o}`).join(" | ")}
My answer: ${userChoice}
Correct answer: ${correctChoice}

Explain why the correct answer is right, and if my answer was wrong, explain the misconception briefly.`,
    },
  ]);
}

export async function writeProjectDescription(params: {
  title: string;
  techStack: string[];
  status: string;
  notes?: string;
}): Promise<string> {
  return callGroqChat(
    [
      {
        role: "user",
        content: `Write a crisp, compelling 2-3 sentence developer portfolio project description for:
Title: ${params.title || "Untitled Project"}
Tech Stack: ${params.techStack.join(", ") || "Modern web stack"}
Status: ${params.status}
${params.notes ? `Notes: ${params.notes}` : ""}

Return only the description text without quotes or markdown headings.`,
      },
    ],
    { maxTokens: 512 },
  );
}

export async function analyzeQuizPerformanceWithAI(summary: {
  totalAttempts: number;
  avgPct: number;
  bestPct: number;
  strongTopics: string[];
  weakTopics: string[];
  skills: string[];
}): Promise<string> {
  return callGroqChat([
    {
      role: "user",
      content: `Analyze my learning & quiz performance and give concrete next-step recommendations:
- Total quizzes attempted: ${summary.totalAttempts}
- Average score: ${summary.avgPct}%
- Highest score: ${summary.bestPct}%
- Strong topics: ${summary.strongTopics.join(", ") || "Not enough data yet"}
- Weak topics: ${summary.weakTopics.join(", ") || "None identified yet"}
- Current portfolio skills: ${summary.skills.join(", ") || "None listed"}

Provide:
1. Quick performance diagnosis
2. Top 3 recommended learning topics next
3. Top 3 skills to strengthen or add`,
    },
  ]);
}
