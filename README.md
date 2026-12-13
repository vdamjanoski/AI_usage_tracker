# AI Usage Tracker

A web app where employees log the ways they use AI at work and a manager reviews those entries.
The app shows how many hours per week AI saves the company, broken down **by tool** and **by department**.

**Live app:** [aiusagetracker1.netlify.app](https://aiusagetracker1.netlify.app)

## Why this project exists

This is the module project. It practices what the module covered:

- Building an app with **Claude Code**
- Writing a **CLAUDE.md** and a **custom skill**
- Working with **Git branches and pull requests**
- Deploying a **Supabase**-backed app on **Netlify** for free

## Roles

The app has two roles.

| Role         | How it is assigned                                | What it can do |
|--------------|---------------------------------------------------|----------------|
| **Employee** | Automatic. Every new sign-up becomes an employee. | Sign up, log in, create use cases, and see, edit and delete **only their own** use cases. See the status and manager comment on their own use cases. |
| **Manager**  | Set by hand in the Supabase dashboard.            | Everything an employee can do, **plus** see all use cases, filter them, change their status, add a comment, and see the dashboard. |

> **Important:** The manager role can **never** be chosen by the user. It is not offered at sign-up and
> cannot be changed from the app. Only someone with access to the Supabase dashboard can grant it.

## Required features

These features make up the basic version. **All of them must work on the live link.**

### Authentication

- Sign up and log in with email and password (Supabase Auth). Log out.
- Pages behind login redirect to the login page when the user is not logged in.

### Employee: My use cases

- A list of the logged-in user's own use cases, **newest first**, showing title, AI tool, hours saved per week and status.
- A form to create a use case with these fields:

  | Field                 | Type                                                   | Rules            |
  |-----------------------|--------------------------------------------------------|------------------|
  | Title                 | Text                                                   | Required         |
  | Problem it solves     | Multi-line text                                        | Required         |
  | AI tool used          | Dropdown: ChatGPT, Claude, Copilot, Gemini, Other      |                  |
  | Department            | Dropdown, loaded from the database                     |                  |
  | Hours saved per week  | Number                                                 | 0 or more        |

- Edit and delete their own use cases.
- New use cases start with status **Idea**. The employee sees the status and the manager comment but **cannot change them**.

### Manager: Review

- A list of all use cases from all employees, with the author's name.
- Filters by status and by department.
- Change the status of a use case: **Idea**, **Testing**, **In use**, **Rejected**.
- Add or edit a short manager comment.

### Manager: Dashboard

- Total hours saved per week, counting **only** use cases with status **In use**.
- Number of use cases per status.
- Hours saved per week by department.
- The most used AI tools.
- Number of use cases per category *(stretch goal)*.
- Average hours saved per week per use case, counting only **In use** *(extra)*.

Charts are optional. Numbers in cards or a simple table are enough.

### Other

- At least **10 sample use cases** across at least **3 departments**, so the dashboard shows real numbers.
- A footer link to the project's GitHub repository.

### Use case statuses

| Status       | Meaning                                         |
|--------------|-------------------------------------------------|
| **Idea**     | Default for every new use case.                 |
| **Testing**  | Being tried out.                                |
| **In use**   | Adopted. Counts toward total hours saved.       |
| **Rejected** | Not adopted.                                    |

Only a manager can change a status.

## Stretch goal: automatic categories

When an employee creates a use case, the app calls the Supabase Edge Function
[`categorize-use-case`](supabase/functions/categorize-use-case/index.ts). It sends the title and
problem to Claude, gets back exactly one category (**Writing, Analysis, Customer support, Coding,
Research, Automation, Other**) and saves it in the `category` column. The dashboard shows the number
of use cases per category.

- The Claude API key is a **Supabase secret**. It is never in the frontend or the repository.
- Only the function can set a category: the database blocks users from changing it.
- If the function fails, the use case is still saved, just without a category.

### Set it up

1. Run [`supabase/schema.sql`](supabase/schema.sql) again in the SQL Editor (it is safe to re-run). It adds the `category` column.
2. Log in to the Supabase CLI (opens your browser):
   ```bash
   npx supabase login
   ```
3. Store your Claude API key as a secret (get one at [platform.claude.com](https://platform.claude.com)). Run this yourself, in your own terminal:
   ```bash
   npx supabase secrets set ANTHROPIC_API_KEY=your-key --project-ref your-project-ref
   ```
4. Deploy the function:
   ```bash
   npx supabase functions deploy categorize-use-case --project-ref your-project-ref --no-verify-jwt
   ```
   `--no-verify-jwt` is intended: the function checks the user's login itself.

## Tech stack

| Part            | Tool                                                        |
|-----------------|-------------------------------------------------------------|
| Language        | JavaScript (no TypeScript), Node.js + npm for tooling       |
| Frontend        | React + Vite, React Router                                  |
| Backend & auth  | [Supabase](https://supabase.com): Postgres, Auth, Row Level Security (free tier) |
| Hosting         | [Netlify](https://www.netlify.com) (free tier)              |
| Built with      | [Claude Code](https://claude.com/claude-code)               |
| Version control | Git, with feature branches and pull requests                |

There is no separate backend server. The browser talks to Supabase directly, and the
**database enforces the role rules** (Row Level Security and triggers in `supabase/schema.sql`).
Even if someone edits the frontend code, an employee cannot read other people's use cases,
change a status or make themselves a manager.

## Project structure

```
├── CLAUDE.md                     # Instructions for Claude Code
├── .claude/skills/
│   ├── new-dashboard-card/       # Custom skill: add a dashboard number the project way
│   └── release-check/            # Custom skill: checks features and security before a PR
├── netlify.toml                  # Netlify build settings and SPA redirect
├── .env.example                  # Environment variables template
├── supabase/
│   ├── schema.sql                # Tables, triggers, RLS policies, departments
│   ├── seed.sql                  # 12 sample use cases across 5 departments
│   ├── migrate-ids-to-uuid.sql   # One-time upgrade for databases made with the old bigint ids
│   └── functions/categorize-use-case/  # Edge Function: picks a category with Claude
└── src/
    ├── main.jsx, App.jsx         # Entry point and routes
    ├── AuthContext.jsx           # Logged-in user and their role
    ├── supabaseClient.js
    ├── constants.js              # AI tools, statuses, GitHub URL
    ├── index.css
    ├── components/               # Layout (header, footer), ProtectedRoute, StatusBadge
    └── pages/                    # Login, Signup, MyUseCases, UseCaseForm, Review, Dashboard
```

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org) 20 or newer
- A free Supabase account
- A free Netlify account and a GitHub account
- Git

### 1. Set up Supabase

1. Create a new project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Open **SQL Editor → New query**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   This creates the tables, security rules and departments.
   *(Database created before ids became uuids? Run [`supabase/migrate-ids-to-uuid.sql`](supabase/migrate-ids-to-uuid.sql) first, then `schema.sql`.)*
3. *(Optional, for quick local testing)* Under **Authentication → Sign In / Providers → Email**, turn off
   **Confirm email** so new accounts can log in right away.

### 2. Run the app locally

```bash
npm install
cp .env.example .env      # then fill in the values
npm run dev               # opens on http://localhost:5173
```

Fill in `.env` with values from **Supabase → Project Settings → API** (never commit this file):

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_GITHUB_URL=https://github.com/your-username/ai-usage-tracker
```

### 3. Add the sample data

1. Sign up in the app with two or three accounts. Every sign-up becomes an employee.
2. In Supabase **SQL Editor**, run [`supabase/seed.sql`](supabase/seed.sql).
   It adds 12 sample use cases across 5 departments and spreads them across the existing accounts.

### 4. Make someone a manager

The manager role is set by hand, either way:

- **Table Editor:** open the `profiles` table, find the user's row, change `role` from `employee` to `manager`, and save.
- **SQL Editor:**
  ```sql
  update public.profiles set role = 'manager'
  where id = (select id from auth.users where email = 'manager@example.com');
  ```

The user gets the **Review** and **Dashboard** pages after reloading the app.

## Deployment (Netlify)

1. Push the repository to GitHub.
2. In Netlify, choose **Add new project → Import an existing project** and pick the repository.
   The build settings come from `netlify.toml` (`npm run build`, publish `dist`).
3. Under **Site configuration → Environment variables**, add `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_ANON_KEY` and `VITE_GITHUB_URL`, then trigger a new deploy.
4. In Supabase, open **Authentication → URL Configuration** and set **Site URL** to your Netlify URL
   (for this project: `https://aiusagetracker1.netlify.app`) so confirmation emails link to the live app.

Netlify redeploys automatically whenever `main` changes.

## Development workflow

- Never commit directly to `main`.
- Create a branch for each feature or fix: `git checkout -b feature/short-description`.
- Run `npm run build` and ask Claude Code to run the **release-check** skill.
- Open a pull request, review it, then merge into `main`.
- Project rules for Claude Code live in [`CLAUDE.md`](CLAUDE.md).
