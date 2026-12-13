# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

AI Usage Tracker: employees log how they use AI at work; a manager reviews the
entries and sees how many hours per week AI saves, by tool and by department.
The full feature list is in `README.md` under "Required features". Treat it as the spec.

## Stack

- JavaScript only (no TypeScript), React 19 + Vite, React Router
- Supabase (Postgres, Auth, Row Level Security) via `@supabase/supabase-js`
- Hosted on Netlify as a static single-page app (`netlify.toml`)
- No custom backend: all access rules live in the database

## Commands

- `npm install`: install dependencies
- `npm run dev`: start the dev server (http://localhost:5173)
- `npm run build`: production build into `dist/`; run it before every PR

## Layout

- `src/pages/`: one file per screen (Login, Signup, MyUseCases, UseCaseForm, Review, Dashboard)
- `src/components/`: Layout (header and footer), ProtectedRoute, StatusBadge
- `src/AuthContext.jsx`: session and profile (role) for the logged-in user
- `src/constants.js`: AI tools, statuses, GitHub URL
- `supabase/schema.sql`: tables, triggers and RLS policies (safe to re-run)
- `supabase/seed.sql`: 12 sample use cases
- `supabase/functions/categorize-use-case/`: Edge Function that sets a use case's category with Claude

## Rules that must never break

1. **The role can never be chosen by the user.** New sign-ups are always `employee`
   (trigger `handle_new_user`). There is no insert/update policy on `profiles`.
   Never add one, and never read a role from user metadata.
2. **Security is enforced in the database, not the UI.** Hiding a button is not
   protection. Any new permission rule goes into `supabase/schema.sql` as RLS
   or in the `guard_use_case` trigger.
3. Employees see, edit and delete only their own use cases, and cannot change
   `status` or `manager_comment`.
4. New use cases always start with status `Idea`.
5. Dashboard totals count only use cases with status `In use`.
6. The AI tool list (`ChatGPT, Claude, Copilot, Gemini, Other`) and the status list
   (`Idea, Testing, In use, Rejected`) exist in both `src/constants.js` and the
   CHECK constraints in `schema.sql`. Change both together. The category list
   (`Writing, Analysis, Customer support, Coding, Research, Automation, Other`) also
   lives in the Edge Function: change all three together.
7. Never commit `.env` or any Supabase service-role key. Only the anon key goes in the frontend.
8. The LLM API key (`ANTHROPIC_API_KEY`) lives only in Supabase secrets
   (`supabase secrets set`). Never put it in the frontend, `.env` files or the repository.
9. Only the Edge Function sets `category`; the `guard_use_case` trigger blocks logged-in users from changing it.

## Conventions

- Function components and hooks; plain CSS in `src/index.css` (no UI library)
- Query Supabase directly from pages; keep the select column lists explicit
- Show loading and error states on every page that fetches data
- Keep UI text short and plain

## Git workflow

- Never commit directly to `main`. One branch per feature: `feature/<short-name>`
  or `fix/<short-name>`.
- Run `npm run build` and the `release-check` skill before opening a pull request.
- To add a number to the manager dashboard, use the `new-dashboard-card` skill.
- Netlify deploys `main` automatically.
