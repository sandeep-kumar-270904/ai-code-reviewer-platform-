# Engineering Handbook & Project Blueprint
**Project:** AI-Powered Code Review & Security Analysis Platform

---

## 1. Engineering Vision
We build software that developers trust. Our code must be as secure and performant as the code we are analyzing for our customers.
*   **Quality over Speed:** A shipped feature that hallucinates vulnerabilities destroys trust. We prefer to ship later than ship broken.
*   **Automate Everything:** If you do it twice, script it. If you do it three times, put it in CI.
*   **Documentation is Code:** An undocumented feature is an unfinished feature.

---

## 2. Project Structure (Monorepo)
We utilize a Turborepo-managed monorepo to colocate related services, share types, and streamline CI.

```text
ai-code-reviewer/
├── apps/
│   ├── web/                # Next.js Frontend Dashboard
│   ├── api-gateway/        # Go (Golang) Main API & Orchestrator
│   └── ai-worker/          # Python FastAPI (RAG & LLM Engine)
├── packages/
│   ├── shared-types/       # TypeScript interfaces shared across Node apps
│   ├── ui/                 # React Component Library (Design System)
│   └── logger/             # Centralized logging configuration
├── infrastructure/         
│   ├── terraform/          # AWS Cloud provisioning
│   └── k8s/                # Kubernetes manifests & Helm charts
├── docs/                   # Architectural blueprints & ADRs
├── scripts/                # Local dev environment setup scripts
└── .github/                # GitHub Actions CI/CD workflows
```

---

## 3. Technology Stack (Locked for v1.0)
*   **Backend (Core API):** **Go (Golang)**. 
    *   *Why:* Unmatched concurrency (goroutines) for handling massive webhook bursts; extremely low memory footprint for running thousands of ephemeral AST parsers.
*   **Frontend:** **Next.js (React) + TypeScript + Tailwind CSS**.
    *   *Why:* Industry standard. SSR for performance, immense ecosystem for virtualized lists (vital for the DiffViewer component).
*   **AI Engine:** **Python (FastAPI)**.
    *   *Why:* The AI/ML ecosystem (LangChain, OpenAI SDK, Evals) is fundamentally built around Python. 
*   **Database:** **PostgreSQL + `pgvector`**.
*   **Cache & Message Queue:** **Redis**.
*   **Cloud & Orchestration:** **AWS EKS** (Elastic Kubernetes Service).
*   **IaC:** **Terraform**.

---

## 4. Local Development Environment
*   **Prerequisites:** Docker Desktop, Go 1.21+, Node 20+, Python 3.11+.
*   **Setup Workflow:**
    1.  `git clone <repo>`
    2.  `cp .env.example .env` (Insert personal OpenAI API keys).
    3.  `make dev` (Spins up Postgres, Redis, and local API servers via Docker Compose).
*   **Troubleshooting:** See `docs/runbooks/local-dev-issues.md`.

---

## 5. Git Workflow (Trunk-Based Development)
*   **Branching:** Short-lived feature branches branching from `main`.
*   **Naming:** `feat/github-oauth`, `fix/diff-viewer-crash`, `chore/update-deps`.
*   **Commits:** Conventional Commits required (e.g., `feat(auth): implement JWT signing`).
*   **PRs:** PRs must be small (< 500 lines of code). Massive PRs will be rejected by reviewers.

---

## 6. Coding Standards
*   **Go:** Follow Effective Go. Use `gofmt` and `golangci-lint`. Return errors explicitly.
*   **TypeScript/React:** Strict mode enabled. No `any` types. Functional components with Hooks. Use ESLint and Prettier.
*   **Python:** PEP 8 compliance. Use `black` for formatting and `mypy` for static typing.

---

## 7. Code Review Guidelines
*   **Checklist:** 
    1. Does it solve the issue? 
    2. Are there tests? 
    3. Is it secure? (No hardcoded secrets, input validated). 
    4. Is the code readable?
*   **Approvals:** Requires at least 1 Senior Engineer approval. 
*   **AI Code:** Any changes to system prompts require approval from the AI Systems Architect.

---

## 8. Development Workflow
`Issue Created (Jira)` -> `Branch Cut` -> `Draft PR Opened` -> `Code Written & Tests Passed` -> `Marked Ready for Review` -> `Approved` -> `Squash Merge to Main` -> `Auto-Deploy to Staging`.

---

## 9. Testing Standards
*   **Unit Tests:** Mandatory for all business logic (Target: 80% coverage).
*   **Integration Tests:** API endpoints must be tested against a real (containerized) database.
*   **AI Evals:** Any prompt change must run against the `golden_dataset` and score > 95% precision before merge.

---

## 10. Documentation Standards
*   **ADRs (Architecture Decision Records):** Stored in `docs/adrs/`. Required anytime a new database, framework, or architectural pattern is introduced.
*   **APIs:** Auto-generated via Swagger/OpenAPI annotations in the Go code.

---

## 11. Security Practices
*   **Secrets:** Never commit `.env` files. Use AWS Secrets Manager.
*   **Dependencies:** Dependabot runs weekly. Critical CVEs must be patched within 24 hours.

---

## 12. CI/CD Workflow
*   **On Push to Branch:** Linter, Unit Tests, SAST (Trivy).
*   **On PR Open:** Integration Tests, AI Evals, Ephemeral Sandbox deployed.
*   **On Merge to Main:** Docker image built, pushed to ECR, deployed to Staging EKS via ArgoCD.
*   **To Production:** Manual promotion via GitHub Releases.

---

## 13. Observability Standards
*   Every API request receives an `X-Request-ID` injected at the Gateway and passed to all microservices for distributed tracing in Datadog.
*   Errors are logged with stack traces to Sentry.

---

## 14. Sprint Execution Guide
*   **Cadence:** 2-week sprints. Starts Wednesday (avoids Monday/Friday holidays).
*   **Ceremonies:** 15-min Daily Standup, 1-hr Sprint Planning, 1-hr Retrospective.
*   **Estimation:** Fibonacci story points (1, 2, 3, 5, 8). 8 points is the maximum; anything larger must be broken down.

---

## 15. Quality Gates
1.  CI Build Pass.
2.  SonarQube Quality Gate (0 bugs, 0 vulnerabilities, < 5% code smell).
3.  Peer Review Approval.

---

## 16. Developer Onboarding
*   **Day 1:** Get access to GitHub, AWS, Datadog, Slack. Setup local machine.
*   **Day 2:** Read the Engineering Handbook. Run the platform locally.
*   **Day 3:** Pick a "Good First Issue" from the backlog and submit a PR.

---

## 17. Release Management
*   **Versioning:** Semantic Versioning (`v1.2.0`).
*   **Rollbacks:** Handled instantly via ArgoCD by reverting the Git commit in the infrastructure repository.

---

## 18. Engineering Metrics
*   Monitored via GitHub Insights and Datadog. Primary focus on minimizing **Cycle Time** (keeping PRs small and reviews fast).

---

## 19. Architecture Diagrams

### Development Lifecycle
```mermaid
graph LR
    Dev[Developer] --> Branch[git checkout -b]
    Branch --> Code[Write Code & Tests]
    Code --> Commit[git commit -m]
    Commit --> PR[Open Pull Request]
    
    PR --> CI{GitHub Actions CI}
    CI -->|Fail| Code
    CI -->|Pass| Review[Peer Review]
    
    Review -->|Request Changes| Code
    Review -->|Approve| Merge[Squash & Merge]
    
    Merge --> DeployStaging[Auto-Deploy to Staging]
```

### Monorepo Dependency Graph
```mermaid
graph TD
    UI[packages/ui] --> Web[apps/web (Next.js)]
    Types[packages/shared-types] --> Web
    Types --> API[apps/api-gateway (Go)]
    
    API --> AI[apps/ai-worker (Python)]
    AI --> API
```

### Developer Onboarding Flow
```mermaid
stateDiagram-v2
    [*] --> AccessGranted
    AccessGranted --> ReadDocs: Read Engineering Handbook
    ReadDocs --> LocalSetup: Run `make dev`
    LocalSetup --> FirstPR: Pick "Good First Issue"
    FirstPR --> PRMerged
    PRMerged --> [*]: Fully Onboarded
```
