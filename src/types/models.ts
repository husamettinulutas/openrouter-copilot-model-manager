/**
 * OpenRouter Model type definitions
 * Maps to the OpenRouter /api/v1/models response
 */

/** Raw model object from OpenRouter API */
export interface OpenRouterModel {
  id: string;
  name: string;
  description?: string;
  created?: number;
  context_length: number;
  pricing: {
    prompt: string;   // Cost per token as string (e.g. "0.000003")
    completion: string;
    image?: string;
    request?: string;
    // Present when a model has more than one price: time windows, or a prompt-token threshold.
    overrides?: Array<{ min_prompt_tokens?: number }>;
  };
  architecture: {
    input_modalities: string[];   // ["text", "image"]
    output_modalities: string[];  // ["text"]
    tokenizer?: string;
    instruct_type?: string | null;
  };
  top_provider: {
    max_completion_tokens: number | null;
    is_moderated?: boolean;
  };
  supported_parameters?: string[];
  reasoning?: {
    supported_efforts?: string[] | null;
    default_effort?: string | null;
    default_enabled?: boolean;
    mandatory?: boolean;
    supports_max_tokens?: boolean;
  };
  per_request_limits?: {
    prompt_tokens?: string;
    completion_tokens?: string;
  } | null;
}

/** OpenRouter API response for /api/v1/models */
export interface OpenRouterModelsResponse {
  data: OpenRouterModel[];
}

/** Processed model with computed properties for UI */
export interface ProcessedModel {
  id: string;
  name: string;
  description: string;
  provider: string;       // Extracted from id (e.g. "anthropic" from "anthropic/claude-3")
  modelSlug: string;      // Extracted from id (e.g. "claude-3")
  contextLength: number;
  maxOutputTokens: number;
  pricing: {
    promptPerMillion: number;     // Cost per million tokens
    completionPerMillion: number;
    imagePerUnit?: number;
    /**
     * The headline price is not the only tier that applies: the model carries `pricing.overrides`,
     * which covers time windows and prompt-token thresholds alike.
     *
     * Deliberately not `variablePricing`, which means something else: that flag marks a *router*
     * whose own price cannot be known at all because the API reports a negative sentinel. Here the
     * headline price is real - it is simply not the only one - so the two must stay separate.
     */
    tiered?: boolean;
  };
  capabilities: {
    text: boolean;
    vision: boolean;
    toolCalling: boolean;
    imageOutput: boolean;
    reasoning: boolean;
  };
  /** Effort-selection metadata; present only for models that declare reasoning. */
  reasoning?: {
    supportedEfforts: string[];
    defaultEffort?: string;
    defaultEnabled: boolean;
    mandatory: boolean;
    supportsMaxTokens: boolean;
  };
  supportedParameters: string[];
  isFree: boolean;
  /** Routers such as openrouter/auto: billed at the price of the model they pick. Prices are 0. */
  variablePricing?: boolean;
  createdAt?: number;
}

/** User's selected model configuration (Draft) */
export interface SelectedModel {
  id: string;
  name: string;
  addedAt: number;       // Timestamp when added
  enabled: boolean;      // Whether visible in Copilot
  /** Per-model thinking effort override (OpenRouter reasoning.effort). */
  reasoningEffort?: string;
}

/** Active model entry managed by this extension */
export interface ActiveCopilotModel {
  id: string;
  name: string;
  url: string;
  toolCalling: boolean;
  vision: boolean;
  maxInputTokens: number;
  maxOutputTokens?: number;
  reasoningEffort?: string;
  supportedEfforts?: string[];
  reasoningMandatory?: boolean;
}


/** Cache metadata */
export interface CacheMetadata {
  lastUpdated: number;
  modelCount: number;
  version: string;
}

/** Messages between Webview and Extension Host */
export type WebviewMessage =
  | { type: 'ready' }
  | { type: 'requestModels'; filters?: ModelFilters }
  | { type: 'addModel'; modelId: string }
  | { type: 'removeModel'; modelId: string }
  | { type: 'removeActiveModel'; modelId: string }
  | { type: 'clearDraftModels' }
  | { type: 'toggleModel'; modelId: string; enabled: boolean }
  | { type: 'setReasoningEffort'; modelId: string; effort: string }
  | { type: 'applyToCopilot' }
  | { type: 'setApiKey' }
  | { type: 'syncModels' }
  | { type: 'getSelectedModels' }
  | { type: 'getApiKeyStatus' };

export type ExtensionMessage =
  | { type: 'modelsLoaded'; models: ProcessedModel[]; total: number }
  | { type: 'selectedModelsUpdated'; models: SelectedModel[] }
  | { type: 'activeModelsUpdated'; models: ActiveCopilotModel[] }
  | { type: 'modelAdded'; modelId: string }
  | { type: 'modelRemoved'; modelId: string }
  | { type: 'appliedToCopilot'; success: boolean; message: string }
  | { type: 'error'; message: string }
  | { type: 'loading'; isLoading: boolean }
  | { type: 'apiKeyStatus'; hasKey: boolean }
  | { type: 'syncComplete'; newModelsCount: number };

/** Filter options for model browsing */
export interface ModelFilters {
  search?: string;
  capabilities?: {
    vision?: boolean;
    toolCalling?: boolean;
    imageOutput?: boolean;
  };
  priceRange?: {
    min?: number;
    max?: number;
  };
  providers?: string[];
  contextLengthMin?: number;
  freeOnly?: boolean;
  sortBy?: 'price-asc' | 'price-desc' | 'context-desc' | 'name-asc' | 'newest';
}

/** Extension state persisted in globalState */
export interface ExtensionState {
  selectedModels: SelectedModel[];
  lastSyncTimestamp?: number;
  dismissedNotifications?: string[];
}
