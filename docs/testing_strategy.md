# Testing Strategy & Quality Assurance Plan
**Project:** AI-Powered Code Review & Security Analysis Platform

---

## 1. Quality Vision
### Philosophy
Quality is not a phase; it is an intrinsic characteristic of the engineering process. We employ a **"Shift-Left"** approach where testing begins at the design phase. 
*   **Continuous Testing:** Every commit is evaluated automatically. No code reaches production without passing the gauntlet of automated validation.
*   **Risk-Based Testing:** We focus intense testing efforts on the AI analysis engine, authentication, and the repository cloning pipeline, as these carry the highest risk of catastrophic failure or breach.
*   **Definition of Done (DoD):** Code is only "done" when it is peer-reviewed, passes all CI tests (Unit, Integration, Security), achieves >80% test coverage, and is successfully deployed to a staging environment without anomalies.

---

## 2. Testing Pyramid
Our automation strategy follows a strict pyramid structure to ensure rapid feedback loops:
*   **Unit Tests (70%):** Fast, isolated tests validating individual functions and classes. Handled by engineers during development.
*   **Integration Tests (20%):** Validates interactions between internal modules (e.g., Database <-> Backend Service).
*   **End-to-End (E2E) Tests (10%):** Browser-based tests validating critical user journeys (e.g., logging in, connecting GitHub, reviewing a PR).
*   **Exploratory Testing:** Manual, human-driven testing focused on complex UX edge cases and AI hallucinations that automated scripts cannot catch.

---

## 3. Functional Testing
### Core Modules
*   **Authentication:** 
    *   *Positive:* Successful OAuth login via GitHub.
    *   *Negative:* Expired tokens, revoked GitHub permissions, malformed JWTs.
*   **Repository Analysis:**
    *   *Positive:* Successful parsing of an AST; AI generates valid findings.
    *   *Negative:* Empty repository, unsupported language, repository > 5GB (should fail gracefully).
*   **Findings & Reports:**
    *   *Edge Cases:* A finding tied to a file that was deleted in a subsequent commit.

---

## 4. AI Evaluation Strategy (The "AI Sandbox")
Traditional deterministic testing fails on probabilistic AI models. We use an **Evaluation Pipeline** (evals) to measure AI quality.
*   **The Golden Dataset:** A curated set of 50 synthetic repositories containing known, documented vulnerabilities (e.g., SQLi, XSS, N+1 queries) and architectural flaws.
*   **Measurement:**
    *   *Recall:* Did the AI find the known vulnerability? (Target: >95%).
    *   *Precision:* Did the AI flag safe code as vulnerable? (False Positive Rate Target: <5%).
*   **Prompt Regression:** Every change to a system prompt triggers an analysis against the Golden Dataset. If accuracy drops, the PR is blocked.

---

## 5. API Testing
*   **Contract Testing:** Using Pact to ensure the Frontend and Backend adhere to the agreed-upon OpenAPI specification.
*   **Validation:** Ensuring exact JSON schema compliance. Testing HTTP status code correctness (e.g., 401 vs 403).
*   **Rate Limiting:** Firing 10,000 requests to verify the API returns a `429 Too Many Requests` response precisely at the threshold limit.

---

## 6. Performance Testing
*   **Load Testing:** Simulating 1,000 concurrent repository webhook payloads using k6.
*   **Spike Testing:** Simulating a sudden influx of 5,000 PRs in 60 seconds to validate KEDA/HPA worker auto-scaling.
*   **Targets:**
    *   API Response (p95): < 200ms.
    *   Analysis Job Queue Time: < 30 seconds.
    *   Analysis Job Completion: < 3 minutes (for repos under 1M LOC).

---

## 7. Security Testing (DevSecOps)
*   **SAST/SCA:** SonarQube and Snyk scan our own platform's source code during CI.
*   **DAST:** OWASP ZAP automatically spiders the Staging environment searching for injection flaws and misconfigurations.
*   **AI Abuse Testing:** Automated red-teaming. Feeding malicious repositories containing prompt injection payloads to ensure the AI does not leak internal system prompts.

---

## 8. Accessibility Testing (a11y)
*   **Automated:** `axe-core` integrated into E2E testing pipelines to flag missing ARIA labels and low contrast ratios.
*   **Manual:** Monthly audits navigating the core UI using only a keyboard and a screen reader (NVDA/VoiceOver) to ensure full WCAG 2.1 AA compliance.

---

## 9. Compatibility Testing
*   **Browsers:** Automated UI testing across the latest versions of Chrome, Firefox, Safari, and Edge.
*   **Responsiveness:** Validating layout integrity on Desktop (1920px), Tablet (768px), and Mobile (375px) viewports using Playwright device emulation.

---

## 10. Test Data Strategy
*   **Anonymization:** Production data is NEVER copied to Staging or QA environments.
*   **Synthetic Repos:** A specialized script generates massive, complex codebases filled with specific design patterns to stress-test the AST parser and AI context window without using proprietary customer code.

---

## 11. Test Automation Strategy
*   **Backend:** Go `testing` package + Testcontainers (for spinning up ephemeral Postgres/Redis instances).
*   **Frontend:** Vitest for unit logic; Playwright for E2E user flows.
*   **CI Integration:** GitHub Actions blocks any merge to `main` unless test coverage is maintained and all test suites pass.

---

## 12. Release Validation (Quality Gates)
Before a release is promoted from Staging to Production, it must pass:
1.  **Code Coverage Gate:** > 80% line coverage.
2.  **Security Gate:** Zero Critical/High vulnerabilities.
3.  **AI Eval Gate:** No regression in the Golden Dataset accuracy score.
4.  **Smoke Test Gate:** Successful automated run of core E2E flows on the Staging cluster.

---

## 13. Defect Management
*   **Lifecycle:** New -> Triaged -> In Progress -> In Review -> QA Validating -> Closed.
*   **Severity Levels:**
    *   `S1 (Critical):` Platform down, Data Breach. (Fix immediately).
    *   `S2 (High):` Core feature broken (e.g., Cannot analyze repos). (Fix within 24h).
    *   `S3 (Medium):` Non-critical bug, UI glitch. (Fix next sprint).
*   **Root Cause Analysis:** Required for all S1/S2 defects to prevent recurrence.

---

## 14. Observability During Testing
*   **Flaky Tests:** Identified via Datadog CI Visibility. Any test that fluctuates without code changes is quarantined and removed from the blocking path until fixed.
*   **Metrics:** Tracking build duration. If CI takes longer than 15 minutes, engineering effort is diverted to optimize the pipeline.

---

## 15. Future Evolution
*   **Chaos Engineering:** Periodically shutting down random Kubernetes nodes or terminating database connections in Staging (via Gremlin/Chaos Mesh) to prove system resilience.
*   **Autonomous Test Generation:** Utilizing an internal AI agent to generate edge-case Unit Tests for newly written functions.

---

## 16. Architecture Diagrams

### Testing Pyramid
```mermaid
graph TD
    A[Exploratory / Manual] -->|1%| B
    B[End-to-End Tests] -->|9%| C
    C[Integration Tests] -->|20%| D
    D[Unit Tests] -->|70%| E
    
    style A fill:#ff9999,stroke:#333,stroke-width:2px
    style B fill:#ffcc99,stroke:#333,stroke-width:2px
    style C fill:#ffff99,stroke:#333,stroke-width:2px
    style D fill:#ccffcc,stroke:#333,stroke-width:2px
```

### CI/CD Testing Pipeline
```mermaid
graph LR
    Push[Code Push] --> Unit[Unit Tests]
    Push --> SAST[Security Scan]
    
    Unit --> Build[Build Image]
    SAST --> Build
    
    Build --> Int[Integration Tests]
    Int --> AI[AI Evals Dataset]
    
    AI --> E2E[Playwright E2E Tests]
    E2E --> Gate{Release Gate}
    
    Gate -->|Pass| Deploy[Deploy to Staging]
    Gate -->|Fail| Reject[Block PR]
```

### AI Evaluation Pipeline
```mermaid
graph TD
    Commit[Prompt/Model Change] --> Clone[Clone Golden Dataset]
    Clone --> Analyze[Run Analysis Engine]
    
    Analyze --> Compare{Compare Findings}
    
    Compare -->|Matched Known Flaws| Success[Score: High Precision/Recall]
    Compare -->|Missed Flaws| FN[Log False Negatives]
    Compare -->|Hallucinated Flaws| FP[Log False Positives]
    
    Success --> Pass[Pass Quality Gate]
    FN --> Block[Fail Pipeline]
    FP --> Block
```
