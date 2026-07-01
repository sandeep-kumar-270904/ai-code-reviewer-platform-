# Enterprise AI Architecture & Multi-Agent Design Document
**Project:** AI-Powered Code Review & Security Analysis Platform

---

## 1. AI Vision
The platform bridges the gap between the speed of automated tooling and the contextual reasoning of senior engineers. 
*   **Why AI is required:** Modern architectures are highly distributed. A security vulnerability in an API route often depends on how a database layer 3 files away handles the data. AI can synthesize this global context.
*   **Problems deterministic analysis solves:** Syntax errors, known CVEs, unreachable code, cyclomatic complexity. These are absolute facts.
*   **Why both approaches combined:** Deterministic tools act as the "eyes and ears" gathering hard data. AI acts as the "brain," analyzing the data to filter out false positives and provide human-readable remediation strategies.

---

## 2. AI System Overview
The AI ecosystem is a **hierarchical, multi-agent orchestration framework**.
*   **Orchestration:** A central supervisor agent assigns tasks to specialized worker agents based on the outputs of deterministic scanners.
*   **Context Flow:** ASTs, dependency graphs, and vector embeddings are stored in shared memory. Agents pull only the context relevant to their specific task to minimize token usage.
*   **Explainability:** Every AI finding is piped through a final `Confidence Evaluation Agent` that ensures the reasoning is sound and backed by deterministic evidence.

---

## 3. Multi-Agent Architecture
The system uses specialized agents to prevent the "Jack of all trades, master of none" LLM problem.

### Core Orchestration
*   **Orchestrator Agent:** 
    *   *Purpose:* Routes workloads. 
    *   *Inputs:* Webhook payload, deterministic scan results. 
    *   *Outputs:* Sub-task assignments to worker agents.

### Context Generation Agents
*   **Repository Understanding Agent:** 
    *   *Purpose:* Builds the semantic map of the repo. 
    *   *Outputs:* High-level architecture summary.
*   **Language & Framework Detection Agents:** 
    *   *Purpose:* Identifies the stack to load specific system prompts (e.g., loading Django security rules vs. Express.js rules).

### Analytical Agents
*   **Static Analysis Interpreter Agent:** 
    *   *Purpose:* Reads SAST outputs and discards obvious false positives using context.
*   **Security Analysis Agent:** 
    *   *Purpose:* Hunts for complex data-flow vulnerabilities (e.g., multi-file injection).
*   **Architecture & Dependency Review Agents:** 
    *   *Purpose:* Identifies tightly coupled modules and deprecated dependencies.
*   **Performance Review Agent:** 
    *   *Purpose:* Flags O(n^2) loops or N+1 database query patterns.

### Review & Output Agents
*   **Fix Recommendation Agent:** 
    *   *Purpose:* Generates code snippets to resolve findings.
*   **Code Explanation & Repo Chat Agent:** 
    *   *Purpose:* Answers natural language queries via RAG.
*   **Confidence Evaluation Agent:** 
    *   *Purpose:* Acts as the internal "QA". Rejects any finding with a confidence score < 80% or lacking citations.
*   **Report Generation Agent:** 
    *   *Purpose:* Formats findings into Markdown for GitHub PR comments.

---

## 4. Agent Communication
Agents communicate via an **Event-Driven Blackboard Pattern**.
*   **Shared Context (The Blackboard):** All agents write their findings to a shared ephemeral database row tied to the `AnalysisJob`. 
*   **Parallel Execution:** The Security, Performance, and Architecture agents run in parallel.
*   **Sequential Workflow:** The Orchestrator waits for all parallel agents to finish, then triggers the Confidence Agent, followed by the Report Agent.

---

## 5. Repository Understanding Pipeline
1.  **Selection:** Webhook received.
2.  **Indexing:** Codebase cloned; AST parsed.
3.  **Summarization:** LLM generates a 2-sentence summary for every file.
4.  **Context Assembly:** Summaries and ASTs are stored in vector memory.
5.  **Delegation:** Orchestrator assigns files to the Security and Performance agents.
6.  **Merging & Confidence:** Findings are aggregated; the Confidence Agent purges hallucinations.
7.  **Reporting:** Final markdown is generated.

---

## 6. Retrieval-Augmented Generation (RAG)
*   **Chunking Strategy:** Semantic chunking. We split by functions and classes using the AST, NOT by arbitrary character counts. This prevents breaking logic in half.
*   **Embedding:** High-density embeddings (e.g., text-embedding-3-large).
*   **Indexing:** Stored in `pgvector` with HNSW indexing.
*   **Retrieval:** Hybrid Search (Semantic Vector Search + Keyword BM25 Search) ensures we find both conceptual matches ("auth logic") and exact variable matches (`auth_token_xyz`).

---

## 7. Prompt Engineering Strategy
*   **System Prompts:** Strictly typed. Every agent has a unique system prompt forcing it to adopt a specific persona (e.g., "You are an elite application security engineer...").
*   **Structured Outputs:** All agents MUST reply in JSON format validated against a JSON Schema. If an agent replies in plain text, a fallback retry is triggered.
*   **Guardrails:** Prompts include explicit instructions: *"If you do not know the answer, output 'NOT_FOUND'. Do not guess."*

---

## 8. Memory Architecture
*   **Session Memory:** Holds the current PR diff and immediate chat history (Redis).
*   **Repository Memory:** The vectorized AST and file summaries stored permanently in `pgvector`.
*   **Agent Memory:** Ephemeral scratchpad used during a single PR analysis, wiped immediately after.

---

## 9. Model Strategy
*   **Model Routing:**
    *   *Simple Tasks* (File summarization, formatting): Fast, low-cost models (e.g., Claude 3.5 Haiku, GPT-4o-mini).
    *   *Complex Reasoning* (Security analysis, Architecture evaluation): Advanced reasoning models (e.g., Claude 3.5 Sonnet, GPT-4o).
*   **Fallback:** If the primary reasoning model times out, the system degrades to a fast model with a stricter confidence threshold.

---

## 10. Explainability & 11. Hallucination Prevention
*   **The "Why" Requirement:** The JSON schema for a finding requires a `reasoning` array and a `citations` array. 
*   **Deterministic Verification:** If the AI cites `line 42` in `auth.py`, a deterministic script checks if `auth.py` exists in the PR and if `line 42` was actually modified. If false, the finding is silently dropped.
*   **Cross-Agent Validation:** The `Confidence Evaluation Agent` acts as a red-teamer, actively trying to debunk the findings of the Security Agent.

---

## 12. Cost Optimization
*   **Diff-Only Processing:** Only the files modified in a PR (and their direct dependencies identified via AST) are sent to the LLM. 
*   **Semantic Caching:** Frequent chat queries ("What does this repo do?") hit a semantic cache (Redis) instead of triggering a new LLM generation.

---

## 13. AI Security
*   **Prompt Injection:** User inputs in the Chat Agent are sanitized. The system prompt heavily isolates user input within XML tags (`<user_query>`) and instructs the model to ignore overriding commands.
*   **Secret Handling:** Deterministic regex runs *before* AI analysis. Hardcoded secrets are redacted (replaced with `[REDACTED_SECRET]`) before code is ever sent to an external LLM API.

---

## 14. AI Evaluation
*   **Metrics:** 
    *   *Acceptance Rate:* % of AI-generated PR comments resolved by the user vs. dismissed.
    *   *False Positive Rate:* Monitored via user thumbs-down feedback on comments.
*   **Monitoring:** Logged in Datadog. Any agent generating >10% dismissed comments is flagged for prompt tuning.

---

## 15. Future Evolution
*   **Autonomous Remediation:** Evolving the Fix Recommendation agent to use the GitHub API to directly commit fixes to a new branch and open a PR.
*   **Local Models:** Allowing enterprises to hot-swap the external LLM routing with internal endpoints hosting fine-tuned LLaMA 3 models.

---

## 16. Architecture Diagrams

### Overall AI Architecture & Agent Collaboration
```mermaid
graph TD
    PR[Pull Request Event] --> Orch[Orchestrator Agent]
    Orch --> Context[Repository Understanding Pipeline]
    
    Context --> SAST_Agent[Static Analysis Interpreter]
    Context --> Sec_Agent[Security Analysis Agent]
    Context --> Perf_Agent[Performance Review Agent]
    
    SAST_Agent --> Board[(Shared Blackboard)]
    Sec_Agent --> Board
    Perf_Agent --> Board
    
    Board --> Conf[Confidence Evaluation Agent]
    Conf -->|If Score > 80%| Rep[Report Generation Agent]
    Conf -->|If Score < 80%| Drop[Discard Finding]
    
    Rep --> GH[GitHub API]
```

### RAG Pipeline for Repository Chat
```mermaid
graph LR
    User[User Query] --> Embed[Embedding Model]
    Embed --> Vector[Vector Vector]
    
    DB[(pgvector DB)] -->|Hybrid Search| Retrieve[Retrieve Top K Chunks]
    Vector --> Retrieve
    
    Retrieve --> Rerank[Reranker]
    Rerank --> Prompt[Assemble Prompt]
    Prompt --> LLM[LLM API]
    LLM --> Response[Generate Answer w/ Citations]
```

### Model Routing & Cost Optimization
```mermaid
graph TD
    Task[Analysis Task] --> Router{Complexity Router}
    
    Router -->|Summarization/Formatting| Fast[Fast/Cheap Model]
    Router -->|Deep Security/Architecture| Heavy[Advanced Reasoning Model]
    
    Fast --> Output[JSON Output]
    Heavy --> Output
```
