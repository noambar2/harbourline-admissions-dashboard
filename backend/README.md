# Harbourline Admissions API — example backend (FastAPI)

A working example of the backend the dashboard expects. It implements **all 13 endpoints in [../API_CONTRACT.md](../API_CONTRACT.md)**, returns exactly the JSON the frontend reads (`src/api/types.ts`), and comes with an example database, so you can run the whole system end to end on day one. Then swap the example database for the real one.

- **Python 3.9+**
- FastAPI + SQLAlchemy 2. Works with SQLite (default), PostgreSQL, SQL Server or Oracle.
- Interactive API docs at **http://localhost:8000/docs** once it's running.
- **Real request/response examples** for every endpoint: [../API_EXAMPLES.md](../API_EXAMPLES.md). To regenerate them after changing the server, start it and run `python tools/make_examples.py`.

## Run it

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python seed.py                       # creates harbourline.db with example data
uvicorn app.main:app --reload --port 8000
```

Then point the dashboard at it. In the frontend's `.env`:

```ini
VITE_USE_MOCKS=false
VITE_API_BASE_URL=/api
VITE_API_PROXY_TARGET=http://localhost:8000
```

and run `npm run dev`. The dashboard now reads everything from this server.

## Where things are

```
backend/
  requirements.txt
  seed.py              ← creates the tables and fills them with example data
  app/
    main.py            ← the FastAPI app; every route is under /api
    config.py          ← settings from environment variables (database, NEAR_BREACH_DAYS, CORS…)
    db.py              ← database connection / session per request
    models.py          ← the tables (SQLAlchemy). Adapt these to your real database.
    schemas.py         ← the JSON shapes (Pydantic), matching src/api/types.ts, sent as camelCase
    services.py        ← shared logic: filters, task type, the "snapshot" of open tasks
    auth.py            ← who is calling + admin check (replace with real login)
    routers/
      dashboard.py     ← /filters/options, /dashboard/kpis, /frameworks, /history, /tasks, /indicators/{id}
      reports.py       ← /reports/tasks (Excel data), /reports/tasks/page (in-app report view)
      users.py         ← /me, /candidates/search, /announcements (GET/POST/PUT/DELETE)
```

## The example tables

| Table | What it holds |
| --- | --- |
| `frameworks` | The tree of units (any depth). The seed builds 8 faculties → 3 study levels → 6 task groups, plus a five-level Central office branch: Student Recruitment → section → office → team → KPI. The same tree feeds both the Faculties chart and the Tasks table. Lowest-level rows have an indicator, an SLA and tasks. `scope` is `faculties` (Faculties) or `central` (Central office). |
| `indicators` | KPI details for the ⓘ tooltip: what it measures, how to action it, KPI type (`processes`/`routine`), admissions area, penalty. |
| `framework_scores` | Score (and parent score) per unit per date, usually written by a nightly job. |
| `tasks` | One row per task: start / end date, SLA, hold end date + reason, `is_parent` (parent task). |
| `candidates` | The applicant behind each task: student ID, ID number, name, entry pathway, campus, course, intake, study dates. |
| `users` | Employee id + `is_admin`. **Admins are decided here, by employee id.** |
| `announcements` | Home-page announcements with an expiry time. |
| `professional_fields`, `application_channels` | Lookup lists for the filter menu. |

## How the numbers are calculated

- **Open tasks at a date:** `start_date ≤ date` and `end_date` is empty or after the date. For a month or year, the date is the end of that period (never in the future).
- **Task type**, from `days_to_breach = sla_days − days since start`:

  | Condition (checked in this order) | Task type |
  | --- | --- |
  | `pause_end_date ≥ date` | On hold |
  | `days_to_breach < 0` | Overdue |
  | `days_to_breach ≤ NEAR_BREACH_DAYS` (5) | Due soon |
  | otherwise | To action |

  **This must stay identical to `src/config.ts` in the frontend.** Change both together.
- **KPI rating** is based on each indicator's latest score: ≥ 90 high, ≥ 70 medium, otherwise low.
- **Change percentages (↑/↓)** compare with one period earlier: the previous day, about a month earlier, or the previous year.
- **A parent row's score** is its own score if it has one, otherwise the average of its children's.

`services.py` loads the open tasks for the filters and counts them in Python, which keeps the example easy to follow. For very large data, move the counting into SQL (`GROUP BY framework_id` plus the task type as a `CASE` expression). The endpoints stay the same.

## Connecting the real database

1. **Set `DATABASE_URL`**, for example:
   ```bash
   export DATABASE_URL="postgresql+psycopg://user:pass@host:5432/harbourline"      # pip install "psycopg[binary]"
   export DATABASE_URL="mssql+pyodbc://user:pass@host/harbourline?driver=ODBC+Driver+18+for+SQL+Server"  # pip install pyodbc
   export DATABASE_URL="oracle+oracledb://user:pass@host:1521/?service_name=HARBOURLINE"                 # pip install oracledb
   ```
2. **Map the models to the real tables.** In `models.py`, change `__tablename__` and the column names (`mapped_column("REAL_COLUMN_NAME", …)`) so they match the real tables. Nothing else needs to change. Don't run `seed.py` against a real database: it drops tables.
3. **Remove the auto-create** `Base.metadata.create_all(engine)` from `main.py` once the tables already exist.
4. **Use real login.** Replace `current_user` in `auth.py` with your real authentication (SSO, session cookie, token). Today it trusts an `X-Employee-Id` header, or falls back to `DEMO_EMPLOYEE_ID`, which is **for development only**.

## Settings (environment variables)

| Variable | Default | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./harbourline.db` | Any SQLAlchemy URL. |
| `NEAR_BREACH_DAYS` | `5` | The Due soon threshold. Keep it equal to the frontend's. |
| `DEMO_EMPLOYEE_ID` | `1111111` | Who you are when no login is wired in. `1111111` is an admin and `7654321` is a regular user in the example data. |
| `CORS_ORIGINS` | `http://localhost:5173` | Only needed when the browser calls the API directly, not through the Vite proxy. |
| `FRAMEWORKS_ROOT_NAME` | `Faculties` | Top breadcrumb in the Faculties chart. |

## Trying it as a regular user

```bash
curl -H "X-Employee-Id: 7654321" http://localhost:8000/api/me
curl -X DELETE -H "X-Employee-Id: 7654321" http://localhost:8000/api/announcements/welcome   # → 403
```

Or start the server with `DEMO_EMPLOYEE_ID=7654321`. The dashboard then hides the admin tools.
