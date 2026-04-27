import { useState, useEffect, useCallback, useMemo } from 'react'
import StockAnalysisFlow from '../components/StockAnalysisFlow'

const GRADE_STYLE = {
  A: 'bg-green-900/40 text-green-400 border-green-800',
  B: 'bg-blue-900/40 text-blue-400 border-blue-800',
  C: 'bg-yellow-900/40 text-yellow-400 border-yellow-800',
  D: 'bg-red-900/40 text-red-400 border-red-800',
}

// ─── EPS colour helpers (mirrors StockAnalysisFlow chip logic) ────────────────

function calcGrowth(cur, prior) {
  if (cur === null || prior === null) return null
  if (prior === 0) return null
  if (prior < 0 && cur >= 0) return 'turnaround'
  if (prior < 0 && cur < 0) return 'both-negative'
  return (cur - prior) / prior * 100
}

function calcShrChange(cur, prior) {
  if (cur === null || prior === null || prior === 0) return null
  return (cur - prior) / prior * 100
}

function calcRCR(revG, epsG) {
  if (revG === null || revG === 'turnaround' || revG === 'both-negative' || typeof revG !== 'number') return null
  if (epsG === null || epsG === 'turnaround' || epsG === 'both-negative' || epsG <= 0) return null
  return revG / epsG
}

function chipColor(value, type) {
  if (value === 'turnaround' || value === 'both-negative') return 'yellow'
  if (typeof value !== 'number') return null
  if (type === 'rev')    return value >= 20 ? 'green' : value >= 5   ? 'yellow' : 'red'
  if (type === 'eps')    return value >= 25 ? 'green' : value >= 0   ? 'yellow' : 'red'
  if (type === 'shares') return value > -2  ? 'green' : value >= -5  ? 'yellow' : 'red'
  if (type === 'rcr')    return value >= 0.75 ? 'green' : value >= 0.25 ? 'yellow' : 'red'
  return null
}

function computeEpsIndicator(stock) {
  if (!stock.analysis_data) return null
  try {
    const data = JSON.parse(stock.analysis_data)
    const eps = data.epsData
    if (!eps) return null
    const pf = v => { const n = parseFloat(v); return isNaN(n) ? null : n }

    const fy2 = { rev: pf(eps.fy2?.rev), eps: pf(eps.fy2?.eps), shares: pf(eps.fy2?.shares) }
    const fy1 = { rev: pf(eps.fy1?.rev), eps: pf(eps.fy1?.eps), shares: pf(eps.fy1?.shares) }
    const ttm = { rev: pf(eps.ttm?.rev), eps: pf(eps.ttm?.eps), shares: pf(eps.ttm?.shares) }

    const chips = []
    const addPeriod = (cur, prior) => {
      const revG = calcGrowth(cur.rev, prior.rev)
      const epsG = calcGrowth(cur.eps, prior.eps)
      const sc   = calcShrChange(cur.shares, prior.shares)
      const rcr  = calcRCR(revG, epsG)
      if (revG !== null) chips.push({ value: revG, type: 'rev' })
      if (epsG !== null) chips.push({ value: epsG, type: 'eps' })
      if (sc   !== null) chips.push({ value: sc,   type: 'shares' })
      if (rcr  !== null) chips.push({ value: rcr,  type: 'rcr' })
    }

    addPeriod(fy1, fy2)
    if (ttm.rev !== null || ttm.eps !== null || ttm.shares !== null) addPeriod(ttm, fy1)

    const colors = chips.map(c => chipColor(c.value, c.type)).filter(Boolean)
    if (colors.length === 0) return null
    if (colors.includes('red'))    return 'red'
    if (colors.includes('yellow')) return 'yellow'
    return 'green'
  } catch {
    return null
  }
}

// Compute fiscal.ai passing/total from the stored analysis_data blob
function computeFiscalScore(stock) {
  if (!stock.analysis_data) return null
  try {
    const data = JSON.parse(stock.analysis_data)
    const fv = data.fiscalValues || {}
    const pf = v => { const n = parseFloat(v); return isNaN(n) ? null : n }
    let passing = 0, total = 0

    const check = (ready, passed) => { if (ready) { total++; if (passed) passing++ } }

    const roicC = pf(fv.roic_current), roicY = pf(fv.roic_2y)
    const fcf = pf(fv.fcf), ni = pf(fv.net_income)
    const de = pf(fv.debt_equity)

    check(roicC !== null, roicC > 15)
    check(roicC !== null && roicY !== null, roicC >= roicY)
    check(fcf !== null, fcf > 0)
    check(fcf !== null && ni !== null, ni > 0 && fcf > 0.8 * ni)
    check(de !== null, de < 1)

    return total > 0 ? { passing, total } : null
  } catch {
    return null
  }
}

function EpsIndicator({ color }) {
  if (!color) return <span className="text-terminal-muted">—</span>
  const cfg = {
    green:  { dot: 'bg-green-400',  text: 'text-green-400',  label: 'Strong' },
    yellow: { dot: 'bg-yellow-400', text: 'text-yellow-400', label: 'Mixed' },
    red:    { dot: 'bg-red-400',    text: 'text-red-400',    label: 'Weak' },
  }[color]
  return (
    <span className={`flex items-center gap-1.5 text-xs font-medium ${cfg.text}`}>
      <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  )
}

function ScoreCell({ passing, total, colorize = true }) {
  if (passing == null || total == null) return <span className="text-terminal-muted">—</span>
  const pct = passing / total
  const color = !colorize ? 'text-gray-300'
    : pct >= 0.8 ? 'text-green-400'
    : pct >= 0.5 ? 'text-yellow-400'
    : 'text-red-400'
  return (
    <span>
      <span className={`font-mono font-semibold ${color}`}>{passing}</span>
      <span className="text-terminal-muted text-xs"> / {total}</span>
    </span>
  )
}

const COLS = [
  { key: 'ticker',        label: 'Ticker' },
  { key: 'date_analyzed', label: 'Date' },
  { key: 'ibd_score',     label: 'IBD Score' },
  { key: 'fiscal_score',  label: 'Fiscal.ai Score' },
  { key: 'eps_rev',       label: 'EPS & Rev Growth' },
  { key: 'grade',         label: 'Grade' },
]

export default function StockAnalysis() {
  const [stocks, setStocks] = useState([])
  const [loading, setLoading] = useState(true)
  const [showFlow, setShowFlow] = useState(false)
  const [viewingStock, setViewingStock] = useState(null)
  const [pendingDeleteId, setPendingDeleteId] = useState(null)
  const [sortKey, setSortKey] = useState('date_analyzed')
  const [sortDir, setSortDir] = useState('desc')

  const fetchStocks = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/analyzed-stocks')
      const data = await res.json()
      setStocks(data)
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }, [])

  useEffect(() => { fetchStocks() }, [fetchStocks])

  const handleDelete = async (id) => {
    await fetch(`/api/analyzed-stocks/${id}`, { method: 'DELETE' })
    setPendingDeleteId(null)
    fetchStocks()
  }

  function handleSort(key) {
    if (COLS.find(c => c.key === key)?.sortable === false) return
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const sorted = useMemo(() => {
    return [...stocks].sort((a, b) => {
      let av, bv
      if (sortKey === 'ibd_score') {
        av = a.total_criteria > 0 ? a.score / a.total_criteria : 0
        bv = b.total_criteria > 0 ? b.score / b.total_criteria : 0
      } else if (sortKey === 'fiscal_score') {
        const fa = computeFiscalScore(a)
        const fb = computeFiscalScore(b)
        av = fa ? fa.passing / fa.total : -1
        bv = fb ? fb.passing / fb.total : -1
      } else if (sortKey === 'eps_rev') {
        const order = { green: 2, yellow: 1, red: 0, null: -1 }
        av = order[computeEpsIndicator(a)] ?? -1
        bv = order[computeEpsIndicator(b)] ?? -1
      } else {
        av = a[sortKey]
        bv = b[sortKey]
      }
      if (av == null) return 1
      if (bv == null) return -1
      if (typeof av === 'string') { av = av.toLowerCase(); bv = bv?.toLowerCase() }
      return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1)
    })
  }, [stocks, sortKey, sortDir])

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-base font-semibold text-white">Stock Analysis</h1>
          <p className="text-terminal-muted text-xs mt-0.5">
            {stocks.length} stock{stocks.length !== 1 ? 's' : ''} analyzed
          </p>
        </div>
        <button
          onClick={() => setShowFlow(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white text-xs rounded hover:bg-accent/80 transition-colors font-medium"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Analyze Stock
        </button>
      </div>

      <div className="bg-terminal-surface border border-terminal-border rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-terminal-muted text-sm">Loading…</div>
        ) : stocks.length === 0 ? (
          <div className="py-20 text-center">
            <p className="text-terminal-muted text-sm mb-1">No stocks analyzed yet</p>
            <p className="text-terminal-muted/60 text-xs">Click "Analyze Stock" to run an IBD-style analysis on a ticker.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-terminal-border">
                {COLS.map(col => {
                  const sortable = col.sortable !== false
                  const active = sortKey === col.key
                  return (
                    <th
                      key={col.key}
                      onClick={() => handleSort(col.key)}
                      className={`text-left px-4 py-2.5 text-xs font-medium text-terminal-muted uppercase tracking-wider select-none whitespace-nowrap
                        ${sortable ? 'cursor-pointer hover:text-white' : 'cursor-default'}`}
                    >
                      {col.label}
                      {sortable && active && (
                        <span className="ml-1 text-accent">{sortDir === 'asc' ? '▲' : '▼'}</span>
                      )}
                    </th>
                  )
                })}
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((s, i) => {
                const fiscal = computeFiscalScore(s)
                return (
                  <tr
                    key={s.id}
                    onClick={() => setViewingStock(s)}
                    className={`border-b border-terminal-border/50 hover:bg-white/[0.04] cursor-pointer transition-colors ${i % 2 === 0 ? '' : 'bg-white/[0.01]'}`}
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-white">{s.ticker}</td>
                    <td className="px-4 py-3 text-terminal-muted text-xs">{s.date_analyzed}</td>
                    <td className="px-4 py-3">
                      <ScoreCell passing={s.score} total={s.total_criteria} />
                    </td>
                    <td className="px-4 py-3">
                      <ScoreCell passing={fiscal?.passing} total={fiscal?.total} />
                    </td>
                    <td className="px-4 py-3"><EpsIndicator color={computeEpsIndicator(s)} /></td>
                    <td className="px-4 py-3">
                      {s.grade ? (
                        <span className={`inline-block px-2 py-0.5 rounded border text-xs font-bold ${GRADE_STYLE[s.grade] || 'bg-gray-700 text-gray-400 border-gray-600'}`}>
                          {s.grade}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                      {pendingDeleteId === s.id ? (
                        <div className="flex items-center gap-2 justify-end">
                          <span className="text-xs text-terminal-muted">Sure?</span>
                          <button
                            onClick={() => handleDelete(s.id)}
                            className="text-xs text-loss hover:text-white transition-colors font-medium"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setPendingDeleteId(null)}
                            className="text-xs text-terminal-muted hover:text-white transition-colors"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setPendingDeleteId(s.id)}
                          className="text-xs text-terminal-muted/50 hover:text-loss transition-colors"
                        >
                          ×
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      {showFlow && (
        <StockAnalysisFlow
          onClose={() => setShowFlow(false)}
          onSaved={() => { setShowFlow(false); fetchStocks() }}
        />
      )}

      {viewingStock && (
        <StockAnalysisFlow
          viewMode
          initialStock={viewingStock}
          onClose={() => setViewingStock(null)}
        />
      )}
    </div>
  )
}
