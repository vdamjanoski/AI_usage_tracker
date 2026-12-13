import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import StatusBadge from '../components/StatusBadge'
import { formatHours } from '../constants'

export default function MyUseCases() {
  const { user } = useAuth()
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('use_cases')
      .select('id, title, ai_tool, hours_saved_per_week, status, manager_comment, created_at, department:departments(name)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setUseCases(data)
        setLoading(false)
      })
  }, [user.id])

  async function handleDelete(useCase) {
    if (!window.confirm(`Delete "${useCase.title}"? This cannot be undone.`)) return
    const { error } = await supabase.from('use_cases').delete().eq('id', useCase.id)
    if (error) return setError(error.message)
    setUseCases((list) => list.filter((u) => u.id !== useCase.id))
  }

  return (
    <section>
      <div className="page-head">
        <h1>My use cases</h1>
        <Link to="/use-cases/new" className="btn btn-primary">+ New use case</Link>
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? (
        <p className="muted">Loading…</p>
      ) : useCases.length === 0 ? (
        <div className="card empty">
          <p>You have not logged any AI use cases yet.</p>
          <Link to="/use-cases/new" className="btn btn-primary">Log your first use case</Link>
        </div>
      ) : (
        <div className="table-wrap card">
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>AI tool</th>
                <th className="num">Hours saved / week</th>
                <th>Status</th>
                <th>Manager comment</th>
                <th aria-label="Actions"></th>
              </tr>
            </thead>
            <tbody>
              {useCases.map((uc) => (
                <tr key={uc.id}>
                  <td>
                    <strong>{uc.title}</strong>
                    <div className="hint">{uc.department?.name}</div>
                  </td>
                  <td>{uc.ai_tool}</td>
                  <td className="num">{formatHours(uc.hours_saved_per_week)}</td>
                  <td><StatusBadge status={uc.status} /></td>
                  <td className="comment">{uc.manager_comment || <span className="muted">-</span>}</td>
                  <td className="actions">
                    <Link to={`/use-cases/${uc.id}/edit`} className="btn btn-small">Edit</Link>
                    <button className="btn btn-small btn-danger" onClick={() => handleDelete(uc)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
