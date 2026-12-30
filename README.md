# Smart LLM Router — Per-Turn Cost-Aware Inference Platform

An interactive Next.js 15 / React 19 / TypeScript / Tailwind dashboard built around the existing MTRouter research visualizations. The updated application adds a **server-side, history-aware 6-model router**, **policy controls**, **Ollama and cloud provider adapters**, a **compatible chat proxy**, telemetry, an interactive agent workbench, model health, and reproducible counterfactual estimators.

> **Research/accuracy disclaimer:** This implementation is a practical *heuristic* adaptation inspired by MTRouter; it **does not reproduce or train** the paper's learned joint history–model outcome estimator. Reported success probabilities are *heuristic projections*, and simulated counterfactual scores are *not measured benchmark accuracy*. Real inference metrics are separately labeled, and simulation outputs are explicitly marked.

## Architecture

```mermaid
flowchart TD
  A[Browser workbench / SDK / agents] --> B[Next.js API routes]
  B --> C[Input validation and rate limits]
  C --> D[Per-turn context feature extractor]
  D --> E[PII & local-only guard]
  E --> F[History-model outcome heuristic & bandit]
  F --> G[Cost/latency budget optimizer]
  G --> H{Semantic cache hit?}
  H -- yes --> I[Cached response]
  H -- no --> J{Cascade enabled?}
  J -- yes --> K[Small-local draft & verifier]
  K --> L[Optional escalation]
  J -- no --> M[Selected provider]
  L --> M
  M --> N[Ollama / OpenAI / OpenRouter / Gemini / Groq]
  N --> O[Live response or explicit hybrid simulation fallback]
  I --> P[Telemetry JSONL repository]
  O --> P
  P --> Q[Dashboard, exports and replay]
```

## Quickstart

Requirements: **Bun** and Node-compatible runtime. Install dependencies in the extracted project directory:

```bash
bun install
cp .env.example .env.local  # Windows: copy .env.example .env.local
bun run dev
```

Open **http://localhost:3000**. Simulation mode needs **no keys** and makes **no inference requests**. For real inference, install Ollama, pull the models, and set `ROUTER_MODE=hybrid` or `live` in `.env.local`:

```bash
ollama pull qwen2.5:3b
ollama pull qwen2.5:14b
```

Set `OLLAMA_BASE_URL`, and optionally `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, or `GROQ_API_KEY`. **Live** fails explicitly without a working provider; **hybrid** returns an unmistakably labeled simulated placeholder when a provider is unavailable. Never mistake simulation text for model answers. The application does not send user API keys to the browser.

### API endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/route` | Route conversation with `messages`, `policy`, `mode`, `sessionId`; optional `stream: true` emits SSE. |
| POST | `/api/v1/chat/completions` | OpenAI-compatible JSON response or SSE chunks (`stream: true`). |
| GET/POST | `/api/telemetry` | Read/update routing traces in a local JSONL repository. |
| POST | `/api/evaluate` | Counterfactual replay comparing 5 baseline strategies. These are heuristic estimates, not ground-truth evaluations. |
| POST | `/api/feedback` | Up/down reward or reset of in-process contextual bandit. |
| GET | `/api/health` | Provider readiness/configuration snapshot. |

### OpenAI client examples

**curl**

```bash
curl http://localhost:3000/api/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{"model":"router-auto","mode":"simulation","messages":[{"role":"user","content":"Hello"}]}'
```

**Python**

```python
from openai import OpenAI
client = OpenAI(base_url="http://localhost:3000/api/v1", api_key="replace-with-ROUTER_API_KEY-if-configured")
response = client.chat.completions.create(model="router-auto", messages=[{"role":"user","content":"Hello"}])
print(response.choices[0].message.content)
```

**TypeScript**

```ts
import OpenAI from 'openai';
const client = new OpenAI({baseURL:'http://localhost:3000/api/v1',apiKey:process.env.ROUTER_API_KEY || 'local'});
const completion = await client.chat.completions.create({model:'router-auto',messages:[{role:'user',content:'Hello'}]});
console.log(completion.choices[0].message.content);
```

When deploying, protect the API behind an authenticating reverse proxy, set `ROUTER_API_KEY`, and use HTTPS. Server RAM telemetry and online-feedback weights are process-local; the JSONL telemetry file is persisted on disk and is not suitable for multi-replica deployments without a shared database. PII detection uses regex patterns; it is a best-effort guardrail, **not comprehensive privacy/DLP certification**.

### Engine modules

| Module | Responsibility |
|---|---|
| `lib/engine/embeddings.ts` | Dialogue features, deterministic hash projection, outcome heuristic. |
| `lib/engine/models.ts` | Six-model runtime pool; the original six-model research table stays intact. |
| `lib/engine/optimizer.ts` | Cost/latency policy and session budget gating. |
| `lib/engine/guardrails.ts` | Similarity cache and pattern-based PII local-only enforcement. |
| `lib/engine/cascade.ts` | Small-model verification and optional escalation tracker. |
| `lib/engine/bandit.ts` | Online reward updates by model/context bucket. |
| `lib/server/providers.ts` | Ollama, OpenAI-style, Gemini adapters and circuit breaker. |
| `lib/server/telemetry.ts` | File repository with trace export. |

### Benchmarks and research

The bundled benchmark view preserves the published research-data table. The **interactive `/api/evaluate` counterfactual replay** uses five methods:

| Strategy | Definition | Score type |
|---|---|---|
| Always-Large | Route to a nominated large local model | Predicted outcome, estimated cost |
| Always-Small | Route to nominated small local model | Predicted outcome, estimated cost |
| Random | Deterministically seeded model selection | Predicted outcome, estimated cost |
| Static Classifier | Single-turn complexity threshold | Predicted outcome, estimated cost |
| Per-Turn Smart Router | History and policy utility optimizer | Predicted outcome, estimated cost |

Research files preserved in `public/assets/aistudio/`:

- `AGT18_Per-turn_model_router_that_switches_between_a_small_and_a_larger_local_model_to_cut_agent_cost_08d6fe78.pdf`
- `Updated_Per_Turn_Model_Router_Abstract_3afccb06.pdf`

Attribution: Zhang et al., **MTRouter: Cost-Aware Multi-Turn LLM Routing with History–Model Joint Embeddings**, ACL 2026; repo: https://github.com/ZhangYiqun018/MTRouter. This project is an independent heuristic implementation, not the paper's trained model.

## Checks and deployment

```bash
bun test
bun run lint
bun run build
```

Docker:

```bash
docker compose up --build
# Optional Ollama service:
docker compose --profile local-models up --build
```

The Docker Compose endpoint binds localhost by default. If using Ollama on the host instead of the optional service, configure an address reachable from the container. `.data/telemetry.jsonl` persists traces; do **not** commit its potentially sensitive metadata. `NEXT_PUBLIC_` variables must never contain credentials.
"# Smart-LLM-Router-for-Cost-Efficient-AI-Frontend-" 
