from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field, model_validator

PersonaType = Literal["budget_hunter", "tech_analyst", "gift_advisor"]
VariantType = Literal["V1", "V2", "V3", "V4"]
ProviderType = Literal["simulator", "ollama", "openai", "gemini", "groq"]


class ParsedConstraints(BaseModel):
    budget_max: Optional[float] = None
    category: Optional[str] = None
    use_case: Optional[str] = None
    must_haves: List[str] = Field(default_factory=list)


class RecommendationItem(BaseModel):
    sku_id: str
    name: str
    price: float
    match_reason: str
    pros: List[str] = Field(default_factory=list)
    cons: List[str] = Field(default_factory=list)


class ShopSmartResponse(BaseModel):
    action: Literal["recommend", "clarify", "no_match"]
    parsed_constraints: ParsedConstraints = Field(default_factory=ParsedConstraints)
    clarifying_questions: List[str] = Field(default_factory=list)
    recommendations: List[RecommendationItem] = Field(default_factory=list)
    summary: str = ""

    @model_validator(mode="after")
    def _ensure_summary(self) -> "ShopSmartResponse":
        if not self.summary.strip():
            if self.action == "clarify":
                self.summary = "Share a couple more details below so I can filter the catalog for you."
            elif self.action == "no_match":
                self.summary = "No items in the catalog matched all of your constraints."
            elif self.recommendations:
                top = self.recommendations[0]
                self.summary = f"Top pick: {top.name} ({top.sku_id}) at ₹{int(top.price):,}."
        return self


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    history: List[ChatMessage] = Field(default_factory=list)
    persona: PersonaType = "tech_analyst"
    variant: VariantType = "V4"
    provider: ProviderType = "simulator"
    model: Optional[str] = None
    api_key: Optional[str] = None


class TelemetryRecord(BaseModel):
    request_id: str
    timestamp: str
    variant: VariantType
    persona: PersonaType
    provider: str
    model: str
    latency_ms: float
    prompt_tokens: int
    catalog_tokens: int
    completion_tokens: int
    total_tokens: int
    schema_valid: bool
    schema_error: Optional[str] = None
    guardrail_triggered: bool = False
    hallucinated_skus: List[str] = Field(default_factory=list)
    budget_violations: List[str] = Field(default_factory=list)
    assembled_system_prompt: str
    raw_output: str


class ChatResponse(BaseModel):
    structured: Optional[ShopSmartResponse] = None
    raw_text: str
    schema_valid: bool
    catalog_enriched: Dict[str, Dict[str, Any]] = Field(default_factory=dict)
    telemetry: TelemetryRecord


class DebugResponse(BaseModel):
    latest: Optional[TelemetryRecord] = None
    history: List[TelemetryRecord] = Field(default_factory=list)
    catalog_count: int
    available_providers: List[str]


class BundleRequest(BaseModel):
    total_budget: float = Field(..., gt=0, le=1000000)
    goal: Literal["coding", "gaming", "creative", "student", "gift"] = "coding"
    persona: PersonaType = "tech_analyst"
    slots: List[Literal["laptop", "monitor", "audio", "keyboard", "mouse", "ergonomics"]] = Field(
        default_factory=lambda: ["laptop", "monitor", "audio", "keyboard", "mouse"]
    )


class BundleSlot(BaseModel):
    slot: str
    selected: Dict[str, Any]
    rationale: str
    alternatives: List[Dict[str, Any]] = Field(default_factory=list)


class BundleResponse(BaseModel):
    feasible: bool
    total_budget: float
    total_cost: float
    remaining_budget: float
    min_required_budget: float
    goal: str
    persona: PersonaType
    slots: List[BundleSlot] = Field(default_factory=list)
    summary: str
