# System Architecture Document (SAD)
**Project:** AI-Powered Code Review & Security Analysis Platform

## 1. Executive Summary
### Architecture Goals
The primary goal is to build an enterprise-grade AI-powered code review platform that is scalable, highly available, secure, and maintainable. It must process large repositories swiftly, providing deep deterministic and AI-driven insights without blocking developer workflows.

### Design Philosophy & Principles
*   **API-First & Modular:** All components interact via strictly defined APIs or event contracts.
*   **Event-Driven & Asynchronous:** Heavy processing (cloning, analysis) is completely decoupled from the synchronous user request lifecycle.
*   **Defense-in-Depth:** Zero-trust architecture internally, with least-privilege access and ephemeral processing environments.
*   **AI as an Engine, Not a Database:** AI is used for reasoning and inference; deterministic tools are used for hard facts (AST parsing, dependency graphs).

### Scalability & Reliability Strategy
The system scales horizontally. Message queues absorb bursts of webhook traffic (e.g., during peak commit hours). Analysis workers scale dynamically based on queue depth. The architecture assumes failure is inevitable, employing circuit breakers, retry logic with exponential backoff, and graceful degradation.

---

## 2. System Overview
When a developer opens a Pull Request on GitHub, a webhook triggers the platform. The API Gateway authenticates the webhook and places an event on the message queue. An orchestrator picks up the event, spinning up an ephemeral worker to clone the repository. The worker runs deterministic static analyzers (SAST) to build an Abstract Syntax Tree (AST) and dependency graph. 
These artifacts are passed to the AI Engine, which chunks the context and prompts the LLM to analyze the diff against the global repository context. Findings are scored, merged, and posted back to the GitHub PR timeline. Concurrently, metrics are updated in the dashboard for engineering managers.

---

## 3. Architectural Style
We adopt an **Event-Driven Microservices Architecture**.
*   **Why Microservices?** Allows independent scaling. The AI Engine scales based on token limits and GPU availability, while the Web API scales based on HTTP traffic.
*   **Why Event-Driven?** Webhooks arrive unpredictably. Synchronous processing would lead to API timeouts. Queues (e.g., Kafka or RabbitMQ) ensure reliable asynchronous background job execution.
*   **Trade-offs:** Increases operational complexity, requiring robust distributed tracing and observability.

---

## 4. Component Architecture

### Web & API Layer
*   **Frontend Application:** SPA (Single Page Application) serving dashboards and repo chat.
*   **Authentication Service:** Manages OAuth flow, JWT issuance, and RBAC.
*   **API Gateway:** Routes REST/GraphQL requests, terminates SSL, enforces rate limits.
*   **GitHub Integration Service:** Validates webhook signatures and manages GitHub API rate limits.

### Core Processing Layer
*   **Analysis Orchestrator:** The "Brain" of the pipeline. Subscribes to events, coordinates workers, and aggregates results.
*   **Repository Cloning Service:** Securely clones target repositories into ephemeral, isolated sandboxes.
*   **Static Analysis Engine:** Runs standard linters and AST parsers. Outputs structural data.
*   **Security Analysis Engine:** Runs pattern-based SAST and secret scanning.
*   **AI Review Engine:** Orchestrates prompts, manages LLM context windows, and interprets AI responses.

### Data & Support Layer
*   **Report Generation Service:** Compiles findings into human-readable reports and PR comments.
*   **Search & Chat Service:** Manages vector embeddings for the interactive repo chat.
*   **Metrics Service:** Aggregates health scores and telemetry.
*   **File Storage:** Ephemeral object storage for ASTs and graphs (purged post-analysis).
*   **Cache:** In-memory store (e.g., Redis) for session data and API rate limiting.
*   **Database:** Relational database (e.g., PostgreSQL) for user profiles, organizations, and finding metadata.

---

## 5. AI Architecture
The AI subsystem uses a **Retrieval-Augmented Generation (RAG)** approach combined with **Agentic Workflows**.
*   **Context Management:** Repositories are too large for single prompts. We use AST parsing to extract only the files impacted by a PR and their direct dependencies.
*   **Model Routing:** Simple formatting questions are routed to fast/cheap LLMs. Complex architectural evaluations are routed to advanced reasoning models (e.g., GPT-4 / Claude 3.5 Sonnet).
*   **Hallucination Mitigation:** The LLM is forced to output structured JSON citing specific line numbers. A post-processing deterministic script verifies that the cited lines actually exist in the PR diff before posting the comment.
*   **Deterministic + AI:** Deterministic SAST finds *potential* SQL injections. The AI evaluates the data flow to determine if user input *actually* reaches that query un-sanitized, vastly reducing false positives.

---

## 6. Repository Analysis Pipeline

```
Webhook Received -> Signature Validated -> Placed on Event Queue
    ↓
Orchestrator claims job -> provisions isolated Sandbox
    ↓
Clone repository (shallow clone if possible)
    ↓
Language/Framework detection (e.g., Python/Django)
    ↓
File indexing & Dependency discovery (generate AST)
    ↓
Run Deterministic Static & Security Analysis
    ↓
Extract relevant code chunks based on PR Diff + AST
    ↓
AI Reasoning (Prompt construction -> LLM Inference)
    ↓
Risk Scoring & Deduplication (Merge SAST and AI findings)
    ↓
Report Generation -> Format as Markdown
    ↓
Post to GitHub PR via API
    ↓
Sandbox Destroyed & Ephemeral Artifacts Purged
```

---

## 7. Data Flow
1.  **Ingestion:** GitHub sends JSON payload to API Gateway.
2.  **Processing:** Orchestrator reads payload, pulls source code from GitHub into ephemeral volume.
3.  **Transformation:** Code is transformed into AST JSON and Vector Embeddings.
4.  **AI Context:** Embeddings are sent to Vector DB; AST subsets are sent in LLM Prompts.
5.  **Output:** LLM returns JSON findings.
6.  **Storage:** Findings metadata stored in RDBMS. Source code is deleted.

---

## 8. Integration Architecture
*   **GitHub:** Primary integration via GitHub Apps. Uses Webhooks (ingress) and REST API (egress).
*   **AI Providers:** OpenAI / Anthropic accessed via secure REST APIs with rotating API keys.
*   **Object Storage:** AWS S3 / GCS for storing generated reports and AST artifacts temporarily.
*   **Observability:** Datadog / New Relic for metrics, logs, and distributed tracing.

---

## 9. Security Architecture
*   **Ephemeral Environments:** Code is cloned into heavily restricted, unprivileged containers with no outbound internet access (except to internal APIs) to prevent supply chain attacks via malicious `package.json` scripts.
*   **Data at Rest:** Databases and object storage use AES-256 encryption. Source code is *never* stored at rest permanently.
*   **Secrets:** Managed via AWS KMS / HashiCorp Vault. OAuth tokens are encrypted at the row level in the DB.
*   **Authentication:** Strictly enforced JWT via Identity Provider.

---

## 10. Scalability Strategy
*   **Horizontal Scaling:** The Analysis Workers are stateless. If queue depth increases, an autoscaler adds more worker nodes.
*   **Large Monorepos:** For repositories over 1GB, the system shifts from synchronous cloning to persistent sparse-checkout volumes, analyzing only diffs.
*   **LLM Rate Limits:** Distributed queueing introduces intelligent jitter and backoff to respect external LLM token-per-minute (TPM) limits.

---

## 11. Reliability & Fault Tolerance
*   **Idempotency:** Webhook processing is idempotent. If a webhook is delivered twice, the DB unique constraints prevent duplicate reviews.
*   **Circuit Breakers:** If the LLM provider experiences an outage, the circuit breaker opens, falling back to pure deterministic SAST analysis temporarily, returning partial results rather than failing completely.
*   **Dead Letter Queues (DLQ):** Unprocessable events are routed to a DLQ for manual inspection.

---

## 12. Observability
*   **Distributed Tracing:** OpenTelemetry standard used across all microservices. Every webhook is assigned a unique `TraceID`.
*   **Metrics:** Tracking `Time-to-Review`, `False-Positive Rate`, `Queue Depth`, and `LLM Token Cost`.
*   **Logging:** Structured JSON logging centralized into an ELK stack or Datadog.

---

## 13. Deployment Architecture
*   **Environments:** `Dev` (local minikube), `Staging` (mirrors prod, uses anonymized test data), `Production`.
*   **Infrastructure:** Kubernetes (EKS/GKE). Services deployed via Helm charts.
*   **CI/CD:** GitHub Actions triggers automated unit/integration tests. Blue/Green deployments ensure zero-downtime updates to the AI Engine.

---

## 14. Architectural Decisions
*   **Decision 1:** Decouple Deterministic SAST from AI.
    *   *Rationale:* SAST is fast and cheap. AI is slow and expensive. Running SAST first allows us to use AI only for validating complex findings, reducing LLM costs by ~70%.
*   **Decision 2:** Ephemeral Clone Containers.
    *   *Rationale:* Eliminates the risk of cross-tenant data contamination. Slower clone times are an acceptable trade-off for enterprise-grade security.

---

## 15. Risks
*   **Risk:** External LLM API Latency.
    *   *Mitigation:* Aggressive caching of similar code patterns and chunking prompts to run in parallel.
*   **Risk:** GitHub API Rate Limits.
    *   *Mitigation:* Implementing a global token bucket algorithm across our integration service to queue egress requests.

---

## 16. Future Evolution
*   **Multi-SCM:** Abstract the GitHub Integration Service into a generic `VCS Provider Interface` to support GitLab and Bitbucket.
*   **Custom Models:** The AI Orchestrator is designed to allow swapping the external LLM API for an internal, self-hosted model (e.g., Llama 3) for enterprise on-premise deployments.

---

## 17. Diagrams

### System Context Diagram
```mermaid
graph TD
    Dev[Developer] -->|Creates PR| GH[GitHub]
    GH -->|Webhook Event| API[Platform API Gateway]
    API -->|Review Comments| GH
    API -->|Metrics & Chat| UI[Web Dashboard]
    Dev -->|Views Dashboard| UI
    API -->|Requests Analysis| AI_Prov[External AI Provider]
```

### Component Diagram (Core Analysis)
```mermaid
graph TD
    Queue[Event Queue] --> Orchestrator[Analysis Orchestrator]
    Orchestrator --> Clone[Repo Clone Service]
    Clone --> SAST[Static Analysis Engine]
    SAST --> AST_Store[(Ephemeral AST Store)]
    AST_Store --> AIEngine[AI Review Engine]
    AIEngine --> LLM[LLM API]
    AIEngine --> Report[Report Generator]
    Report --> DB[(Primary Database)]
```

### AI Processing Pipeline Sequence
```mermaid
sequenceDiagram
    participant O as Orchestrator
    participant S as SAST Engine
    participant A as AI Engine
    participant L as LLM Provider
    
    O->>S: Run deterministic scan on Diff
    S-->>O: Return potential vulnerabilities
    O->>A: Evaluate vulnerabilities with Context
    A->>L: Prompt: Is this SQLi reachable? (Include AST)
    L-->>A: JSON Response: Yes, via route /login
    A->>O: Verified Finding
    O->>O: Generate PR Comment
```
