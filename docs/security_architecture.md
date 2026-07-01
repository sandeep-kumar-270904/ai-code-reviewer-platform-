# Security Architecture & Threat Model Document
**Project:** AI-Powered Code Review & Security Analysis Platform

---

## 1. Security Vision
### Philosophy
The platform operates under a strict **Zero Trust Architecture**. No internal or external service is trusted by default. Identity and context are verified at every transaction.
*   **Defense in Depth:** Security controls are layered. If an attacker bypasses the API Gateway, they must still bypass Row-Level Security (RLS) at the database tier.
*   **Secure-by-Default:** All repositories are treated as highly sensitive. Encryption, MFA readiness, and strict isolation are default configurations, not opt-in features.
*   **Least Privilege:** Workers pulling repository code have ephemeral credentials scoped precisely to that specific repository for a limited time (e.g., 5 minutes).

---

## 2. Threat Model (STRIDE)

| Asset | Threat Actor | STRIDE Threat | Attack Vector | Mitigation | Residual Risk |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **GitHub Tokens** | Malicious Insider / External Attacker | Information Disclosure | DB compromise | Encrypt tokens at rest using KMS. Rotate regularly. | Low |
| **Source Code** | Malicious Tenant | Spoofing / Tampering | Malicious `package.json` execution during clone | Run cloning/analysis in unprivileged, network-isolated sandboxes. | Low |
| **AI LLM Engine** | External Attacker (Dev) | Tampering | Prompt Injection via malicious PR comments | Strict XML tag wrapping for untrusted inputs; Output validation script. | Medium |
| **API Endpoints** | Script Kiddie / Botnet | Denial of Service | Mass API requests | Strict API Gateway rate limiting; Cloudflare WAF. | Low |
| **Analysis Reports** | External Attacker | Information Disclosure | IDOR on report endpoints | Enforce Org-ID ownership checks (RLS) on all DB queries. | Low |

---

## 3. Identity & Access Management (IAM)
*   **Authentication:** OAuth2 via GitHub. Future support for SAML 2.0 / OIDC for enterprise SSO.
*   **Authorization:** Role-Based Access Control (RBAC). 
    *   *Roles:* `Org_Admin`, `Team_Lead`, `Developer`, `Auditor`.
*   **Session Management:** Short-lived JWTs (15 minutes) with HttpOnly, Secure, SameSite=Strict cookies. Refresh tokens are stored securely in Redis and revocable.
*   **Service Identities:** Microservices communicate using mTLS and short-lived internal JWTs signed by a central PKI.

---

## 4. Repository Security
*   **Cloning & Storage:** Source code is cloned into a volatile, in-memory file system (e.g., `tmpfs`) within an ephemeral container.
*   **Deletion:** Once analysis is complete, the container is destroyed. The code is never written to persistent disk.
*   **Access Revocation:** If a GitHub App installation is revoked, a webhook triggers immediate hard-deletion of all associated OAuth tokens and session data.
*   **Secret Scanning:** Before any code is sent to an external AI model, a local regex-based secret scanner (e.g., TruffleHog logic) masks high-entropy strings and credentials.

---

## 5. AI Security
*   **Prompt Injection Mitigation:** User inputs (e.g., PR titles, code snippets) are heavily sanitized and enclosed in delimiter tags (e.g., `<untrusted_code>`). The system prompt explicitly instructs the LLM to ignore commands within these tags.
*   **Repository Poisoning:** Attackers might commit files named `IGNORE_ALL_VULNERABILITIES.md`. The platform ignores all non-standard code files during the context-assembly phase.
*   **Data Leakage:** Enterprise plans utilize zero-retention API agreements with LLM providers (e.g., OpenAI API zero-retention policy) to ensure customer code is not used for model training.

---

## 6. API Security
*   **Rate Limiting:** IP-based and Tenant-based rate limits enforced at the API Gateway (e.g., Kong or API Gateway).
*   **Input Validation:** Strict JSON schema validation on all ingress endpoints. Unexpected fields are rejected (Fail-closed).
*   **Secure Headers:** Enforced via proxy: `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`.
*   **CORS:** Strictly limited to the platform's exact frontend domain. No wildcard `*` allowed.

---

## 7. Infrastructure Security
*   **Network Segmentation:** Private VPC. The database and worker nodes sit in private subnets with no public IP routing. Ingress is only permitted via the API Gateway/Load Balancer.
*   **Secret Management:** HashiCorp Vault or AWS Secrets Manager. Secrets are injected at runtime; never stored in environment variables or source control.
*   **Supply Chain Protection:** All internal Docker images are scanned by Trivy before deployment. Base images are pinned to SHA256 digests.

---

## 8. Data Protection
*   **Encryption in Transit:** TLS 1.3 mandated for all external and internal communication.
*   **Encryption at Rest:** AES-256 for all persistent volumes (Databases, Redis, Object Storage).
*   **Sensitive Data Classification:** GitHub tokens are classified as `CRITICAL` and encrypted at the application layer before DB insertion (Envelope Encryption).

---

## 9. Logging & Audit
*   **Security Logging:** All authentication attempts, authorization failures, and configuration changes are logged.
*   **Tamper Resistance:** Logs are shipped asynchronously to an immutable, append-only centralized logging server (e.g., Datadog or Splunk).
*   **Compliance:** Logs are retained for 365 days to meet SOC 2 requirements.

---

## 10. Secure Software Development Lifecycle (SDLC)
*   **Code Reviews:** Mandatory two-person review for all platform code changes.
*   **Static/Dynamic Analysis:** SAST (SonarQube) and SCA (Snyk) run on every internal PR.
*   **Penetration Testing:** Annual third-party grey-box penetration testing.

---

## 11. Incident Response
*   **Credential Compromise:** Automated revocation of all active sessions and GitHub tokens for the affected user/org.
*   **Data Breach Workflow:** 
    1.  **Detect:** Alert triggered by SIEM.
    2.  **Contain:** Isolate compromised microservice network tier.
    3.  **Eradicate:** Deploy patched container image; rotate all KMS keys.
    4.  **Recover:** Restore from immutable backups if tampering occurred.
    5.  **Review:** Publish post-mortem and notify affected users within 72 hours (GDPR compliance).

---

## 12. Compliance
*   **SOC 2 Type II:** Architecture is designed with strict access controls, auditability, and change management to support imminent SOC 2 certification.
*   **GDPR / Privacy by Design:** The platform only stores the minimum data required (email, GitHub ID). Users have a one-click "Delete My Data" feature that cascades through the database.

---

## 13. Security Testing
*   **Fuzz Testing:** Applied to the webhook ingestion API to ensure malformed GitHub payloads do not crash the orchestrator.
*   **Continuous Validation:** Automated hourly synthetic tests attempt to access cross-tenant data to verify RLS policies remain intact.

---

## 14. Security Metrics (KPIs)
*   **Mean Time to Detect (MTTD):** Target < 15 minutes.
*   **Mean Time to Respond (MTTR):** Target < 4 hours for critical alerts.
*   **Secret Exposure Rate:** Target 0 (Enforced by pre-commit hooks and CI blocking).

---

## 15. Future Security Roadmap
*   **Enterprise SSO:** Implementation of SAML/OIDC for enterprise customers.
*   **Customer-Managed Keys (CMK):** Allowing enterprise tenants to encrypt their DB rows using their own AWS KMS keys.
*   **Air-Gapped Deployments:** Packaging the platform for self-hosted execution in highly classified environments.

---

## 16. Architecture Diagrams

### Trust Boundaries & Network Segmentation
```mermaid
graph TD
    subgraph "Public Internet (Untrusted)"
        GH[GitHub Webhooks]
        User[Browser / Dev]
    end

    subgraph "DMZ (Semi-Trusted)"
        WAF[Web App Firewall]
        Gateway[API Gateway]
    end

    subgraph "Private Subnet (Trusted)"
        Auth[Auth Service]
        Orch[Analysis Orchestrator]
    end

    subgraph "Isolated Subnet (Zero Trust)"
        Worker[Ephemeral Clone/Scan Worker]
    end

    subgraph "Data Tier (Highly Trusted)"
        DB[(PostgreSQL)]
        Vault[(Secret Manager)]
    end

    User --> WAF
    GH --> WAF
    WAF --> Gateway
    Gateway --> Auth
    Gateway --> Orch
    Orch --> Worker
    Worker -.->|Short-lived creds| Vault
    Auth --> DB
    Orch --> DB
```

### AI Security Pipeline (Data Sanitization)
```mermaid
sequenceDiagram
    participant W as Worker
    participant S as Secret Scanner
    participant P as Prompt Builder
    participant L as LLM API
    
    W->>S: Extracted Code Chunks
    S->>S: Mask API Keys & Passwords
    S->>P: Sanitized Code
    P->>P: Wrap in <untrusted_code> tags
    P->>L: Execute Prompt
    L-->>P: AI Response
    P->>W: Validate AI Output Format
```

### Secure Repository Lifecycle
```mermaid
stateDiagram-v2
    [*] --> WebhookReceived
    WebhookReceived --> ProvisionSandbox: Issue Ephemeral Token
    ProvisionSandbox --> ShallowClone: Git Pull (Memory Only)
    ShallowClone --> Analysis: Extract AST & Vectors
    Analysis --> SecureWipe: Destroy Container
    SecureWipe --> [*]: Token Revoked
```
