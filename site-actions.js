// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Operations return {ok: false, reason, field} when they refuse input, before changing
// anything, and throw only on unexpected failures. A throw is reported as "unknown".
// Import the page script by the same URL the page uses (no ?v= query), or the actions
// get a second, separate copy of the page state.
import { App } from "./js/app.js";

/**
 * Describes the site's operations as actions the agents can call.
 *
 * Each action wraps a function the page already uses, so the assistant and the manual
 * UI share one set of rules. The runtime validates arguments against inputSchema before
 * execute runs, and asks the visitor to confirm "irreversible" actions first.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.getSiteStateAction());
    actions.register(SiteActions.listModelsAction());
    actions.register(SiteActions.modelDetailsAction());
    actions.register(SiteActions.compareModelsAction());
    actions.register(SiteActions.recommendModelAction());
    actions.register(SiteActions.savePickAction());
    actions.register(SiteActions.clearPickAction());
  }

  static getSiteStateAction() {
    return {
      name: "get_site_state",
      description:
        "Read the actual free-model catalog, the visitor's saved pick, and the page version on this page. Call it before answering about the catalog or the pick, and again in each turn that needs it: the visitor can also use the page. Returns the catalog snapshot date, the model list, the saved pick, and the version.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.getState(),
    };
  }

  static listModelsAction() {
    return {
      name: "list_models",
      description:
        "List the free models in this site's catalog, optionally filtered by a capability word such as reasoning, vision, fast, long context, or tool calling. Call it before answering which free models exist or which fit a need, and again in each turn that needs it: the visitor can also use the page. Returns only models priced $0 in the catalog snapshot.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {
          filter: {
            type: "string",
            description: "Optional capability word to filter by, such as reasoning or vision. Leave it out to list all free models.",
          },
        },
        additionalProperties: false,
      },
      execute: (args) => App.page.listModels(args.filter || ""),
    };
  }

  static modelDetailsAction() {
    return {
      name: "model_details",
      description:
        "Read the details of one free model by its exact id from website_list_models: provider, context length, tool support, best-for tags, and its note. Call it when the visitor asks about one specific model. Refuses an id that is not in the catalog; never invent details for it.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Exact model id from website_list_models.",
          },
        },
      },
      execute: (args) => App.page.modelDetails(args.id),
    };
  }

  static compareModelsAction() {
    return {
      name: "compare_models",
      description:
        "Compare 2 or 3 free models side by side by their exact ids from website_list_models: provider, context length, tool support, best-for tags. Call it when the visitor asks which of a few models is better or how they differ. Refuses an id that is not in the catalog.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["ids"],
        properties: {
          ids: {
            type: "array",
            minItems: 2,
            maxItems: 3,
            items: { type: "string", enum: App.page.catalogIds() },
            description: "2 or 3 exact model ids from website_list_models.",
          },
        },
      },
      execute: (args) => App.page.compareModels(args.ids),
    };
  }

  static recommendModelAction() {
    return {
      name: "recommend_model",
      description:
        "Recommend one free model for a task the visitor describes, such as reasoning over a long document or fast general chat. The site scores the catalog deterministically by keywords; no model call picks it. Call it when the visitor asks for a recommendation or which model to use. Returns the pick, why it matched, and two runners-up.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["task"],
        properties: {
          task: {
            type: "string",
            minLength: 1,
            maxLength: 500,
            description: "The task in the visitor's own words.",
          },
        },
      },
      execute: (args) => App.page.recommendModel(args.task),
    };
  }

  static savePickAction() {
    return {
      name: "save_pick",
      description:
        "Call it only when the visitor asks to save a model as their pick, with an id from website_list_models or website_recommend_model. Saves it in the visible My pick panel on this page, keeping nothing else. The visitor can clear it on the page. Returns the saved pick and the new version.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: {
            type: "string",
            enum: App.page.catalogIds(),
            description: "Exact model id from website_list_models or website_recommend_model.",
          },
        },
      },
      execute: (args) => App.page.savePick(args.id),
    };
  }

  static clearPickAction() {
    return {
      name: "clear_pick",
      description:
        "Call it only when the visitor asks to clear their saved pick. Clears the My pick panel on this page. Refuses when no pick is saved.",
      effect: "write",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: () => App.page.clearPick(),
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
