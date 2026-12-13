---
name: release-check
description: Check the AI Usage Tracker against its required features and security rules before opening a pull request or deploying to Netlify. Use when the user asks to verify the project, check if it is ready, review before a PR, or "release check".
---

# Release check

Verify that the app still meets every required feature in `README.md` and the
rules in `CLAUDE.md`. Report results; do not change code unless the user asks.

## Steps

1. **Build.** Run `npm run build`. If it fails, stop and report the error.

2. **Secrets.** Confirm `.env` is listed in `.gitignore` and that no file under
   `src/` contains `service_role` or a hard-coded Supabase key or URL.

3. **Database rules** (read `supabase/schema.sql`):
   - `handle_new_user` inserts role `'employee'` as a literal, never from metadata
   - `profiles` has RLS enabled and no insert/update/delete policy
   - `use_cases` delete policy allows only `user_id = auth.uid()`
   - `guard_use_case` forces status `Idea` on insert and blocks non-managers
     from changing `status` and `manager_comment`
   - AI tool and status CHECK lists match `src/constants.js`

4. **Features.** Walk the "Required features" section of `README.md` and find the
   code that implements each item. Check in particular:
   - Protected routes in `src/App.jsx` use `ProtectedRoute` (manager pages use `managerOnly`)
   - My use cases is ordered by `created_at` descending and shows title, AI tool, hours, status
   - The form has all five fields with the required validation; departments come from the DB
   - Review shows author name, filters by status and department, edits status and comment
   - Dashboard counts only `In use` for hours, and shows counts per status, hours by department and top tools
   - The footer links to the GitHub repository (`VITE_GITHUB_URL`)
   - `supabase/seed.sql` has at least 10 use cases across at least 3 departments

5. **Report** as a checklist:

   ```
   Release check
   [x] Build passes
   [x] No secrets in source
   [ ] <item>: <what is missing and the file to fix>
   ...
   Ready for PR: yes / no
   ```

   Remind the user to test the live Netlify link with one employee and one
   manager account, because RLS can only be verified against the real database.
