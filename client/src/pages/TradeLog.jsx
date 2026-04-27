import { useState, useEffect, useCallback } from 'react'
import TradeTable from '../components/TradeTable'
import TradeForm from '../components/TradeForm'
import PreTradeChecklist from '../components/PreTradeChecklist'
import RegimeCheck from '../components/RegimeCheck'
import { useRegime } from '../context/RegimeContext'

const STRATEGIES = ['EMA Pullback', 'Breakout', 'Gap Fill', 'VWAP Reclaim', 'Support Bounce', 'Custom']
const RESULTS = ['Win', 'Loss', 'Breakeven', 'Open']
const DIRECTIONS = ['Long', 'Short']

export default function TradeLog() {
  const { regime, isToday, refresh: refreshRegime } = useRegime()
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showChecklist, setShowChecklist] = useState(false)
  const [showRegimeCheck, setShowRegimeCheck] = useState(false)
  const [editingTrade, setEditingTrade] = useState(null)
  const [filters, setFilters] = useState({
    ticker: '', result: '', strategy: '', direction: '', from_date: '', to_date: '',
  })

  const fetchTrades = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
    const res = await fetch(`/api/trades?${params}`)
    const data = await res.json()
    setTrades(data)
    setLoading(false)
  }, [filters])

  useEffect(() => { fetchTrades() }, [fetchTrades])

  function handleEdit(trade) {
    setEditingTrade(trade)
    setShowForm(true)
  }

  function handleClose() {
    setShowForm(false)
    setEditingTrade(null)
  }

  function handleSave() {
    setShowForm(false)
    setEditingTrade(null)
    fetchTrades()
  }

  function handleChecklistSaved() {
    setShowChecklist(false)
    fetchTrades()
  }

  function handleRegimeSaved() {
    setShowRegimeCheck(false)
    refreshRegime()
  }

  async function handleDelete(trade) {
    await fetch(`/api/trades/${trade.id}`, { method: 'DELETE' })
    fetchTrades()
  }

  function setFilter(key, value) {
    setFilters(f => ({ ...f, [key]: value }))
  }

  function clearFilters() {
    setFilters({ ticker: '', result: '', strategy: '', direction: '', from_date: '', to_date: '' })
  }

  const hasFilters = Object.values(filters).some(v => v !== '')
  const openCount = trades.filter(t => t.result === 'Open').length
  const closedCount = trades.filter(t => t.result && t.result !== 'Open').length

  const inputCls = 'bg-terminal-bg border border-terminal-border rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-accent transition-colors'

  const regimeBtnCls = !isToday
    ? 'bg-orange-900/40 border-orange-700 text-orange-300 hover:bg-orange-900/60'
    : regime?.regime === 'BLOCKED'
    ? 'bg-red-900/40 border-red-700 text-red-300 hover:bg-red-900/60'
    : regime?.regime === 'CAUTION'
    ? 'bg-yellow-900/30 border-yellow-700 text-yellow-300 hover:bg-yellow-900/50'
    : 'bg-green-900/30 border-green-700 text-green-300 hover:bg-green-900/50'

  const regimeDotCls = !isToday ? 'bg-orange-400'
    : regime?.regime === 'BLOCKED' ? 'bg-red-400'
    : regime?.regime === 'CAUTION' ? 'bg-yellow-400'
    : 'bg-green-400'

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-base font-semibold text-white">Trade Log</h1>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-terminal-muted text-xs">{trades.length} total</span>
            {openCount > 0 && (
              <>
                <span className="text-terminal-muted/40 text-xs">·</span>
                <span className="text-accent text-xs font-medium">{openCount} open</span>
              </>
            )}
            {closedCount > 0 && (
              <>
                <span className="text-terminal-muted/40 text-xs">·</span>
                <span className="text-terminal-muted text-xs">{closedCount} closed</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowRegimeCheck(true)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs rounded border transition-colors font-medium ${regimeBtnCls}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${regimeDotCls}`} />
            Market Regime
          </button>
          <button
            onClick={() => setShowChecklist(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-white text-xs rounded hover:bg-accent/80 transition-colors font-medium"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            New Trade
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <input
          className={inputCls}
          placeholder="Search ticker…"
          value={filters.ticker}
          onChange={e => setFilter('ticker', e.target.value)}
          style={{ width: 130 }}
        />
        <select className={inputCls} value={filters.result} onChange={e => setFilter('result', e.target.value)}>
          <option value="">All results</option>
          {RESULTS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <select className={inputCls} value={filters.direction} onChange={e => setFilter('direction', e.target.value)}>
          <option value="">Long &amp; Short</option>
          {DIRECTIONS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className={inputCls} value={filters.strategy} onChange={e => setFilter('strategy', e.target.value)}>
          <option value="">All strategies</option>
          {STRATEGIES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-terminal-muted">From</span>
          <input type="date" className={inputCls} value={filters.from_date}
            onChange={e => setFilter('from_date', e.target.value)} />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-terminal-muted">To</span>
          <input type="date" className={inputCls} value={filters.to_date}
            onChange={e => setFilter('to_date', e.target.value)} />
        </div>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 px-2 py-1.5 text-xs text-terminal-muted hover:text-white border border-terminal-border/50 hover:border-terminal-border rounded transition-colors"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Clear filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-terminal-surface border border-terminal-border rounded-lg overflow-hidden">
        {loading ? (
          <div className="py-16 text-center text-terminal-muted text-sm">Loading…</div>
        ) : (
          <TradeTable trades={trades} onEdit={handleEdit} onDelete={handleDelete} />
        )}
      </div>

      {showRegimeCheck && (
        <RegimeCheck onClose={() => setShowRegimeCheck(false)} onSaved={handleRegimeSaved} />
      )}
      {showChecklist && (
        <PreTradeChecklist onClose={() => setShowChecklist(false)} onSaved={handleChecklistSaved} />
      )}
      {showForm && (
        <TradeForm trade={editingTrade} onClose={handleClose} onSave={handleSave} />
      )}
    </div>
  )
}
