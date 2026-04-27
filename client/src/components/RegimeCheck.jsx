import { useState, useMemo } from 'react'

const QUESTIONS = [
  {
    id: 'spy_above_50',
    label: 'S&P 500 (SPY) is above its 50-day EMA',
    type: 'yesno',
    note: 'If No → market in uncertain territory, consider reducing size',
  },
  {
    id: 'spy_above_200',
    label: 'S&P 500 (SPY) is above its 200-day EMA',
    type: 'yesno',
    note: 'Hard filter — No means no long trades today',
  },
  {
    id: 'vix',
    label: 'VIX level',
    type: 'number',
    note: 'Below 25 = normal · 25–34 = caution · 35+ = blocked',
    placeholder: '18.5',
  },
  {
    id: 'no_major_event',
    label: 'No major economic release in the next 24 hours (FOMC, CPI, NFP…)',
    type: 'yesno',
    note: 'Hard filter — No means no new entries today',
  },
  {
    id: 'no_holiday',
    label: 'No major US holiday or half-day in the next 2 trading days',
    type: 'yesno',
    note: 'Warning only — thin volume expected',
  },
]

function computeRegimePreview(answers) {
  const { spy_above_50, spy_above_200, vix, no_major_event, no_holiday } = answers
  const vixNum = parseFloat(vix)

  if (!spy_above_200 || vixNum >= 35 || !no_major_event) return 'BLOCKED'
  if (!spy_above_50 || vixNum >= 25 || !no_holiday) return 'CAUTION'
  return 'NORMAL'
}

const REGIME_STYLE = {
  NORMAL: { bg: 'bg-green-900/40', border: 'border-green-700', text: 'text-green-300', label: '✓ NORMAL', sub: 'Market conditions are favourable. Trade at full position sizes.' },
  CAUTION: { bg: 'bg-yellow-900/40', border: 'border-yellow-700', text: 'text-yellow-300', label: '⚠ CAUTION', sub: 'Weak market or elevated VIX. Prefer smaller position size ($5k).' },
  BLOCKED: { bg: 'bg-red-900/40', border: 'border-red-800', text: 'text-red-300', label: '✗ BLOCKED', sub: 'Hard filter failed. No new long trades until regime improves.' },
}

function YesNo({ value, onChange }) {
  return (
    <div className="flex gap-2 mt-1.5">
      {['yes', 'no'].map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt === 'yes')}
          className={`px-4 py-1.5 rounded text-sm font-medium border transition-colors ${
            (opt === 'yes' && value === true) || (opt === 'no' && value === false)
              ? opt === 'yes'
                ? 'bg-green-700 border-green-600 text-white'
                : 'bg-red-800 border-red-700 text-white'
              : 'bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-400'
          }`}
        >
          {opt === 'yes' ? 'Yes' : 'No'}
        </button>
      ))}
    </div>
  )
}

export default function RegimeCheck({ onClose, onSaved }) {
  const [answers, setAnswers] = useState({
    spy_above_50: null,
    spy_above_200: null,
    vix: '',
    no_major_event: null,
    no_holiday: null,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const setA = (id, val) => setAnswers(a => ({ ...a, [id]: val }))

  const isComplete = useMemo(() => {
    return answers.spy_above_50 !== null &&
      answers.spy_above_200 !== null &&
      answers.vix !== '' && !isNaN(parseFloat(answers.vix)) &&
      answers.no_major_event !== null &&
      answers.no_holiday !== null
  }, [answers])

  const regimePreview = useMemo(() => {
    if (!isComplete) return null
    return computeRegimePreview(answers)
  }, [answers, isComplete])

  const rs = regimePreview ? REGIME_STYLE[regimePreview] : null

  const handleSave = async () => {
    if (!isComplete) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/regime', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          spy_above_50: answers.spy_above_50,
          spy_above_200: answers.spy_above_200,
          vix: parseFloat(answers.vix),
          no_major_event: answers.no_major_event,
          no_holiday: answers.no_holiday,
        }),
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || `Server error ${res.status}`)
      }
      onSaved()
    } catch (e) {
      setError(`Save failed: ${e.message}`)
    }
    setSaving(false)
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-40 p-4">
      <div className="bg-gray-950 border border-gray-700 rounded-xl w-full max-w-lg shadow-2xl">
        {/* Header */}
        <div className="border-b border-gray-700 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-gray-100">Confirm Market Regime</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-200 text-2xl leading-none w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Questions */}
        <div className="px-6 py-5 space-y-4">
          {QUESTIONS.map(q => (
            <div key={q.id} className="border border-gray-800 rounded-lg p-4 bg-gray-900">
              <p className="text-sm text-gray-200 mb-0.5">{q.label}</p>
              {q.note && <p className="text-xs text-gray-500 mb-2">{q.note}</p>}

              {q.type === 'yesno' && (
                <YesNo value={answers[q.id]} onChange={v => setA(q.id, v)} />
              )}

              {q.type === 'number' && (
                <input
                  type="number"
                  step="0.1"
                  placeholder={q.placeholder}
                  value={answers[q.id]}
                  onChange={e => setA(q.id, e.target.value)}
                  className="mt-1.5 w-32 bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                />
              )}
            </div>
          ))}

          {/* Live regime preview */}
          {rs && (
            <div className={`rounded-lg border px-4 py-3 ${rs.bg} ${rs.border}`}>
              <div className={`text-sm font-bold mb-0.5 ${rs.text}`}>{rs.label}</div>
              <div className={`text-xs ${rs.text} opacity-80`}>{rs.sub}</div>
            </div>
          )}

          {error && (
            <p className="text-xs text-red-400 bg-red-900/30 rounded px-3 py-2">{error}</p>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-700 px-6 py-4 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!isComplete || saving}
            className="px-6 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors"
          >
            {saving ? 'Saving…' : 'Confirm Regime'}
          </button>
        </div>
      </div>
    </div>
  )
}
