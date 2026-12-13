import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../AuthContext'
import StatusBadge from '../components/StatusBadge'
import { AI_TOOLS } from '../constants'

const EMPTY = { title: '', problem: '', ai_tool: AI_TOOLS[0], department_id: '', hours_saved_per_week: '' }

// Used for both "new" (/use-cases/new) and "edit" (/use-cases/:id/edit).
export default function UseCaseForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState(EMPTY)
  const [departments, setDepartments] = useState([])
  const [existing, setExisting] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [categorizing, setCategorizing] = useState(false)

  useEffect(() => {
    async function load() {
      const { data: deps, error: depError } = await supabase.from('departments').select('id, name').order('name')
      if (depError) {
        setError(depError.message)
        setLoading(false)
        return
      }
      setDepartments(deps)

      if (isEdit) {
        const { data, error } = await supabase
          .from('use_cases')
          .select('id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment')
          .eq('id', id)
          .maybeSingle()
        if (error) setError(error.message)
        else if (!data || data.user_id !== user.id) setError('You can only edit your own use cases.')
        else {
          setExisting(data)
          setForm({
            title: data.title,
            problem: data.problem,
            ai_tool: data.ai_tool,
            department_id: String(data.department_id),
            hours_saved_per_week: String(data.hours_saved_per_week),
          })
        }
      } else if (deps.length > 0) {
        // Start with the user's own department when they have one.
        const own = deps.find((d) => d.id === profile?.department_id)
        setForm((f) => ({ ...f, department_id: (own ?? deps[0]).id }))
      }
      setLoading(false)
    }
    load()
  }, [id, isEdit, user.id, profile?.department_id])

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
    setFieldErrors((e) => ({ ...e, [field]: undefined }))
  }

  function validate() {
    const errors = {}
    if (!form.title.trim()) errors.title = 'Title is required.'
    if (!form.problem.trim()) errors.problem = 'Describe the problem this solves.'
    if (!AI_TOOLS.includes(form.ai_tool)) errors.ai_tool = 'Pick an AI tool.'
    if (!form.department_id) errors.department_id = 'Pick a department.'
    const hours = Number(form.hours_saved_per_week)
    if (form.hours_saved_per_week === '' || Number.isNaN(hours)) errors.hours_saved_per_week = 'Enter a number.'
    else if (hours < 0) errors.hours_saved_per_week = 'Hours cannot be negative.'
    return errors
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    // Status and manager comment are never sent: the employee cannot change them.
    const payload = {
      title: form.title.trim(),
      problem: form.problem.trim(),
      ai_tool: form.ai_tool,
      department_id: form.department_id,
      hours_saved_per_week: Number(form.hours_saved_per_week),
    }

    setBusy(true)
    setError('')

    if (isEdit) {
      const { error } = await supabase.from('use_cases').update(payload).eq('id', id)
      setBusy(false)
      if (error) return setError(error.message)
      return navigate('/my-use-cases')
    }

    const { data: created, error } = await supabase.from('use_cases').insert(payload).select('id').single()
    if (error) {
      setBusy(false)
      return setError(error.message)
    }

    // Ask the Edge Function to pick a category and save it. The use case is
    // already saved, so a failure here only means it stays uncategorized.
    setCategorizing(true)
    const { error: fnError } = await supabase.functions.invoke('categorize-use-case', {
      body: { use_case_id: created.id, title: payload.title, problem: payload.problem },
    })
    if (fnError) console.warn('Categorization failed:', fnError.message)
    setBusy(false)
    setCategorizing(false)
    navigate('/my-use-cases')
  }

  if (loading) return <p className="muted">Loading…</p>

  if (isEdit && !existing) {
    return (
      <section>
        <p className="error">{error || 'Use case not found.'}</p>
        <Link to="/my-use-cases">Back to my use cases</Link>
      </section>
    )
  }

  return (
    <section className="narrow">
      <h1>{isEdit ? 'Edit use case' : 'New use case'}</h1>

      {isEdit && (
        <div className="card readonly">
          <div>
            <span className="label">Status</span> <StatusBadge status={existing.status} />
          </div>
          <div>
            <span className="label">Manager comment</span>{' '}
            {existing.manager_comment || <span className="muted">No comment yet</span>}
          </div>
          <p className="hint">Only a manager can change the status and comment.</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form card" noValidate>
        <label>
          Title *
          <input value={form.title} onChange={(e) => update('title', e.target.value)} maxLength={120} />
          {fieldErrors.title && <span className="error">{fieldErrors.title}</span>}
        </label>

        <label>
          Problem it solves *
          <textarea rows={5} value={form.problem} onChange={(e) => update('problem', e.target.value)} />
          {fieldErrors.problem && <span className="error">{fieldErrors.problem}</span>}
        </label>

        <div className="row">
          <label>
            AI tool used
            <select value={form.ai_tool} onChange={(e) => update('ai_tool', e.target.value)}>
              {AI_TOOLS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            {fieldErrors.ai_tool && <span className="error">{fieldErrors.ai_tool}</span>}
          </label>

          <label>
            Department
            <select value={form.department_id} onChange={(e) => update('department_id', e.target.value)}>
              {departments.length === 0 && <option value="">No departments found</option>}
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            {fieldErrors.department_id && <span className="error">{fieldErrors.department_id}</span>}
          </label>

          <label>
            Hours saved per week
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.hours_saved_per_week}
              onChange={(e) => update('hours_saved_per_week', e.target.value)}
            />
            {fieldErrors.hours_saved_per_week && <span className="error">{fieldErrors.hours_saved_per_week}</span>}
          </label>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="form-actions">
          <Link to="/my-use-cases" className="btn btn-ghost">Cancel</Link>
          <button className="btn btn-primary" disabled={busy}>
            {categorizing ? 'Categorizing…' : busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create use case'}
          </button>
        </div>
      </form>
    </section>
  )
}
