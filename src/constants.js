export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

// Set by the categorize-use-case Edge Function. Keep in sync with
// supabase/functions/categorize-use-case/index.ts and supabase/schema.sql.
export const CATEGORIES = ['Writing', 'Analysis', 'Customer support', 'Coding', 'Research', 'Automation', 'Other']

export const GITHUB_URL =
  import.meta.env.VITE_GITHUB_URL || 'https://github.com/your-username/ai-usage-tracker'

export function formatHours(value) {
  const n = Number(value) || 0
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}
