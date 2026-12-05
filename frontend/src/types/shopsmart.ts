export type PersonaType = "budget_hunter" | "tech_analyst" | "gift_advisor";
export type VariantType = "V1" | "V2" | "V3" | "V4";
export type ProviderType = "simulator" | "ollama" | "openai" | "gemini" | "groq";

export interface ParsedConstraints {
  budget_max: number | null;
  category: string | null;
  use_case: string | null;
  must_haves: string[];
}

export interface RecommendationItem {
  sku_id: string;
  name: string;
  price: number;
  match_reason: string;
  pros: string[];
  cons: string[];
}

export interface ShopSmartResponse {
  action: "recommend" | "clarify" | "no_match";
  parsed_constraints: ParsedConstraints;
  clarifying_questions: string[];
  recommendations: RecommendationItem[];
  summary: string;
}

export interface TelemetryRecord {
  request_id: string;
  timestamp: string;
  variant: VariantType;
  persona: PersonaType;
  provider: string;
  model: string;
  latency_ms: number;
  prompt_tokens: number;
  catalog_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  schema_valid: boolean;
  schema_error: string | null;
  guardrail_triggered: boolean;
  hallucinated_skus: string[];
  budget_violations: string[];
  assembled_system_prompt: string;
  raw_output: string;
}

export interface CatalogItem {
  sku_id: string;
  name: string;
  category: string;
  sub_category: string;
  price: number;
  rating: number;
  in_stock: boolean;
  use_cases: string[];
  specs: Record<string, unknown>;
  pros: string[];
  known_limitations: string[];
}

export interface ChatResponsePayload {
  structured: ShopSmartResponse | null;
  raw_text: string;
  schema_valid: boolean;
  catalog_enriched: Record<string, CatalogItem>;
  telemetry: TelemetryRecord;
}

export interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  variant?: VariantType;
  persona?: PersonaType;
  response?: ChatResponsePayload;
  error?: string;
}

export interface BenchmarkSummaryRow {
  variant: string;
  queries: string;
  hallucination_rate_pct: string;
  hard_constraint_adherence_pct: string;
  json_schema_validity_pct: string;
  clarification_precision_pct: string;
  avg_latency_ms: string;
  avg_prompt_tokens: string;
  provider: string;
}

export interface CartItem {
  item: CatalogItem;
  quantity: number;
}

export interface BundleSlot {
  slot: string;
  selected: CatalogItem;
  rationale: string;
  alternatives: CatalogItem[];
}

export interface BundleResponse {
  feasible: boolean;
  total_budget: number;
  total_cost: number;
  remaining_budget: number;
  min_required_budget: number;
  goal: string;
  persona: PersonaType;
  slots: BundleSlot[];
  summary: string;
}
