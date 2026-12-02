// FreeModel Atlas page logic.
// Exports App.page: the state reader and the operations the assistant wraps.
// The page's own buttons call the same methods, so the manual UI and the
// assistant share one set of rules.

import {
  CATALOG_SNAPSHOT_DATE,
  OPENROUTER_FREE_MODELS,
  OPENCODE_ZEN_FREE_MODELS,
  findModel,
  listModels,
  recommend,
} from "./models-data.js";

const state = {
  version: 0,
  pick: null,
  filter: "",
};

const PICK_STORAGE_KEY = "freemodel-atlas-pick";

function loadPick() {
  try {
    const raw = localStorage.getItem(PICK_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && typeof saved.id === "string" && findModel(saved.id)) {
      state.pick = saved;
    }
  } catch {
    // Corrupt or unavailable storage: start with no pick.
  }
}

function storePick() {
  try {
    if (state.pick) {
      localStorage.setItem(PICK_STORAGE_KEY, JSON.stringify(state.pick));
    } else {
      localStorage.removeItem(PICK_STORAGE_KEY);
    }
  } catch {
    // Storage unavailable (e.g. private mode): pick still works in memory.
  }
}

function bump() {
  state.version += 1;
}

function publicModels() {
  return OPENROUTER_FREE_MODELS.map((m) => ({
    id: m.id,
    provider: m.provider,
    context_length: m.context_length,
    tools: m.tools,
    best_for: m.best_for,
    note: m.note,
    price: "$0",
  }));
}

const page = {
  catalogIds() {
    return OPENROUTER_FREE_MODELS.map((m) => m.id);
  },

  getState() {
    return {
      ok: true,
      snapshot_date: CATALOG_SNAPSHOT_DATE,
      free_models_count: OPENROUTER_FREE_MODELS.length,
      opencode_zen_count: OPENCODE_ZEN_FREE_MODELS.length,
      models: publicModels(),
      pick: state.pick,
      filter: state.filter,
      version: state.version,
      page_facts: {
        what_this_site_does:
          "Lists free AI models that cost $0, helps visitors pick one for a task, and saves their pick on this page.",
        what_this_site_cannot_do: [
          "It cannot run a model call itself; the chat assistant runs on the visitor's chosen LLM router.",
          "It cannot guarantee a listed model is still free tomorrow; free models change daily, and this catalog is a snapshot dated 2026-12-02.",
          "It cannot call OpenCode Zen free models; those only work inside the OpenCode client.",
          "It cannot pay for or create API keys; visitors bring their own key in AI model settings.",
        ],
        default_router:
          "Pollinations (free, no key) at https://text.pollinations.ai/openai, one request at a time per IP, at least 45 seconds apart; beyond that it answers 402. Visitors can switch to their own OpenRouter key in AI model settings.",
      },
    };
  },

  listModels(filter) {
    const models = listModels(filter || "");
    return {
      ok: true,
      count: models.length,
      filter: filter || "",
      snapshot_date: CATALOG_SNAPSHOT_DATE,
      models: models.map((m) => ({
        id: m.id,
        provider: m.provider,
        context_length: m.context_length,
        tools: m.tools,
        best_for: m.best_for,
        note: m.note,
        price: "$0",
      })),
    };
  },

  modelDetails(id) {
    const m = findModel(id);
    if (!m) {
      return { ok: false, reason: `No free model with id "${id}" is in this catalog.`, field: "id" };
    }
    return {
      ok: true,
      id: m.id,
      provider: m.provider,
      context_length: m.context_length,
      tools: m.tools,
      best_for: m.best_for,
      note: m.note,
      price: "$0",
      snapshot_date: CATALOG_SNAPSHOT_DATE,
    };
  },

  compareModels(ids) {
    if (!Array.isArray(ids) || ids.length < 2 || ids.length > 3) {
      return { ok: false, reason: "Compare needs 2 or 3 model ids.", field: "ids" };
    }
    const found = [];
    for (const id of ids) {
      const m = findModel(id);
      if (!m) {
        return { ok: false, reason: `No free model with id "${id}" is in this catalog.`, field: "ids" };
      }
      found.push(m);
    }
    return {
      ok: true,
      models: found.map((m) => ({
        id: m.id,
        provider: m.provider,
        context_length: m.context_length,
        tools: m.tools,
        best_for: m.best_for,
        note: m.note,
        price: "$0",
      })),
    };
  },

  recommendModel(task) {
    const t = (task || "").trim();
    if (!t) {
      return { ok: false, reason: "Describe the task first, for example 'reasoning over a long document'.", field: "task" };
    }
    const scored = recommend(t);
    const top = scored[0];
    return {
      ok: true,
      task: t,
      recommendation: {
        id: top.model.id,
        provider: top.model.provider,
        context_length: top.model.context_length,
        tools: top.model.tools,
        best_for: top.model.best_for,
        note: top.model.note,
        price: "$0",
        matched: top.reasons,
      },
      runners_up: scored.slice(1, 3).map((s) => ({
        id: s.model.id,
        provider: s.model.provider,
        context_length: s.model.context_length,
        matched: s.reasons,
      })),
      how: "Deterministic keyword scoring over this site's free-model catalog; no model call was used to pick it.",
      snapshot_date: CATALOG_SNAPSHOT_DATE,
    };
  },

  savePick(id) {
    const m = findModel(id);
    if (!m) {
      return { ok: false, reason: `No free model with id "${id}" is in this catalog.`, field: "id" };
    }
    state.pick = { id: m.id, provider: m.provider, saved_at: new Date().toISOString() };
    storePick();
    bump();
    renderPick();
    return { ok: true, pick: state.pick, version: state.version };
  },

  clearPick() {
    if (!state.pick) {
      return { ok: false, reason: "No pick is saved yet.", field: "pick" };
    }
    const cleared = state.pick;
    state.pick = null;
    storePick();
    bump();
    renderPick();
    return { ok: true, cleared, version: state.version };
  },
};

export const App = { page };

function renderCatalog(filter) {
  const grid = document.querySelector("#model-grid");
  if (!grid) return;
  const models = listModels(filter || "");
  grid.innerHTML = "";
  for (const m of models) {
    const card = document.createElement("article");
    card.className = "model-card";
    card.dataset.modelId = m.id;
    const title = document.createElement("h3");
    title.textContent = m.id;
    const meta = document.createElement("p");
    meta.className = "model-meta";
    meta.textContent = `${m.provider} · ${m.context_length.toLocaleString("en-US")} context · tools: ${m.tools ? "yes" : "no"} · $0`;
    const tags = document.createElement("p");
    tags.className = "model-tags";
    tags.textContent = m.best_for.join(" · ");
    const note = document.createElement("p");
    note.className = "model-note";
    note.textContent = m.note;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Save as my pick";
    btn.addEventListener("click", () => {
      page.savePick(m.id);
    });
    card.append(title, meta, tags, note, btn);
    grid.append(card);
  }
  const count = document.querySelector("#model-count");
  if (count) count.textContent = `${models.length} free models`;
}

function renderPick() {
  const el = document.querySelector("#my-pick");
  if (!el) return;
  if (!state.pick) {
    el.textContent = "No pick saved yet. Ask the assistant for a recommendation, or pick a card below.";
    return;
  }
  el.textContent = `My pick: ${state.pick.id} (${state.pick.provider})`;
}

function renderZen() {
  const el = document.querySelector("#zen-list");
  if (!el) return;
  el.textContent = OPENCODE_ZEN_FREE_MODELS.map((m) => m.id).join(", ") + " — all OpenCode client only.";
}

document.addEventListener("DOMContentLoaded", () => {
  loadPick();
  renderCatalog("");
  renderPick();
  renderZen();
  const filter = document.querySelector("#model-filter");
  if (filter) {
    filter.addEventListener("input", () => {
      state.filter = filter.value;
      renderCatalog(filter.value);
    });
  }
  const clearBtn = document.querySelector("#clear-pick");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      page.clearPick();
    });
  }
  const dateEl = document.querySelector("#snapshot-date");
  if (dateEl) dateEl.textContent = CATALOG_SNAPSHOT_DATE;
});
