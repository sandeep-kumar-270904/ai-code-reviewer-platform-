# API Specification Document
**Project:** AI-Powered Code Review & Security Analysis Platform

---

## 1. API Overview
The platform exposes a modern, RESTful API designed to support the web dashboard, CLI tools, and external CI/CD integrations. It adheres to OpenAPI 3.1 standards, prioritizing predictability, security, and developer experience. 

---

## 2. Standards & Conventions

*   **Base URL:** `https://api.platform.com/v1`
*   **Data Format:** JSON (`application/json`) for all requests and responses.
*   **Naming Conventions:** 
    *   Endpoints are plural nouns (e.g., `/repositories`).
    *   Snake_case is used for query parameters and JSON body keys.
*   **Pagination:** Cursor-based pagination is enforced on list endpoints.
    *   Parameters: `?limit=50&after=<cursor>`
    *   Response: Includes a `meta.pagination` object with `next_cursor` and `has_more`.
*   **Filtering & Sorting:** 
    *   Filters: `?severity=critical,high&status=open`
    *   Sorting: `?sort=-created_at` (prefix `-` indicates descending).
*   **Idempotency:** All POST/PUT/PATCH requests affecting state support an `Idempotency-Key` header to safely retry requests without duplication.
*   **Rate Limiting:** 
    *   Standard endpoints: 1,000 req/min per tenant.
    *   AI Analysis triggers: 10 req/min per tenant.
    *   Headers returned: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.

---

## 3. Error Models

All API errors return a standard JSON structure with appropriate HTTP status codes (400, 401, 403, 404, 422, 429, 500).

```json
{
  "error": {
    "type": "validation_error",
    "message": "Invalid request parameters.",
    "code": "ERR_422_VALIDATION",
    "details": [
      {
        "field": "repository_id",
        "issue": "UUID format is invalid."
      }
    ],
    "request_id": "req_12345abcde"
  }
}
```

---

## 4. Security Schemes

*   **Web Dashboard (Internal):** Uses HTTP-only secure cookies containing JWTs.
*   **External API Clients:** Uses Personal Access Tokens (PATs) passed via the `Authorization: Bearer <token>` header.
*   **GitHub Webhooks:** Validated via the `X-Hub-Signature-256` header using the configured webhook secret.

---

## 5. Endpoint Specifications

*(Below is a representative subset of the extensive API surface)*

### 5.1 Authentication
*   **POST** `/auth/oauth/github`
    *   *Purpose:* Exchanges a GitHub OAuth code for a platform session.
*   **POST** `/auth/refresh`
    *   *Purpose:* Rotates short-lived JWTs.

### 5.2 Organizations
*   **GET** `/organizations`
*   **GET** `/organizations/{org_id}`
*   **GET** `/organizations/{org_id}/members`

### 5.3 Repositories
*   **GET** `/repositories`
*   **POST** `/repositories`
    *   *Body:* `{"github_repo_id": "123456", "organization_id": "uuid"}`
*   **GET** `/repositories/{repo_id}`
*   **GET** `/repositories/{repo_id}/pull-requests`

### 5.4 Analysis & Jobs
*   **POST** `/repositories/{repo_id}/analysis`
    *   *Purpose:* Manually triggers an analysis job (usually handled via webhook).
    *   *Body:* `{"commit_hash": "abc1234", "pull_request_number": 42}`
*   **GET** `/analysis-jobs/{job_id}`
    *   *Response:* Returns job status (`pending`, `processing`, `completed`, `failed`).

### 5.5 Findings
*   **GET** `/analysis-jobs/{job_id}/findings`
    *   *Query Params:* `?severity=critical&type=security`
    *   *Response:* Paginated list of findings (Bugs, Security, Architecture).
*   **PATCH** `/findings/{finding_id}`
    *   *Purpose:* Updates the status of a finding.
    *   *Body:* `{"status": "ignored", "ignore_reason": "acceptable_risk"}`

### 5.6 Repository Chat
*   **POST** `/repositories/{repo_id}/chat`
    *   *Body:* `{"query": "Where is the JWT generated?", "thread_id": "optional_uuid"}`
    *   *Response:* AI response string and an array of `citations` (files/lines).

---

## 6. Webhooks
The platform emits webhooks to notify external systems (e.g., Slack, CI/CD pipelines) of asynchronous events.

*   **Events:** `analysis.started`, `analysis.completed`, `analysis.failed`, `finding.critical_detected`.
*   **Payload Example:**
    ```json
    {
      "event_type": "analysis.completed",
      "data": {
        "job_id": "uuid",
        "repository_id": "uuid",
        "status": "completed",
        "findings_summary": { "critical": 1, "high": 0, "medium": 4 }
      }
    }
    ```
*   **Retry Policy:** Exponential backoff (up to 5 retries over 24 hours) if the receiving server returns a non-200 status code.

---

## 7. OpenAPI 3.1 Specification Snippet
*(The following is the core YAML definition defining shared models and the primary Analysis API).*

```yaml
openapi: 3.1.0
info:
  title: Platform API
  version: "1.0.0"
  description: AI-Powered Code Review & Security Analysis API
servers:
  - url: https://api.platform.com/v1
security:
  - BearerAuth: []

components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT

  schemas:
    Finding:
      type: object
      properties:
        id:
          type: string
          format: uuid
        type:
          type: string
          enum: [bug, security, architecture, performance, style]
        severity:
          type: string
          enum: [critical, high, medium, low, info]
        file_path:
          type: string
        line_number:
          type: integer
        description:
          type: string
        ai_suggestion:
          type: string
        status:
          type: string
          enum: [open, resolved, ignored]
      required:
        - id
        - type
        - severity
        - file_path
        - description
        - status

    ErrorResponse:
      type: object
      properties:
        error:
          type: object
          properties:
            type:
              type: string
            message:
              type: string
            code:
              type: string
            request_id:
              type: string

paths:
  /analysis-jobs/{job_id}/findings:
    get:
      summary: List findings for a specific analysis job
      tags:
        - Findings
      parameters:
        - name: job_id
          in: path
          required: true
          schema:
            type: string
            format: uuid
        - name: severity
          in: query
          schema:
            type: string
      responses:
        '200':
          description: A paginated list of findings
          content:
            application/json:
              schema:
                type: object
                properties:
                  data:
                    type: array
                    items:
                      $ref: '#/components/schemas/Finding'
                  meta:
                    type: object
                    properties:
                      next_cursor:
                        type: string
        '404':
          description: Analysis Job not found
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
```

---

## 8. Versioning Strategy & API Lifecycle
*   **Versioning:** Versioning is handled via the URL path (e.g., `/v1/`).
*   **Backward Compatibility:** We commit to non-breaking changes within major versions. Adding fields to responses is considered non-breaking. Changing data types or removing fields requires a new major version.
*   **Deprecation:** Endpoints marked for deprecation will return a `Deprecation: true` HTTP header for 6 months prior to removal, along with email notifications to organization admins.

---

## 9. Future Extension Strategy
*   **GraphQL Integration:** While the core is REST, read-heavy dashboards will eventually be supplemented with a GraphQL layer targeting the same underlying controllers.
*   **Third-Party Integrations:** The API is designed with OAuth2 Granular Scopes in mind, allowing third-party marketplace apps to request limited access (e.g., `findings:read`) on behalf of a user.
