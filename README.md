# ShopSmart: Catalog-Grounded, Schema-Constrained AI Shopping Assistant

Full-stack conversational e-commerce discovery system and empirical prompt engineering ablation lab (Next.js 14 + FastAPI + 40-SKU Catalog + 50-Query Evaluation Harness).

## Project Structure

- `backend/` — FastAPI engine (`main.py`), dynamic prompt assembly (`prompts.py`), strict Pydantic v2 schemas (`schemas.py`), grounding verification (`verifier.py`), multi-provider LLM client (`llm_client.py`), and 40-SKU inventory (`catalog.json`).
- `frontend/` — Next.js 14 + Tailwind CSS + Framer Motion dark-mode dashboard with live Persona Switcher, Variant Selector (`V1`–`V4`), Product Cards, Clarifying Question chips, Catalog Browser, Ablation Metrics modal, and Prompt Inspector Drawer.
- `eval/` — 50 categorized test queries (`test_queries.json`) and automated ablation script (`benchmark.py`) exporting `results_summary.csv` and `results_detailed.csv`.

## Quick Start

### 1. Backend API (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### 2. Frontend Dashboard (Next.js 14)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`.

### 3. Run Empirical Ablation Benchmark (50 Queries x 4 Variants)

```powershell
.\backend\.venv\Scripts\python.exe eval\benchmark.py --provider simulator
# Or against local Ollama:
.\backend\.venv\Scripts\python.exe eval\benchmark.py --provider ollama --model qwen2.5:0.5b
```

### 4. Run Backend Tests

```powershell
.\backend\.venv\Scripts\pytest.exe backend\tests\test_api.py -v
```
