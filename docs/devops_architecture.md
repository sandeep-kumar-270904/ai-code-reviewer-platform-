# DevOps & Infrastructure Architecture Document
**Project:** AI-Powered Code Review & Security Analysis Platform

---

## 1. Infrastructure Vision
### Philosophy
The platform embraces an **Immutable, Cloud-Native, Infrastructure-as-Code (IaC)** philosophy. Servers are cattle, not pets. Every piece of infrastructure, from VPC routing tables to Kubernetes namespaces, is defined declaratively (e.g., via Terraform or Pulumi) and peer-reviewed before application.
### Goals
*   **Reliability:** 99.99% (Four Nines) target availability.
*   **Scalability:** Horizontally scalable compute to handle sudden bursts of webhook traffic from enterprise mono-repos.
*   **Operational Excellence:** Zero-downtime deployments via Blue/Green or Canary release patterns. 

---

## 2. Environment Strategy
*   **Local Development:** Docker Compose environment replicating core services (API, DB, Redis, Worker) for local iteration.
*   **Preview (Sandbox):** Ephemeral environments spun up per Pull Request for end-to-end integration testing.
*   **Staging:** Exact replica of Production, scaled down. Used for load testing and final QA before release.
*   **Production:** Highly Available (Multi-AZ) environment containing live customer data. Strict RBAC; no direct human SSH access allowed.

---

## 3. Infrastructure Architecture
*   **Edge Layer:** Cloudflare (WAF, DDoS protection, CDN, DNS).
*   **Load Balancing:** AWS Application Load Balancer (ALB) routing traffic to Kubernetes ingress.
*   **Frontend Hosting:** Vercel or AWS Amplify (for edge-cached static assets and Server-Side Rendering).
*   **Compute:** Amazon Elastic Kubernetes Service (EKS).
    *   *API Services:* Stateless, auto-scaling Deployments.
    *   *Workers:* KEDA-driven auto-scaling based on queue depth (SQS or Redis).
*   **Data Tier:**
    *   *Primary DB:* Amazon Aurora PostgreSQL (Serverless v2) with `pgvector`.
    *   *Cache/Queues:* Amazon ElastiCache (Redis).
    *   *Blob Storage:* Amazon S3 (for raw analysis logs, ephemeral AST dumps).

---

## 4. CI/CD Pipeline
We utilize GitHub Actions as the primary CI/CD orchestrator.
1.  **Code Review:** PR opened -> Linters (ESLint/GolangCI) & Unit Tests run.
2.  **Security Scan:** SAST, Secret Scanning, and Dependency checks block the PR if failed.
3.  **Build:** Docker images built and tagged with the Git SHA.
4.  **Publish:** Images pushed to Amazon ECR (Elastic Container Registry).
5.  **Deploy (Staging):** CD pipeline updates ArgoCD manifest repo. ArgoCD synchronizes Staging EKS.
6.  **Validate:** Automated Smoke Tests and API Fuzzing run against Staging.
7.  **Deploy (Production):** Manual approval gate -> ArgoCD synchronizes Production via Canary rollout.

---

## 5. Container & Orchestration Strategy
*   **Containers:** Distroless base images (Google) to minimize the attack surface. Root user is explicitly disabled (`USER 1000:1000`).
*   **Orchestration (Kubernetes):**
    *   *Stateless API:* Managed via standard K8s Deployments.
    *   *Stateful Services:* Pushed to managed cloud services (Aurora, ElastiCache) rather than running in K8s (to reduce operational overhead).
    *   *Analysis Workers:* Run as Kubernetes Jobs for deterministic lifecycle management and perfect isolation per repository.

---

## 6. Observability
*   **Metrics:** Prometheus (scraping) + Grafana (dashboards) tracking CPU, memory, API latency, and queue depth.
*   **Logs:** Fluent Bit sidecars forward JSON logs to a centralized ELK stack or Datadog.
*   **Distributed Tracing:** OpenTelemetry (OTel) instruments all microservices, allowing SREs to trace a request from the API Gateway down to the exact Postgres query.
*   **Alerting:** PagerDuty integration triggered by Prometheus Alertmanager for critical SLA breaches (e.g., Error rate > 5%, API Latency > 1000ms).

---

## 7. Secrets & Configuration Management
*   **Storage:** HashiCorp Vault or AWS Secrets Manager.
*   **Injection:** External Secrets Operator (ESO) synchronizes secrets into Kubernetes `Secret` objects, which are mounted as volume files (not environment variables) to prevent accidental leakage in crash logs.

---

## 8. Infrastructure Security
*   **Network:** EKS Nodes reside in Private Subnets. Outbound internet access is routed through a NAT Gateway with strict Egress filtering.
*   **mTLS:** Service mesh (e.g., Istio or Linkerd) enforces mutual TLS for all internal microservice communication.
*   **Runtime Security:** Falco or Tetragon monitors container runtime behavior for anomalous activity (e.g., spawning unauthorized shells).

---

## 9. Scaling Strategy
*   **Web/API Traffic:** Kubernetes HPA (Horizontal Pod Autoscaler) scales pods based on CPU/Memory utilization (target 70%).
*   **Analysis Workers:** KEDA scales worker pods based on the exact number of messages pending in the analysis SQS queue.
*   **Database:** Aurora Serverless v2 scales Aurora Capacity Units (ACUs) instantly to handle database load spikes.

---

## 10. Backup & Disaster Recovery
*   **RPO (Recovery Point Objective):** 5 minutes (via Aurora Continuous Backups).
*   **RTO (Recovery Time Objective):** 4 hours for a full regional failover.
*   **Strategy:** Automated daily snapshots of databases and EBS volumes, replicated cross-region (e.g., `us-east-1` to `us-west-2`). Infrastructure can be entirely rebuilt in the secondary region via IaC pipelines.

---

## 11. Cost Optimization
*   **Compute:** Karpenter automatically provisions cost-effective EC2 Spot Instances for non-critical background analysis workers.
*   **Storage:** S3 Lifecycle policies transition old analysis logs to Glacier Deep Archive after 30 days.

---

## 12. Operational Runbooks
*   *Example: Database CPU at 99%.*
    1. Check Datadog for slow queries.
    2. Check connection pooler (PgBouncer) saturation.
    3. Trigger manual Aurora failover if node is degraded.
*   *Example: AI Provider Outage.*
    1. Toggle feature flag to route to fallback model provider (e.g., OpenAI -> Anthropic).

---

## 13. Future Evolution
*   **Multi-Region:** Deploying Active-Active clusters using global load balancing to reduce latency for EU/APAC customers and ensure data residency compliance.
*   **Self-Hosted Enterprise:** Packaging the entire stack via Helm and Replicated for deployment into customer-owned cloud environments (Air-gapped).

---

## 14. Architecture Diagrams

### Infrastructure Overview
```mermaid
graph TD
    User((Developer)) --> Cloudflare[Cloudflare WAF / Edge]
    GH[GitHub Webhooks] --> Cloudflare
    
    Cloudflare --> ALB[AWS Application Load Balancer]
    
    subgraph "VPC (AWS)"
        subgraph "Public Subnet"
            ALB
            NAT[NAT Gateway]
        end
        
        subgraph "Private Subnet (EKS Cluster)"
            Ingress[Nginx Ingress]
            API[API Services]
            Auth[Auth Service]
            Workers[Analysis Workers]
            
            ALB --> Ingress
            Ingress --> API
            Ingress --> Auth
        end
        
        subgraph "Data Subnet"
            DB[(Aurora PostgreSQL pgvector)]
            Redis[(ElastiCache)]
            S3[(S3 Object Storage)]
            
            API --> DB
            Auth --> DB
            API --> Redis
            Workers --> DB
            Workers --> S3
        end
    end
    
    Workers --> NAT
    NAT --> AI_API[OpenAI / Anthropic API]
```

### CI/CD Pipeline Flow
```mermaid
graph LR
    Code[Git Push] --> CI[GitHub Actions CI]
    CI --> Test[Unit/Integration Tests]
    CI --> Scan[Trivy Security Scan]
    
    Test --> Build[Docker Build]
    Scan --> Build
    
    Build --> ECR[Push to ECR]
    ECR --> GitOps[Update ArgoCD Manifests]
    
    GitOps --> Argo[ArgoCD]
    Argo --> EKS_Stage[Deploy to Staging EKS]
    
    EKS_Stage --> Smoke[Smoke Tests]
    Smoke --> Approval{Manual Approval}
    
    Approval -->|Approved| EKS_Prod[Deploy to Prod EKS Canary]
    Approval -->|Rejected| Halt[Stop Deployment]
```

### Worker Scaling Topology (KEDA)
```mermaid
graph TD
    Webhook[GitHub Push Event] --> API[API Gateway]
    API --> Queue[(AWS SQS / Redis Queue)]
    
    Queue -->|Queue Length Metric| KEDA[KEDA Scaler]
    KEDA -->|Scale Up| HPA[Kubernetes HPA]
    
    HPA --> Workers[Worker Pods]
    Workers -->|Poll| Queue
    Workers --> Analysis[Perform Analysis]
    
    Analysis --> DB[(Postgres)]
```
