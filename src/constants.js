export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const GITHUB_URL =
  import.meta.env.VITE_GITHUB_URL || 'https://github.com/your-username/ai-usage-tracker'

export function formatHours(value) {
  const n = Number(value) || 0
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}
