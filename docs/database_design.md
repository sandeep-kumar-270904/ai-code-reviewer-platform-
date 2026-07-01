# Database Design Document (DDD)
**Project:** AI-Powered Code Review & Security Analysis Platform

## 1. Database Overview
### Database Philosophy
The platform relies on a hybrid persistence strategy centered around a robust relational database. We utilize **PostgreSQL** as the primary datastore for transactional consistency, ACID compliance, and robust querying capabilities. 
*   **Vector Storage:** We utilize the `pgvector` extension within PostgreSQL to store and query AI embeddings, keeping relational metadata and vector data tightly coupled.
*   **Caching & Queuing:** Redis is used for ephemeral data, session management, and job queues.

### Design Principles
*   **Multi-Tenancy via Row-Level Security (RLS):** All queries are isolated by tenant (`organization_id`) at the database level to ensure strict data boundaries.
*   **Soft Deletes:** Data is never hard-deleted immediately (`deleted_at` timestamp), allowing for point-in-time recovery and audit compliance.
*   **UUIDs:** Primary keys use UUIDv7 (time-sorted) to ensure uniqueness across distributed systems and optimize indexing.

---

## 2. Entity Identification
*   **User:** Represents a human interacting with the platform.
*   **Organization:** The top-level billing and isolation boundary (tenant).
*   **Team:** Logical grouping of users within an organization.
*   **Repository:** A Git repository linked to the platform.
*   **PullRequest:** Represents a proposed set of changes requiring analysis.
*   **AnalysisJob:** Tracks the state and metadata of a background analysis execution.
*   **Finding:** A specific defect, vulnerability, or suggestion discovered during an analysis job.
*   **AuditLog:** Immutable record of system and user events.

---

## 3. Entity Relationship Model

### Mermaid ER Diagram
```mermaid
erDiagram
    ORGANIZATION ||--o{ USER_ORGANIZATION : has
    USER ||--o{ USER_ORGANIZATION : belongs_to
    ORGANIZATION ||--o{ TEAM : contains
    TEAM ||--o{ TEAM_MEMBER : has
    USER ||--o{ TEAM_MEMBER : belongs_to
    ORGANIZATION ||--o{ REPOSITORY : owns
    REPOSITORY ||--o{ PULL_REQUEST : contains
    PULL_REQUEST ||--o{ ANALYSIS_JOB : triggers
    ANALYSIS_JOB ||--o{ FINDING : produces
    REPOSITORY ||--o{ REPOSITORY_METADATA : has_context

    ORGANIZATION {
        uuid id PK
        string name
        string stripe_customer_id
    }
    USER {
        uuid id PK
        string github_id
        string email
    }
    REPOSITORY {
        uuid id PK
        uuid organization_id FK
        string github_repo_id
        string default_branch
    }
    ANALYSIS_JOB {
        uuid id PK
        uuid pull_request_id FK
        string status
        jsonb metadata
    }
    FINDING {
        uuid id PK
        uuid analysis_job_id FK
        string rule_id
        string severity
        string file_path
        int line_number
        text ai_suggestion
    }
```

---

## 4. Table Design

### 4.1 Organizations
*   **Purpose:** Tenant boundary for RBAC and billing.
*   **Columns:**
    *   `id` (UUIDv7, PK)
    *   `name` (VARCHAR 255, NOT NULL)
    *   `billing_plan` (VARCHAR 50, DEFAULT 'free')
    *   `stripe_customer_id` (VARCHAR 255, UNIQUE)
    *   `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
    *   `updated_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
    *   `deleted_at` (TIMESTAMPTZ, NULL)

### 4.2 Users
*   **Purpose:** Global identity.
*   **Columns:**
    *   `id` (UUIDv7, PK)
    *   `github_id` (VARCHAR 255, UNIQUE, NOT NULL)
    *   `email` (VARCHAR 255, UNIQUE, NOT NULL)
    *   `encrypted_github_token` (TEXT, NULL) - *Encrypted at application layer*

### 4.3 Repositories
*   **Purpose:** Core asset being analyzed.
*   **Columns:**
    *   `id` (UUIDv7, PK)
    *   `organization_id` (UUID, FK, NOT NULL)
    *   `github_repo_id` (VARCHAR 255, NOT NULL)
    *   `name` (VARCHAR 255, NOT NULL)
    *   `is_active` (BOOLEAN, DEFAULT TRUE)
    *   `health_score` (DECIMAL, NULL)
*   **Unique Constraint:** `(organization_id, github_repo_id)`

### 4.4 Analysis_Jobs
*   **Purpose:** State tracking for background workers.
*   **Columns:**
    *   `id` (UUIDv7, PK)
    *   `repository_id` (UUID, FK, NOT NULL)
    *   `pull_request_id` (VARCHAR 255, NOT NULL)
    *   `commit_hash` (VARCHAR 40, NOT NULL)
    *   `status` (ENUM: 'pending', 'processing', 'completed', 'failed')
    *   `started_at` (TIMESTAMPTZ, NULL)
    *   `completed_at` (TIMESTAMPTZ, NULL)

### 4.5 Findings
*   **Purpose:** Stores deterministic and AI-driven issues.
*   **Columns:**
    *   `id` (UUIDv7, PK)
    *   `analysis_job_id` (UUID, FK, NOT NULL)
    *   `type` (ENUM: 'bug', 'security', 'architecture', 'performance')
    *   `severity` (ENUM: 'critical', 'high', 'medium', 'low', 'info')
    *   `file_path` (TEXT, NOT NULL)
    *   `start_line` (INT, NOT NULL)
    *   `end_line` (INT, NOT NULL)
    *   `description` (TEXT, NOT NULL)
    *   `ai_explanation` (TEXT, NULL)
    *   `ai_confidence_score` (DECIMAL, NULL)
    *   `status` (ENUM: 'open', 'resolved', 'ignored')

---

## 5. Indexing Strategy
*   **Primary Indexes:** B-Tree indexes automatically created on all UUID PKs.
*   **Foreign Key Indexes:** Every FK column (e.g., `organization_id`, `repository_id`) receives a standard B-Tree index to prevent full-table scans during JOINs and cascading updates.
*   **Composite Indexes:** 
    *   `Findings (analysis_job_id, severity)` to quickly filter critical issues per job.
    *   `Analysis_Jobs (repository_id, status)` for fast dashboard lookups of active jobs.
*   **Vector Indexes:** For `pgvector` columns (repository context), we use HNSW (Hierarchical Navigable Small World) indexing for fast nearest-neighbor lookups during RAG chat queries.

---

## 6. Normalization Strategy
*   **Level:** The database is highly normalized to 3NF (Third Normal Form) to maintain strict data integrity.
*   **Intentional Denormalization:** `health_score` is pre-calculated and stored on the `Repositories` table rather than computed dynamically from millions of findings on every dashboard load. `metadata` JSONB columns are used in `Analysis_Jobs` to store highly variable, unstructured tooling outputs that don't fit strict schemas.

---

## 7. Data Integrity
*   **Cascading Rules:** Hard deletes are restricted. Soft deletes are enforced via application ORM global scopes.
*   **Validation:** Application layer validates all inputs; database enforces `NOT NULL`, `UNIQUE`, and `CHECK` constraints (e.g., `CHECK (health_score >= 0 AND health_score <= 100)`).

---

## 8. Security
*   **Row-Level Security (RLS):** Enabled on all tables. PostgreSQL policies ensure that `current_user` can only SELECT/UPDATE rows where `organization_id` matches their verified JWT claims.
*   **Encryption at Rest:** Managed by the cloud provider (AWS RDS / GCP Cloud SQL).
*   **Secret Storage:** Columns like `encrypted_github_token` are encrypted *before* reaching the database using a KMS master key. The DB only sees cipher-text.

---

## 9. AI Data Storage
*   **Vector Embeddings:** Stored in a `Repository_Chunks` table using `pgvector`. Columns include `repository_id`, `file_path`, `content_text`, and `embedding_vector` (1536 dims for OpenAI).
*   **Context Retention:** AI prompt history is stored in an `AI_Audit_Log` table for 30 days for explainability and debugging, then purged to minimize storage costs and privacy exposure.

---

## 10. Performance
*   **Partitioning:** The `Findings` and `Analysis_Jobs` tables are partitioned by `created_at` (monthly). This allows massive analytical queries over recent data while old partitions can be moved to cheaper storage or dropped.
*   **Pagination:** Keyset pagination (Cursor-based) is used for APIs returning findings, as OFFSET/LIMIT becomes exponentially slower on large datasets.

---

## 11. Backup & Recovery
*   **Strategy:** Automated daily snapshots retained for 30 days.
*   **Point-in-Time Recovery (PITR):** Write-Ahead Logging (WAL) archiving enabled, allowing restoration to any exact second within the last 7 days.
*   **Disaster Recovery:** Cross-region read replicas maintained for immediate failover in case of a primary region outage.

---

## 12. Migration Strategy
*   **Tooling:** Managed via schema migration files (e.g., Flyway, Prisma, or Alembic) stored in version control.
*   **Backward Compatibility:** All migrations must be non-breaking. Columns are added, never dropped or renamed in a single release. Dropping columns requires a 3-phase rollout (add new -> migrate data -> deprecate old -> drop old).

---

## 13. Data Lifecycle
*   **Creation:** Immediate upon user action or webhook receipt.
*   **Soft Deletion:** Setting `deleted_at`. Data is hidden from APIs but remains in the DB.
*   **Purging:** A nightly cron job permanently deletes data where `deleted_at` is older than 90 days (to comply with GDPR right-to-be-forgotten).

---

## 14. Future Expansion
*   **Multi-SCM:** The `github_repo_id` will be abstracted to `vcs_repo_id` and `vcs_provider` (enum) to easily support GitLab/Bitbucket.
*   **Plugins:** The JSONB `metadata` columns allow future internal or community plugins to store state without altering the core schema.
*   **Billing:** The Organization model is heavily tied to standard Stripe metadata formats to ensure easy integration with enterprise billing tiers.

---

## 15. Risks & Trade-offs
*   **Risk:** `pgvector` index size can grow rapidly and consume RAM.
    *   *Mitigation:* Keep chunks small, clean up embeddings when files are deleted, and dedicate separate read-replicas for AI querying if necessary.
*   **Risk:** JSONB overuse leading to opaque schemas.
    *   *Mitigation:* Strict code-review policies: JSONB is only permitted for truly unstructured external data; all domain logic must map to strict relational columns.
