# Engineering Backlog & Sprint Planning
**Project:** AI-Powered Code Review & Security Analysis Platform

---

## 1. Program Breakdown & Initiatives
*   **Program:** AI Code Review Platform (v1.0 GA)
*   **Initiative 1:** Core Infrastructure & Foundation
*   **Initiative 2:** GitHub Integration & Repo Management
*   **Initiative 3:** AI Analysis Engine
*   **Initiative 4:** Developer Experience & Dashboard

---

## 2. Epics
### Epic 1: Foundation & Infrastructure (Initiative 1)
*   **Business Objective:** Establish a secure, scalable foundation capable of SOC 2 compliance.
*   **Technical Objective:** Deploy Kubernetes (EKS), Aurora DB, Redis, and setup CI/CD.
*   **Scope:** Cloud infrastructure, CI/CD pipelines, database schema migrations.
*   **Dependencies:** None.
*   **Estimated Complexity:** High (2 Sprints)
*   **Acceptance Criteria:** A blank API and React frontend deploy automatically to Staging on PR merge.

### Epic 2: Authentication & GitHub Sync (Initiative 2)
*   **Business Objective:** Allow developers to seamlessly onboard via GitHub.
*   **Technical Objective:** Implement OAuth, JWT sessions, and the GitHub App integration.
*   **Scope:** Login flows, token storage, Repo listing from GitHub API.
*   **Dependencies:** Epic 1.

### Epic 3: AI Code Review Engine (Initiative 3)
*   **Business Objective:** Automatically detect security vulnerabilities and architectural flaws in PRs.
*   **Technical Objective:** Implement AST parsing, vector DB storage, RAG pipelines, and LLM Orchestration.
*   **Scope:** Ephemeral cloners, AST parser, AI Agent orchestration.
*   **Dependencies:** Epic 2.

---

## 3. Features
*(Breaking down Epic 2: Authentication & GitHub Sync)*

### Feature 2.1: GitHub OAuth Login
*   **Description:** Enable users to log in using their GitHub credentials.
*   **Priority:** Must Have (v1).
*   **User Value:** Frictionless onboarding.
*   **Technical Notes:** Use NextAuth.js or custom Go OAuth flow. Store JWTs in HttpOnly cookies.
*   **Acceptance Criteria:** User clicks "Log in with GitHub", is redirected, authorizes the app, and is redirected to the dashboard logged in.

---

## 4. User Stories
*(Breaking down Feature 2.1: GitHub OAuth Login)*

### Story 2.1.1: As a developer, I want to authenticate via GitHub so that I can access my dashboard securely.
*   **Story Points:** 5
*   **Acceptance Criteria:**
    1.  Login button initiates OAuth 2.0 flow.
    2.  Successful auth creates a User record in DB (if new) or updates `last_login` (if existing).
    3.  Backend issues a signed JWT.
    4.  Frontend redirects to `/dashboard`.
*   **Edge Cases:** GitHub API timeout, user denies authorization.
*   **Error Handling:** Display friendly "Authentication Failed" toast.

---

## 5. Engineering Tasks
*(Breaking down Story 2.1.1)*

*   **[Backend] Task 1:** Create `users` and `sessions` tables via DB migration (Flyway/Go-Migrate).
*   **[Backend] Task 2:** Implement `/auth/oauth/github/callback` endpoint.
*   **[Backend] Task 3:** Implement JWT signing and cookie injection logic.
*   **[Frontend] Task 4:** Build `LoginPage` component with "Sign In" button.
*   **[Frontend] Task 5:** Implement Global Auth Context/Provider to check session state.
*   **[Security] Task 6:** Validate `state` parameter to prevent CSRF during OAuth flow.
*   **[QA] Task 7:** Write Playwright E2E test mocking the GitHub OAuth callback.

---

## 6. Sprint Planning (Example Sprints)

### Sprint 0: Foundation
*   **Goal:** Establish local dev environments and initial cloud IaC.
*   **Deliverables:** GitHub Actions CI, Terraform applied for EKS/RDS.
*   **Dependencies:** Cloud accounts provisioned.

### Sprint 1: Identity & Landing
*   **Goal:** Users can authenticate and view their profile.
*   **Deliverables:** GitHub OAuth, User DB, Dashboard Layout.
*   **Demo Objectives:** Show a local user logging in via GitHub.

### Sprint 2: Webhooks & Cloning
*   **Goal:** Platform successfully receives a GitHub webhook and clones the repository into a secure sandbox.
*   **Deliverables:** Webhook ingress API, Ephemeral KEDA workers, `tmpfs` cloning logic.
*   **Risks:** Git cloning performance on massive repositories.

### Sprint 3: The AI Brain
*   **Goal:** Parse cloned code into ASTs and pass to the LLM orchestration pipeline.
*   **Deliverables:** AST extraction script, `pgvector` inserts, initial System Prompts.
*   **Demo Objectives:** Prove the AI can correctly identify a hardcoded API key in a test repo.

---

## 7. Definition of Ready (DoR) & Definition of Done (DoD)

### Definition of Ready (DoR)
Before a story enters a Sprint, it must have:
1.  Clear Acceptance Criteria defined by the PM.
2.  UX/UI designs approved in Figma (if applicable).
3.  Architectural approach agreed upon by Principal Engineer.
4.  Story points estimated by the delivery team.

### Definition of Done (DoD)
A story is not complete until:
1.  Code is peer-reviewed by at least 1 other engineer.
2.  Unit tests pass (coverage > 80%).
3.  E2E/Integration tests pass on CI.
4.  No Critical/High severity issues found by SAST/SCA scanners.
5.  Feature is deployed to Staging and validated by QA.
6.  Product Manager signs off.

---

## 8. Prioritization (WSJF - Weighted Shortest Job First)
*   **Highest WSJF (Do First):** Core Infrastructure, Auth, Repo Cloning. (High business value, unblocks everything else).
*   **Medium WSJF:** AI Prompts, UI Dashboard, Report Generation.
*   **Lowest WSJF (Do Last):** Enterprise SSO, Custom User Preferences, PDF Export (High complexity, lower immediate MVP value).

---

## 9. Team Responsibilities (RACI Matrix)

| Task | Product | Eng Manager | Backend Dev | Frontend Dev | DevOps | QA |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Write User Stories** | A/R | C | I | I | I | C |
| **Estimate Points** | C | A | R | R | R | R |
| **Write Feature Code**| I | A | R | R | I | C |
| **Setup CI/CD** | I | A | C | I | R | I |
| **Write E2E Tests** | I | A | C | C | I | R |

*(R=Responsible, A=Accountable, C=Consulted, I=Informed)*

---

## 10. Engineering Metrics
*   **Sprint Velocity:** Measured in completed story points per 2-week sprint.
*   **Lead Time:** Time from Story creation to Production deployment.
*   **Cycle Time:** Time from Story moving to "In Progress" to "Done".
*   **Change Failure Rate:** Percentage of deployments requiring hotfixes or rollbacks (Target < 2%).
*   **AI False Positive Rate:** Tracked automatically via the AI Evals Golden Dataset (Target < 5%).

---

## 11. Diagrams

### Work Hierarchy
```mermaid
graph TD
    P[Program: AI Code Review] --> I[Initiative: Integration]
    I --> E[Epic: GitHub Sync]
    E --> F[Feature: OAuth Login]
    F --> S[Story: As a Dev, I want to login...]
    S --> TB[Task: Backend Route]
    S --> TF[Task: Frontend UI]
    S --> TQ[Task: QA Playwright Test]
```

### Sprint Timeline
```mermaid
gantt
    title Sprint Release Plan
    dateFormat  YYYY-MM-DD
    section MVP
    Sprint 0 (Setup)          :active, s0, 2026-08-01, 14d
    Sprint 1 (Auth)           :s1, after s0, 14d
    Sprint 2 (Webhooks)       :s2, after s1, 14d
    Sprint 3 (AI Pipeline)    :s3, after s2, 14d
    Sprint 4 (Dashboard UI)   :s4, after s3, 14d
    section Launch
    Sprint 5 (Hardening)      :s5, after s4, 14d
    Version 1.0 GA            :milestone, after s5, 0d
```

### Dependency Graph (Epic Level)
```mermaid
graph LR
    E1[Epic 1: Infrastructure] --> E2[Epic 2: GitHub Auth]
    E2 --> E3[Epic 3: Ephemeral Cloning]
    E3 --> E4[Epic 4: AST Parsing]
    E4 --> E5[Epic 5: LLM Pipeline]
    E5 --> E6[Epic 6: PR Comments & UI]
```
