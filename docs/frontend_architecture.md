# Frontend Architecture & Design System Document
**Project:** AI-Powered Code Review & Security Analysis Platform

---

## 1. Frontend Vision
### Goals & UX Philosophy
The frontend must deliver a seamless, native-like experience that empowers developers without getting in their way. The UI must feel professional, lightning-fast, and deeply integrated into their daily workflows. The platform must inspire confidence and trust, essential for a tool enforcing security and architectural standards.
### Principles
*   **Data-Dense but Not Overwhelming:** Engineers need maximum context (code diffs, dependency maps) without cognitive overload. We achieve this through progressive disclosure.
*   **Accessibility First:** Accessibility (a11y) is not an afterthought; it is baked into the DNA of the component library.
*   **Performance is a Feature:** The UI must render complex ASTs and thousand-line diffs without jank, leveraging virtualization and web workers.

---

## 2. Information Architecture
### Navigation Hierarchy
*   **Global Navigation (Sidebar):** Context-switcher (Organizations), Dashboard, Repositories, Settings, Help.
*   **Workspace Navigation (Top Nav):** Breadcrumbs (Org > Repo > Pull Request), Global Search (`Cmd+K`), User Profile.
*   **Repository Navigation (Tabs):** Overview, Findings, Pull Requests, Architecture Map, Settings.
*   **Content Organization:** Findings are prioritized by severity and grouped by category (Security, Bug, Architecture).

---

## 3. Application Structure
The application uses a nested layout hierarchy to preserve state across route transitions.
*   `RootLayout` (Global Providers: Auth, Theme, Toast)
    *   `AuthLayout` (Login/Signup minimal wrapper)
    *   `DashboardLayout` (Global Sidebar + Topbar)
        *   `OrganizationView`
        *   `RepositoryLayout` (Repo-specific context)
            *   `AnalysisDetailView`

---

## 4. Design System (Tokens)
### Design Principles
We utilize a stark, high-contrast, developer-centric aesthetic inspired by modern tools like Linear and GitHub.
### Color System
*   **Base:** `slate-50` to `slate-900` for deep, neutral backgrounds.
*   **Brand (Primary):** `indigo-500` for primary actions and focus states.
*   **Semantic:**
    *   `critical/error:` `rose-500` (High visibility for security flaws).
    *   `warning:` `amber-500` (Architectural warnings).
    *   `success:` `emerald-500` (Clean code, resolved issues).
    *   `info:` `blue-500` (AI explanations).
### Typography & Spacing
*   **Font Family:** Inter (UI), JetBrains Mono (Code/AST).
*   **Spacing Scale:** 4px baseline grid (4, 8, 12, 16, 24, 32, 48, 64).
*   **Elevation & Shadows:** Soft, diffuse shadows for Light Mode; sharp, border-driven elevation for Dark Mode.
### Dark/Light Mode
The platform defaults to Dark Mode to align with developer preferences but supports system-preference synchronization via CSS variables (`--color-background`).

---

## 5. Component Architecture
Components are built using atomic design principles. All components strictly adhere to WAI-ARIA authoring practices.
### Core Categories
*   **Layout:** `Container`, `Grid`, `Stack`, `Sidebar`.
*   **Inputs:** `TextField`, `Select`, `Combobox` (for Repo search), `Toggle`.
*   **Data Display:** `Badge` (Severities), `DataGrid` (Paginated findings), `Avatar`.
*   **Feedback:** `Toast` (Ephemeral), `Alert` (Persistent), `Skeleton` (Loading).
### Specialized Domain Components
*   **`DiffViewer`:** A highly optimized component leveraging virtualization to render massive code diffs side-by-side or inline, overlaying AI annotations directly on the affected lines.
*   **`FindingCard`:** Displays a specific issue. *Variants:* Security, Bug. *States:* Expanded (showing AI reasoning), Collapsed, Resolved.
*   **`AIChatPanel`:** A persistent, collapsible drawer for natural language repository queries, featuring streaming text responses and markdown rendering.

---

## 6. State Management Strategy
*   **Server State:** Managed via a robust data-fetching library (e.g., React Query, SWR, or Apollo) to handle caching, background synchronization, and automatic retries.
*   **Local UI State:** Managed via localized hooks (`useState`, `useReducer`) for ephemeral states like modal visibility or dropdowns.
*   **Global Client State:** Kept to an absolute minimum. A lightweight store (e.g., Zustand) manages global preferences (Theme, Sidebar expansion).
*   **Optimistic Updates:** When a user marks a finding as "Ignored", the UI updates instantly while the request processes in the background.

---

## 7. UX Flows
### Connecting GitHub
*   **Flow:** User clicks "Connect" -> OAuth redirect -> User selects repos -> Redirect back.
*   **State:** Loading spinner overlays the dashboard during sync. 
*   **Success:** Toast appears; Dashboard populates with repo cards.
### Viewing Findings
*   **Flow:** User clicks a PR -> Presented with a split view (Diff on left, Findings list on right). Clicking a finding scrolls the diff to the exact line and highlights it.

---

## 8. Accessibility (a11y)
*   **Target:** Strict compliance with WCAG 2.1 AA.
*   **Keyboard Navigation:** Every actionable element must be reachable via `Tab`. The `DiffViewer` supports `J/K` vim-style navigation for jumping between findings.
*   **Focus Management:** Modals trap focus; closing a modal returns focus to the trigger element.
*   **Color Contrast:** All text must meet a minimum 4.5:1 contrast ratio against its background.

---

## 9. Performance
*   **Virtualization:** The `DiffViewer` and `DataGrid` use virtualization (e.g., `react-virtual`) to render only the DOM nodes visible in the viewport.
*   **Code Splitting:** Route-based splitting ensures users only download JavaScript for the page they are viewing. The heavy `DiffViewer` library is lazy-loaded.
*   **Asset Optimization:** Icons are served as inline SVGs.

---

## 10. Error Handling
*   **Network Failures:** Intercepted globally. Displays a subtle "Offline" indicator. Forms disable submission with a "Connection lost" tooltip.
*   **AI Failures:** If the AI service times out during Chat, a graceful fallback message appears: *"The AI engine is currently experiencing high load. Please try your query again in a moment."*
*   **Error Boundaries:** React Error Boundaries prevent entire page crashes, replacing broken components with a stylized fallback UI and a "Report Issue" button.

---

## 11. Responsive Design
*   **Desktop (1024px+):** Full 3-column layout (Sidebar, Main Content, AI Chat Drawer).
*   **Tablet (768px - 1023px):** Sidebar collapses into a hamburger menu. Chat drawer overlays content.
*   **Mobile (<768px):** The `DiffViewer` switches to a simplified, inline-only view. Complex architectural graphs are replaced with summary lists.

---

## 12. Security Considerations
*   **XSS Prevention:** All user-generated content (including repository code and AI Markdown outputs) is strictly sanitized (e.g., via `DOMPurify`) before rendering. `dangerouslySetInnerHTML` is explicitly banned without automated linting exceptions.
*   **Token Storage:** JWT tokens are stored in HTTP-only, secure cookies, never in `localStorage`, to prevent extraction via XSS.
*   **CSRF:** Mitigation via SameSite cookie attributes and standard anti-CSRF tokens.

---

## 13. Frontend Quality Standards
*   **Testing:** 
    *   Unit/Integration: Vitest/Jest + React Testing Library for core component logic.
    *   E2E: Playwright for critical user journeys (Login, Sync Repo, Review PR).
*   **Documentation:** Storybook is mandatory for all components in the Design System.
*   **Maintainability:** Strict ESLint rules (including `eslint-plugin-jsx-a11y`) and Prettier enforced via pre-commit hooks.

---

## 14. Future Expansion
*   **Plugins:** The architecture supports dynamic component injection to allow enterprise customers to render custom internal compliance widgets on the dashboard.
*   **White-labeling:** The CSS variable token system allows instant white-labeling by overriding the `--color-primary` and logo assets.

---

## 15. Diagrams

### Sitemap & Route Hierarchy
```mermaid
graph TD
    Root[/] --> Auth[/auth/login]
    Root --> Dash[/dashboard]
    Dash --> Org[/org/{org_id}]
    Org --> Repos[/repos]
    Org --> Settings[/settings]
    Repos --> RepoDetail[/repos/{repo_id}]
    RepoDetail --> PRs[/repos/{repo_id}/prs]
    RepoDetail --> Arch[/repos/{repo_id}/architecture]
    PRs --> PRDetail[/repos/{repo_id}/prs/{pr_id}]
```

### Component Hierarchy (PR Detail View)
```mermaid
graph TD
    Page[PR Detail Page] --> Layout[Dashboard Layout]
    Layout --> Sidebar[Global Sidebar]
    Layout --> Main[Main Content Area]
    Main --> Header[PR Header & Metadata]
    Main --> SplitView[Split Pane Layout]
    
    SplitView --> Left[Left: Diff Viewer]
    Left --> CodeLine[Virtualized Code Line]
    CodeLine --> AI_Annotation[AI Inline Annotation]
    
    SplitView --> Right[Right: Findings Panel]
    Right --> Filter[Severity Filters]
    Right --> FindingList[Virtualized Finding List]
    FindingList --> FindingCard[Finding Card]
```

### State Flow (Optimistic UI Update)
```mermaid
sequenceDiagram
    participant U as User
    participant C as FindingCard (UI)
    participant S as Server State Cache
    participant API as Backend API
    
    U->>C: Clicks "Ignore Finding"
    C->>S: Mutate cache (Status = Ignored)
    S-->>C: Immediate UI Update (Green Check)
    C->>API: PATCH /findings/{id} {status: 'ignored'}
    alt API Success
        API-->>S: 200 OK
    else API Failure
        API-->>S: 500 Error
        S->>S: Rollback cache to 'Open'
        S-->>C: Revert UI Update
        C->>U: Show Error Toast
    end
```
