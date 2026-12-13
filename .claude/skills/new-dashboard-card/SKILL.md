---
name: new-dashboard-card
description: Add a new number (stat card) to the manager Dashboard of the AI Usage Tracker, following the project's conventions. Use when the user asks to add a metric, KPI, number, stat or card to the dashboard, e.g. "show the average hours per use case" or "add a card for use cases this month".
---

# New dashboard card

Adds one stat card to `src/pages/Dashboard.jsx`. The card shows a label, one big
value and a short hint line, like the existing "Hours saved per week" card.

## Before you start

Ask the user (only if the request leaves it unclear):
- **What exactly is counted?** Which statuses are included? Hours saved must only
  ever count status `In use` (CLAUDE.md rule 5). Counts of use cases may use all statuses,
  but the hint must say which.
- **Which row?** The top row (`.cards`) is for company-wide totals. Per-status numbers
  belong in the "Use cases per status" row.

## Steps

1. **Check the data is already loaded.** The dashboard fetches one list:
   `use_cases` with `id, ai_tool, hours_saved_per_week, status, department:departments(name)`.
   - If the new number needs another column (e.g. `created_at`), add it to that
     `select(...)` string. Keep the column list explicit, never `select('*')`.
   - Do not add a second query for something you can compute from this list.
   - Do not add new tables, views or RPC functions for a card.

2. **Compute the value inside the existing `stats` `useMemo`.**
   - Reuse the `inUse` list for anything about hours.
   - Wrap hours in `Number(...)` because they come from a numeric column.
   - Guard against division by zero and empty lists. Return `null` when there
     is no data, not `NaN` or `Infinity`.
   - Add the value to the object the `useMemo` returns.

3. **Render the card** in the chosen `.cards` row using exactly this markup:

   ```jsx
   <div className="card stat">
     <span className="stat-label">Short label</span>
     <span className="stat-value">{value === null ? '-' : value}</span>
     <span className="hint">What is counted, e.g. Only use cases "In use"</span>
   </div>
   ```

   - Format hours with `formatHours()` from `src/constants.js`.
   - Use `stat-main` only for the single headline number (already taken).
   - No new CSS unless the existing classes really cannot do it; if needed, add it
     to the Dashboard section of `src/index.css`.
   - Plain, short UI text. No charts or chart libraries for a card.

4. **Keep the grid tidy.** The top row uses `repeat(auto-fit, minmax(220px, 1fr))`,
   so 3 or 4 cards fit on one desktop row. If there would be more than 4, ask the
   user which row it belongs in instead.

5. **Check it.**
   - Run `npm run build`. It must pass.
   - Work out the expected value by hand from `supabase/seed.sql` and tell the user
     what the card should show with only the sample data.
   - Remind the user to look at it while logged in as a manager.

6. **Document it.** Add one bullet to the "Manager: Dashboard" list in `README.md`,
   marked *(extra)* so it is clear it goes beyond the required features.

## Do not

- Count hours from statuses other than `In use`.
- Change what the existing cards or tables calculate.
- Show the dashboard or its numbers to employees. The route stays `managerOnly`.
