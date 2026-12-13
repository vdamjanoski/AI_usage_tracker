# AI Usage Tracker

Employees log how they use AI at work. A manager reviews each use case and sees how many hours per week AI saves the company, by tool and by department.

**Live app:** [aiusagetracker1.netlify.app](https://aiusagetracker1.netlify.app)  
**Test accounts:** see [`UsernameAndPassword.txt`](UsernameAndPassword.txt)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Netlify](https://img.shields.io/badge/Netlify-00C7B7?logo=netlify&logoColor=white)
![Built with Claude Code](https://img.shields.io/badge/Built_with-Claude_Code-D97757)

---

## Features

**Employee**
- Sign up, log in and log out (email and password)
- Create, edit and delete their **own** use cases: title, problem, AI tool, department, hours saved per week
- See the status and the manager's comment on each use case (read-only)

**Manager**
- Everything an employee can do
- **Review:** all use cases with the author's name, filtered by status and department; change the status and add a comment
- **Dashboard:**
  - hours saved per week (only use cases that are *In use*)
  - use cases per status and per category
  - hours saved by department
  - the most used AI tools

**Statuses:** `Idea` (default for new use cases), `Testing`, `In use`, `Rejected`. Only a manager can change them.

**Auto-categorization (stretch goal):** when a use case is created, a Supabase Edge Function asks Claude to label it as *Writing, Analysis, Customer support, Coding, Research, Automation* or *Other*.

## Roles and security

| Role | How it is assigned |
|------|--------------------|
| Employee | Every new sign-up |
| Manager  | Set by hand in the Supabase dashboard. It can never be chosen in the app. |

All rules are enforced **in the database** (Row Level Security and triggers in [`supabase/schema.sql`](supabase/schema.sql)), not only in the UI:
- employees can only read and change their own use cases;
- only managers can change a status or comment;
- nobody can change a role from the app;
- the Claude API key is stored as a Supabase secret and never reaches the browser or this repository.

## Tech stack

| | |
|---|---|
| Frontend | React + Vite, React Router, plain CSS (JavaScript) |
| Backend | Supabase: Postgres, Auth, Row Level Security, Edge Functions |
| AI | Claude API, called from the `categorize-use-case` Edge Function |
| Hosting | Netlify (deploys automatically from `main`) |

## Data model

| Table | Columns |
|-------|---------|
| `departments` | `id`, `name` |
| `profiles` | `id` (→ auth.users), `full_name`, `department_id`, `role`, `created_at` |
| `use_cases` | `id`, `user_id`, `title`, `problem`, `ai_tool`, `department_id`, `hours_saved_per_week`, `status`, `manager_comment`, `category`, `created_at`, `updated_at` |

All ids are `uuid`.

## Run it locally

```bash
npm install
cp .env.example .env    # add your Supabase URL and publishable (anon) key
npm run dev             # http://localhost:5173
```

**Database setup** (Supabase → SQL Editor):
1. Run [`supabase/schema.sql`](supabase/schema.sql) to create the tables, security rules and departments.
2. Sign up one or more accounts in the app, then run [`supabase/seed.sql`](supabase/seed.sql) for 12 sample use cases.
3. Make a manager: in the `profiles` table, set `role` to `manager` for one account.

**Auto-categorization** (optional):
```bash
npx supabase login
npx supabase secrets set ANTHROPIC_API_KEY=<your key> --project-ref <project-ref>
npx supabase functions deploy categorize-use-case --project-ref <project-ref> --no-verify-jwt
```

**Deploy:** connect the repository to Netlify and add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_GITHUB_URL` as environment variables. Build settings come from [`netlify.toml`](netlify.toml).

## Built with Claude Code

- [`CLAUDE.md`](CLAUDE.md): project rules and conventions for Claude Code
- Custom skills in [`.claude/skills/`](.claude/skills/):
  - `new-dashboard-card`: adds a number to the dashboard following the project's conventions
  - `release-check`: checks the required features and security rules before a pull request
- Every change was made on its own branch and merged through a pull request

## Project structure

```
├── CLAUDE.md
├── .claude/skills/          # new-dashboard-card, release-check
├── netlify.toml             # build settings and SPA redirect
├── supabase/
│   ├── schema.sql           # tables, triggers, RLS policies
│   ├── seed.sql             # sample data
│   └── functions/categorize-use-case/
└── src/
    ├── components/          # Layout, ProtectedRoute, StatusBadge
    └── pages/               # Login, Signup, MyUseCases, UseCaseForm, Review, Dashboard
```
