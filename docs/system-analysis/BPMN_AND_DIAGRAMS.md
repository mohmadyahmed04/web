# SUB ZERO X OS — System Analysis Diagrams (Editable Mermaid Source)

## 1. DFD Level 0 — Context Diagram

```mermaid
flowchart LR
    CEO["CEO / Executive"] -->|"Approve Vision, Strategy, Decisions"| SYS["SUB ZERO X OS"]
    CMO["CMO / Growth"] -->|"Manage OKRs, Content, Experiments, Channels"| SYS
    SALES["Sales Team"] -->|"Log Leads, Follow-ups, Quotations"| SYS
    FIN["Finance"] -->|"Verify Costs, Budgets, Collections"| SYS
    EMP["Employees"] -->|"Execute Tasks, Log Time, Daily Reports"| SYS
    SRC["Source Documents (DOCX/XLSX)"] -->|"Import & Lineage"| SYS
    SYS -->|"Executive & CMO Dashboards, Frozen Reports"| CEO
    SYS -->|"Lead Scoring, Pipeline, Alerts"| SALES
    SYS -->|"Audit Logs & Data Quality Issues"| FIN
```

## 2. DFD Level 1 — Core Subsystems & Data Stores

```mermaid
flowchart TD
    U["Authenticated User"] -->|"Session Cookie + RBAC"| P1["1.0 Zero-Trust Auth & Membership Gate"]
    P1 -->|"Active Org Context"| P2["2.0 Strategy & OKR Engine"]
    P1 -->|"Scoped Access"| P3["3.0 Execution & Task Engine"]
    P1 -->|"Owner-Scoped"| P4["4.0 Sales CRM & Qualification Engine"]
    P1 -->|"Field-Redacted"| P5["5.0 Finance & Debt Isolation Engine"]
    P1 -->|"Central Formulas"| P6["6.0 KPI & Revenue Simulator Engine"]
    P2 --> D1[("DB: strategies, objectives, key_results")]
    P3 --> D2[("DB: projects, tasks, time_entries")]
    P4 --> D3[("DB: accounts, opportunities, invoices")]
    P5 --> D4[("DB: expenses, debt_records, product_cost_versions")]
    P6 --> D5[("DB: kpi_definitions, historical_metrics")]
    P1 --> D6[("DB: audit_logs (Immutable)")]
```

## 3. Sequence Diagram — Zero-Trust Authorization & Sensitive Field Protection

```mermaid
sequenceDiagram
    participant Client
    participant API as Next.js Route Handler
    participant Session as session.ts (Zero-Trust)
    participant DB as Relational DB + RLS
    participant Audit as audit_logs (Immutable)

    Client->>API: GET /api/finance (HttpOnly Cookie)
    API->>Session: requireAuth("finance.view")
    Session->>DB: Verify employee.is_active=1 AND organization_memberships.status='active'
    alt Suspended or Unauthenticated
        Session-->>API: 401 Unauthorized
        API-->>Client: 401 Unauthorized
    else Missing Permission
        Session->>Audit: INSERT AUTHZ_DENIED
        Session-->>API: 403 Forbidden
        API-->>Client: 403 Forbidden
    else Authorized (e.g. CMO without finance.view_debt)
        API->>DB: SELECT expenses WHERE classification <> 'personal_debt'
        Note over API,DB: debt_records table NOT queried for CMO
        DB-->>API: Marketing Expenses Only (8,269 EGP)
        API-->>Client: 200 OK (personalDebtTotal: null, debtRecords: undefined)
    end
```

## 4. State Machine Diagrams

### 4.1 Task Execution State Machine
```mermaid
stateDiagram-v2
    [*] --> backlog
    backlog --> todo
    backlog --> in_progress
    backlog --> cancelled
    todo --> in_progress
    todo --> blocked
    todo --> cancelled
    in_progress --> blocked
    in_progress --> in_review
    in_progress --> done: Completion evidence required
    blocked --> todo
    blocked --> in_progress
    in_review --> in_progress
    in_review --> done: Reviewer approved + evidence
    done --> in_review: Reopened for audit
```

### 4.2 Report Approval & Immutable Snapshot State Machine
```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> submitted: Author submits compiled metrics
    submitted --> reviewed: Manager reviews
    submitted --> approved: Approver freezes report_snapshots
    reviewed --> approved: Approver freezes report_snapshots
    approved --> [*]: Immutable historical snapshot
```

### 4.3 Strategy & Decision Governance State Machine
```mermaid
stateDiagram-v2
    [*] --> pending
    pending --> approved: Authorized approver (+ optional spawn task)
    pending --> rejected
    rejected --> pending: Revised with new evidence
    approved --> implemented: Execution tasks completed
    implemented --> reviewed: Actual outcome recorded
    reviewed --> [*]
```
