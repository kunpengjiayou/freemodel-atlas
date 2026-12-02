# FreeModel Atlas

An open agentic website that lists free AI models costing $0, recommends one for a task, and saves the visitor's pick.

Built for the [Open Agentic Web Challenge 2027](https://cognizant-agenticweb.devpost.com/) (Cognizant, prize pool $10,000+). It conforms to the [open agentic web spec](https://github.com/cognizant-ai-labs/agentic-web) (MVP Profile 0.3): a public `agent-manifest.json`, a network definition, and a browser runtime that runs the agent network in the page.

## Live site

https://kunpengjiayou.github.io/freemodel-atlas/

## What it does

- **Lists 11 free OpenRouter models** (all $0 prompt + $0 completion), with context length, capabilities and strengths — plus 10 OpenCode Zen free models (OpenCode-client-only). Snapshot dated 2026-12-02.
- **Recommends a model** for a task (deterministic keyword scoring — no model call needed for the recommendation itself).
- **Compares models** side by side and shows details for one model.
- **Saves the visitor's pick** in the browser (localStorage), so the choice survives reloads.

## The agent network

Two agents, defined in `freemodel_atlas.hocon` and compiled to `freemodel_atlas.network.json`:

- **atlas** (front man) — talks to the visitor, reads the catalog, recommends, saves picks.
- **scout** (specialist) — answers catalog questions (context lengths, tool support, vision, reasoning) from the model data.

Website tools (`site-actions.js`, 7 total):

| Tool | Effect | What it does |
|---|---|---|
| `get_site_state` | read | Catalog, saved pick, page version |
| `list_models` | read | All free models, optionally filtered |
| `model_details` | read | One model by id |
| `compare_models` | read | Two or more models side by side |
| `recommend_model` | read | Best free model for a task |
| `save_pick` | write | Save a model as the visitor's pick (only when asked) |
| `clear_pick` | write | Clear the saved pick (only when asked) |

No irreversible actions. The network's peer policy is `closed` — it calls no partner sites.

## Inference

The site publishes a **publisher-funded default router** (Pollinations, `https://text.pollinations.ai/openai`, free, no key, CORS-enabled) so the assistant works with no setup. Visitors can also bring their own key (BYOK) — OpenRouter is prefilled — in the **⚙ AI model settings** panel. Keys stay in the visitor's browser.

Note: the free Pollinations tier allows one request at a time per IP, at least 45 seconds apart; beyond that it returns 402. If it is busy, use the BYOK panel with a free OpenRouter key.

## Run locally

```sh
node ../reference/skills/agentify-website/scripts/serve_site.mjs . --port 8080
# then open http://127.0.0.1:8080/
```

## Tests

```sh
node --test "tests/*.test.mjs"
```

8 tests: network validation and grounding rules, manifest/action match, shared-write caller rules, front-agent read via a website tool, write changes state and refuses unknown ids, recommend/compare/details, dialog words, no template text left.

## Rebuild the network

After editing `freemodel_atlas.hocon` or `agent-manifest.json`:

```sh
node ../reference/skills/agentify-website/scripts/build_network.mjs freemodel_atlas.hocon --manifest agent-manifest.json
node ../reference/skills/agentify-website/scripts/build_network.mjs freemodel_atlas.hocon --manifest agent-manifest.json --check
```

## Model catalog

Snapshot 2026-12-02, verified against the OpenRouter API (free tier, `$0` prompt + completion). Free models change often — re-check before relying on a price. The site never claims a model will stay free.

## License

Apache-2.0. See `LICENSE`.
