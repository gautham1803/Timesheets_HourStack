# Tymelytics — Database Schema Design

## Overview

The database consists of 4 tables: `users`, `projects`, `tasks`, and `time_entries`. All IDs are UUIDs to prevent enumeration attacks.

## Entity Relationship

```
users 1──* projects 1──* tasks 1──* time_entries
  │                                      │
  └──────────────────────────────────────┘
              (denormalized FK)
```

## Tables

### users
| Column       | Type         | Constraints              |
|-------------|-------------|---------------------------|
| id          | UUID        | PK                        |
| auth0_sub   | VARCHAR(255)| UNIQUE, NOT NULL, INDEXED |
| display_name| VARCHAR(255)| NULLABLE                  |
| timezone    | VARCHAR(50) | DEFAULT 'UTC'             |
| created_at  | TIMESTAMP   | DEFAULT now()             |

### projects
| Column      | Type         | Constraints              |
|------------|-------------|---------------------------|
| id         | UUID        | PK                        |
| user_id    | UUID        | FK → users.id, INDEXED    |
| name       | VARCHAR(255)| NOT NULL                  |
| description| TEXT        | NULLABLE                  |
| color      | VARCHAR(7)  | Hex code, e.g. #2563EB    |
| is_archived| BOOLEAN     | DEFAULT false             |
| created_at | TIMESTAMP   | DEFAULT now()             |

### tasks
| Column     | Type         | Constraints              |
|-----------|-------------|---------------------------|
| id        | UUID        | PK                        |
| project_id| UUID        | FK → projects.id, INDEXED |
| name      | VARCHAR(255)| NOT NULL                  |
| created_at| TIMESTAMP   | DEFAULT now()             |

### time_entries
| Column          | Type    | Constraints                     |
|----------------|---------|----------------------------------|
| id             | UUID    | PK                               |
| user_id        | UUID    | FK → users.id                    |
| task_id        | UUID    | FK → tasks.id                    |
| date           | DATE    | NOT NULL                         |
| start_time     | TIME    | NOT NULL                         |
| end_time       | TIME    | NOT NULL                         |
| duration_minutes| INT    | NOT NULL (computed on write)     |
| note           | TEXT    | NULLABLE                         |
| created_at     | TIMESTAMP| DEFAULT now()                   |

**Indexes:**
- `ix_time_entries_user_date` — Composite on (user_id, date) for fast weekly queries
- `ix_time_entries_task` — On task_id for join performance

## Design Decisions

### 1. UUIDs for All Primary Keys
Prevents sequential ID enumeration attacks. Ensures safe exposure in URLs and API responses without information leakage.

### 2. Denormalized `user_id` on `time_entries`
While `user_id` can be derived through `task → project → user`, denormalizing it onto `time_entries` enables fast per-user queries without joining through two intermediate tables. This is critical for the weekly view which queries by user + date range.

### 3. `duration_minutes` as Stored Computed Column
Rather than calculating duration on every read (which would require arithmetic in every query), we compute and store it on write. This makes aggregation queries (dashboard KPIs, project totals) simple `SUM()` operations.

### 4. Composite Index on (user_id, date)
The most common query pattern is "get all entries for user X in date range Y". This composite index covers both the weekly view and dashboard aggregations efficiently.

### 5. Soft Delete for Projects (is_archived)
Projects are archived rather than deleted to preserve time entry history. Archived projects are excluded from the entry form dropdown but remain visible in reports and the projects table.

### 6. Cascade Delete on Tasks
When a task is deleted, its time entries are cascade-deleted. This is acceptable because task deletion is an explicit destructive action, and orphaned time entries would be meaningless.

### 7. No Multi-Timezone Complexity
Time entries store `start_time` and `end_time` as plain TIME fields (no timezone). The user's timezone setting is used only for display purposes. This avoids the complexity of timezone-aware time arithmetic in the database.
