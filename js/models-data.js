// Free-model catalog for FreeModel Atlas.
// Source: OpenRouter /api/v1/models + ftb scan, verified 2026-12-02.
// Every entry is priced exactly $0 for prompt and completion in that catalog.
// Free models change daily; this is a snapshot dated 2026-12-02. The assistant
// says so when it answers, and never invents a model that is not listed here.

export const CATALOG_SNAPSHOT_DATE = "2026-12-02";

export const OPENROUTER_FREE_MODELS = [
  {
    id: "openrouter/scaledown/toolcall:free",
    provider: "ScaleDown",
    context_length: 1000000,
    tools: true,
    best_for: ["tool calling"],
    note: "Built for tool calls; it only answers when a tools array is supplied.",
  },
  {
    id: "openrouter/baidu/ernie-5.5-flash-preview:free",
    provider: "Baidu",
    context_length: 1024000,
    tools: true,
    best_for: ["fast", "general chat", "long context"],
    note: "Fast preview model with a very long context window.",
  },
  {
    id: "openrouter/liquid/lfm-3-1.7b:free",
    provider: "Liquid",
    context_length: 262144,
    tools: true,
    best_for: ["fast", "general chat", "lightweight"],
    note: "Small and fast; verified live on 2026-12-02 (probe returned PONG).",
  },
  {
    id: "openrouter/recursive/flint-v1.0:free",
    provider: "Recursive",
    context_length: 262144,
    tools: true,
    best_for: ["general chat"],
    note: "General-purpose chat model.",
  },
  {
    id: "openrouter/nvidia/nemotron-3.5-super-vl:free",
    provider: "NVIDIA",
    context_length: 1000000,
    tools: true,
    best_for: ["vision", "long context", "general chat"],
    note: "Vision-language model; handles images as well as text.",
  },
  {
    id: "openrouter/nvidia/nemotron-3.5-lightning:free",
    provider: "NVIDIA",
    context_length: 1000000,
    tools: true,
    best_for: ["fast", "long context", "general chat"],
    note: "Fast model with a very long context window.",
  },
  {
    id: "openrouter/nvidia/nemotron-3-ultra-550b-a55b:free",
    provider: "NVIDIA",
    context_length: 1000000,
    tools: true,
    best_for: ["capable", "long context", "general chat"],
    note: "The largest free model in this catalog; strongest general capability.",
  },
  {
    id: "openrouter/nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    provider: "NVIDIA",
    context_length: 256000,
    tools: true,
    best_for: ["reasoning", "general chat"],
    note: "Reasoning-tuned model; best of this catalog for step-by-step problems.",
  },
  {
    id: "openrouter/google/gemma-4-26b-a4b-it:free",
    provider: "Google",
    context_length: 262144,
    tools: true,
    best_for: ["general chat", "instruction following"],
    note: "Instruction-tuned Gemma model.",
  },
  {
    id: "openrouter/google/gemma-4-31b-it:free",
    provider: "Google",
    context_length: 262144,
    tools: true,
    best_for: ["general chat", "instruction following"],
    note: "Instruction-tuned Gemma model.",
  },
  {
    id: "openrouter/openrouter/free",
    provider: "OpenRouter",
    context_length: 200000,
    tools: true,
    best_for: ["general chat", "auto"],
    note: "Meta-router: OpenRouter picks a free model for each request.",
  },
];

// OpenCode Zen free models. They are free, but the Zen docs restrict them to the
// OpenCode client, so this site's router cannot call them. They are listed here
// so visitors know they exist; the assistant says they need OpenCode.
export const OPENCODE_ZEN_FREE_MODELS = [
  { id: "opencode/big-pickle", note: "OpenCode client only." },
  { id: "opencode/deepseek-v4.1-flash-free", note: "OpenCode client only." },
  { id: "opencode/flint-40b-free", note: "OpenCode client only." },
  { id: "opencode/hy4-flash-free", note: "OpenCode client only." },
  { id: "opencode/iceman-free", note: "OpenCode client only." },
  { id: "opencode/mimo-v2.6-flash-free", note: "OpenCode client only." },
  { id: "opencode/nemotron-3.5-lightning-free", note: "OpenCode client only." },
  { id: "opencode/nemotron-3.5-super-vl-free", note: "OpenCode client only." },
  { id: "opencode/seaglass-alpha-free", note: "OpenCode client only." },
  { id: "opencode/jev-1.13-free", note: "OpenCode client only; not a chat model." },
];

export function findModel(id) {
  return OPENROUTER_FREE_MODELS.find((m) => m.id === id) || null;
}

export function listModels(filter) {
  const f = (filter || "").trim().toLowerCase();
  if (!f) return [...OPENROUTER_FREE_MODELS];
  return OPENROUTER_FREE_MODELS.filter((m) => {
    const hay = [m.id, m.provider, m.best_for.join(" "), m.note].join(" ").toLowerCase();
    return f.split(/\s+/).every((w) => hay.includes(w));
  });
}

// Deterministic recommendation: score each model against keywords in the task.
// No model call, no guessing; ties break toward larger context, then by id.
const TASK_KEYWORDS = {
  reasoning: ["reason", "math", "logic", "proof", "solve", "step by step", "puzzle"],
  vision: ["image", "picture", "photo", "vision", "look at", "screenshot", "diagram"],
  "tool calling": ["tool", "function call", "agent", "call a tool", "api call"],
  fast: ["fast", "quick", "short", "snappy"],
  "long context": ["long", "large document", "book", "codebase", "many pages", "huge file"],
  capable: ["hard", "complex", "difficult", "best", "strongest", "smartest"],
  "general chat": ["chat", "talk", "write", "email", "summar", "explain", "help"],
};

export function recommend(task) {
  const text = (task || "").toLowerCase();
  const scored = OPENROUTER_FREE_MODELS.map((m) => {
    let score = 0;
    const reasons = [];
    for (const tag of m.best_for) {
      const words = TASK_KEYWORDS[tag] || [];
      for (const w of words) {
        if (text.includes(w)) {
          score += 1;
          if (!reasons.includes(tag)) reasons.push(tag);
        }
      }
    }
    return { model: m, score, reasons };
  });
  scored.sort((a, b) => b.score - a.score || b.model.context_length - a.model.context_length || (a.model.id < b.model.id ? -1 : 1));
  return scored;
}
