import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../supabaseClient'
import StatusBadge from '../components/StatusBadge'
import { STATUSES, formatHours } from '../constants'

const SELECT =
  'id, title, problem, ai_tool, hours_saved_per_week, status, manager_comment, created_at, department_id, ' +
  'author:profiles(full_name), department:departments(name)'

export default function Review() {
  const [useCases, setUseCases] = useState([])
  const [departments, setDepartments] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      supabase.from('use_cases').select(SELECT).order('created_at', { ascending: false }),
      supabase.from('departments').select('id, name').order('name'),
    ]).then(([ucRes, depRes]) => {
      if (ucRes.error || depRes.error) setError((ucRes.error || depRes.error).message)
      else {
        setUseCases(ucRes.data)
        setDepartments(depRes.data)
      }
      setLoading(false)
    })
  }, [])

  const filtered = useMemo(
    () =>
      useCases.filter(
        (uc) =>
          (!statusFilter || uc.status === statusFilter) &&
          (!departmentFilter || String(uc.department_id) === departmentFilter),
      ),
    [useCases, statusFilter, departmentFilter],
  )

  function handleSaved(updated) {
    setUseCases((list) => list.map((uc) => (uc.id === updated.id ? updated : uc)))
  }

  return (
    <section>
      <div className="page-head">
        <h1>Review use cases</h1>
        <div className="filters">
          <label>
            Status
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Department
            <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}>
              <option value="">All departments</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? (
        <p className="muted">Loading…</p>
      ) : (
        <>
          <p className="muted">Showing {filtered.length} of {useCases.length} use cases</p>
          {filtered.length === 0 ? (
            <div className="card empty"><p>No use cases match these filters.</p></div>
          ) : (
            <div className="review-list">
              {filtered.map((uc) => <ReviewCard key={uc.id} useCase={uc} onSaved={handleSaved} />)}
            </div>
          )}
        </>
      )}
    </section>
  )
}

function ReviewCard({ useCase, onSaved }) {
  const [status, setStatus] = useState(useCase.status)
  const [comment, setComment] = useState(useCase.manager_comment ?? '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const dirty = status !== useCase.status || comment.trim() !== (useCase.manager_comment ?? '')

  async function handleSave() {
    setBusy(true)
    setError('')
    setMessage('')
    const { data, error } = await supabase
      .from('use_cases')
      .update({ status, manager_comment: comment.trim() || null })
      .eq('id', useCase.id)
      .select(SELECT)
      .single()
    setBusy(false)
    if (error) return setError(error.message)
    setComment(data.manager_comment ?? '')
    setMessage('Saved')
    onSaved(data)
  }

  return (
    <article className="card review-card">
      <header className="review-head">
        <div>
          <h2>{useCase.title}</h2>
          <p className="hint">
            {useCase.author?.full_name || 'Unknown'} · {useCase.department?.name} · {useCase.ai_tool} ·{' '}
            <strong>{formatHours(useCase.hours_saved_per_week)} h/week</strong> ·{' '}
            {new Date(useCase.created_at).toLocaleDateString()}
          </p>
        </div>
        <StatusBadge status={useCase.status} />
      </header>

      <p className="problem">{useCase.problem}</p>

      <div className="review-controls">
        <label>
          Status
          <select value={status} onChange={(e) => { setStatus(e.target.value); setMessage('') }}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="grow">
          Manager comment
          <input
            value={comment}
            maxLength={500}
            placeholder="Short comment for the employee"
            onChange={(e) => { setComment(e.target.value); setMessage('') }}
          />
        </label>
        <button className="btn btn-primary" onClick={handleSave} disabled={!dirty || busy}>
          {busy ? 'Saving…' : 'Save'}
        </button>
      </div>
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}
    </article>
  )
}
