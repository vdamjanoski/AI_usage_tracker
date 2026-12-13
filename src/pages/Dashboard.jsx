import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import StatusBadge from '../components/StatusBadge'
import { CATEGORIES, STATUSES, formatHours } from '../constants'

export default function Dashboard() {
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('use_cases')
      .select('id, ai_tool, hours_saved_per_week, status, category, department:departments(name)')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }, [])

  const stats = useMemo(() => {
    const inUse = useCases.filter((uc) => uc.status === 'In use')
    const hours = (list) => list.reduce((sum, uc) => sum + Number(uc.hours_saved_per_week || 0), 0)

    const byStatus = STATUSES.map((status) => ({
      status,
      count: useCases.filter((uc) => uc.status === status).length,
    }))

    const byCategory = CATEGORIES.map((category) => ({
      category,
      count: useCases.filter((uc) => uc.category === category).length,
    }))
    const uncategorized = useCases.filter((uc) => !uc.category).length

    const deptMap = new Map()
    for (const uc of inUse) {
      const name = uc.department?.name ?? 'Unknown'
      const row = deptMap.get(name) ?? { name, hours: 0, count: 0 }
      row.hours += Number(uc.hours_saved_per_week || 0)
      row.count += 1
      deptMap.set(name, row)
    }
    const byDepartment = [...deptMap.values()].sort((a, b) => b.hours - a.hours)

    const toolMap = new Map()
    for (const uc of useCases) {
      const row = toolMap.get(uc.ai_tool) ?? { tool: uc.ai_tool, count: 0, hours: 0 }
      row.count += 1
      if (uc.status === 'In use') row.hours += Number(uc.hours_saved_per_week || 0)
      toolMap.set(uc.ai_tool, row)
    }
    const byTool = [...toolMap.values()].sort((a, b) => b.count - a.count || b.hours - a.hours)

    const averageHours = inUse.length > 0 ? hours(inUse) / inUse.length : null

    return {
      totalHours: hours(inUse),
      inUseCount: inUse.length,
      averageHours,
      total: useCases.length,
      byStatus,
      byCategory,
      uncategorized,
      byDepartment,
      byTool,
    }
  }, [useCases])

  if (loading) return <p className="muted">Loading…</p>
  if (error) return <p className="error">{error}</p>

  return (
    <section>
      <h1>Dashboard</h1>

      <div className="cards">
        <div className="card stat stat-main">
          <span className="stat-label">Hours saved per week</span>
          <span className="stat-value">{formatHours(stats.totalHours)}</span>
          <span className="hint">From {stats.inUseCount} use cases with status "In use"</span>
        </div>
        <div className="card stat">
          <span className="stat-label">Average hours per use case</span>
          <span className="stat-value">{stats.averageHours === null ? '-' : formatHours(stats.averageHours)}</span>
          <span className="hint">Per week, only use cases "In use"</span>
        </div>
        <div className="card stat">
          <span className="stat-label">Total use cases</span>
          <span className="stat-value">{stats.total}</span>
          <span className="hint">All statuses</span>
        </div>
        <div className="card stat">
          <span className="stat-label">Most used AI tool</span>
          <span className="stat-value">{stats.byTool[0]?.tool ?? '-'}</span>
          <span className="hint">{stats.byTool[0] ? `${stats.byTool[0].count} use cases` : 'No data yet'}</span>
        </div>
      </div>

      <h2>Use cases per status</h2>
      <div className="cards cards-4">
        {stats.byStatus.map(({ status, count }) => (
          <div className="card stat" key={status}>
            <StatusBadge status={status} />
            <span className="stat-value">{count}</span>
          </div>
        ))}
      </div>

      <h2>Use cases per category</h2>
      <div className="cards cards-4">
        {stats.byCategory.map(({ category, count }) => (
          <div className="card stat" key={category}>
            <span className="stat-label">{category}</span>
            <span className="stat-value">{count}</span>
          </div>
        ))}
      </div>
      <p className="hint">
        Set automatically by AI when a use case is created. All statuses.
        {stats.uncategorized > 0 && ` ${stats.uncategorized} not categorized yet.`}
      </p>

      <div className="grid-2">
        <div>
          <h2>Hours saved per week by department</h2>
          <div className="card table-wrap">
            <table className="table">
              <thead>
                <tr><th>Department</th><th className="num">Use cases in use</th><th className="num">Hours / week</th></tr>
              </thead>
              <tbody>
                {stats.byDepartment.length === 0 && (
                  <tr><td colSpan={3} className="muted">No use cases are "In use" yet.</td></tr>
                )}
                {stats.byDepartment.map((d) => (
                  <tr key={d.name}>
                    <td>{d.name}</td>
                    <td className="num">{d.count}</td>
                    <td className="num"><strong>{formatHours(d.hours)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">Counts only use cases with status "In use".</p>
        </div>

        <div>
          <h2>Most used AI tools</h2>
          <div className="card table-wrap">
            <table className="table">
              <thead>
                <tr><th>#</th><th>AI tool</th><th className="num">Use cases</th><th className="num">Hours / week (in use)</th></tr>
              </thead>
              <tbody>
                {stats.byTool.length === 0 && (
                  <tr><td colSpan={4} className="muted">No use cases yet.</td></tr>
                )}
                {stats.byTool.map((t, i) => (
                  <tr key={t.tool}>
                    <td>{i + 1}</td>
                    <td>{t.tool}</td>
                    <td className="num"><strong>{t.count}</strong></td>
                    <td className="num">{formatHours(t.hours)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="hint">Ranked by number of use cases (all statuses).</p>
        </div>
      </div>
    </section>
  )
}
