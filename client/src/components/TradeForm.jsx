import { useState, useEffect } from 'react'

const STRATEGIES = ['EMA Pullback', 'Breakout', 'Gap Fill', 'VWAP Reclaim', 'Support Bounce', 'Custom']
const GRADES = ['A', 'B', 'C', 'D']

const EMPTY = {
  ticker: '', direction: 'Long', strategy: 'EMA Pullback',
  entry_date: '', exit_date: '', entry_price: '', exit_price: '',
  stop_loss: '', target_price: '', position_size: '',
  trade_grade: '', followed_plan: true, notes: '',
}

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-xs text-terminal-muted mb-1">
        {label}{required && <span className="text-loss ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

const inputCls = 'w-full bg-terminal-bg border border-terminal-border rounded px-2.5 py-1.5 text-sm text-white focus:outline-none focus:border-accent transition-colors'

export default function TradeForm({ trade, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showCloseModal, setShowCloseModal] = useState(false)
  const [closeFields, setCloseFields] = useState({
    exit_date: new Date().toISOString().split('T')[0],
    exit_price: '',
  })
  const [closeError, setCloseError] = useState('')
  const [closeSaving, setCloseSaving] = useState(false)

  useEffect(() => {
    if (trade) {
      setForm({
        ticker: trade.ticker || '',
        direction: trade.direction || 'Long',
        strategy: trade.strategy || 'EMA Pullback',
        entry_date: trade.entry_date || '',
        exit_date: trade.exit_date || '',
        entry_price: trade.entry_price ?? '',
        exit_price: trade.exit_price ?? '',
        stop_loss: trade.stop_loss ?? '',
        target_price: trade.target_price ?? '',
        position_size: trade.position_size ?? '',
        trade_grade: trade.trade_grade || '',
        followed_plan: trade.followed_plan === 0 ? false : true,
        notes: trade.notes || '',
      })
    }
  }, [trade])

  function set(key, value) {
    setForm(f => ({ ...f, [key]: value }))
  }

  const entry = parseFloat(form.entry_price)
  const stop = parseFloat(form.stop_loss)
  const target = parseFloat(form.target_price)
  const size = parseInt(form.position_size)

  const liveRisk = !isNaN(entry) && !isNaN(stop) && !isNaN(size)
    ? Math.abs(entry - stop) * size : null

  const liveRR = !isNaN(entry) && !isNaN(stop) && !isNaN(target) && entry !== stop
    ? Math.abs(target - entry) / Math.abs(entry - stop) : null

  const livePotential = !isNaN(entry) && !isNaN(target) && !isNaN(size)
    ? Math.abs(target - entry) * size : null

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      const body = {
        ...form,
        ticker: form.ticker.toUpperCase().trim(),
        entry_price: parseFloat(form.entry_price),
        stop_loss: parseFloat(form.stop_loss),
        position_size: parseInt(form.position_size),
        exit_price: form.exit_price !== '' ? parseFloat(form.exit_price) : null,
        target_price: form.target_price !== '' ? parseFloat(form.target_price) : null,
        exit_date: form.exit_date || null,
        trade_grade: form.trade_grade || null,
        followed_plan: form.followed_plan,
      }

      const url = trade ? `/api/trades/${trade.id}` : '/api/trades'
      const method = trade ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) throw new Error('Failed to save trade')
      const saved = await res.json()
      onSave(saved)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleCloseTrade() {
    setCloseError('')
    if (!closeFields.exit_price || isNaN(parseFloat(closeFields.exit_price))) {
      setCloseError('Exit price is required.')
      return
    }
    if (!closeFields.exit_date) {
      setCloseError('Exit date is required.')
      return
    }
    setCloseSaving(true)
    try {
      const body = {
        ...form,
        ticker: form.ticker.toUpperCase().trim(),
        entry_price: parseFloat(form.entry_price),
        stop_loss: parseFloat(form.stop_loss),
        position_size: parseInt(form.position_size),
        target_price: form.target_price !== '' ? parseFloat(form.target_price) : null,
        trade_grade: form.trade_grade || null,
        followed_plan: form.followed_plan,
        exit_date: closeFields.exit_date,
        exit_price: parseFloat(closeFields.exit_price),
      }
      const res = await fetch(`/api/trades/${trade.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) throw new Error('Failed to close trade')
      const saved = await res.json()
      onSave(saved)
    } catch (err) {
      setCloseError(err.message)
    } finally {
      setCloseSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="relative bg-terminal-surface border border-terminal-border rounded-lg w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-terminal-border">
          <div className="flex items-center gap-2.5">
            <h2 className="text-sm font-semibold text-white">
              {trade ? `Edit Trade — ${trade.ticker}` : 'New Trade'}
            </h2>
            {trade && (
              <span className={`px-1.5 py-0.5 rounded border text-xs font-medium ${
                trade.direction === 'Long'
                  ? 'bg-profit/10 text-profit border-profit/20'
                  : 'bg-loss/10 text-loss border-loss/20'
              }`}>{trade.direction}</span>
            )}
            {trade?.result && (
              <span className={`px-1.5 py-0.5 rounded border text-xs font-medium ${
                trade.result === 'Win' ? 'bg-profit/15 text-profit border-profit/30' :
                trade.result === 'Loss' ? 'bg-loss/15 text-loss border-loss/30' :
                trade.result === 'Open' ? 'bg-accent/15 text-accent border-accent/30' :
                'bg-breakeven/15 text-breakeven border-breakeven/30'
              }`}>{trade.result === 'Breakeven' ? 'BE' : trade.result}</span>
            )}
          </div>
          <button onClick={onClose} className="text-terminal-muted hover:text-white transition-colors">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Row 1 */}
          <div className="grid grid-cols-3 gap-3">
            <Field label="Ticker" required>
              <input
                className={inputCls}
                value={form.ticker}
                onChange={e => set('ticker', e.target.value.toUpperCase())}
                placeholder="AAPL"
                required
              />
            </Field>
            <Field label="Direction" required>
              <div className="flex rounded overflow-hidden border border-terminal-border">
                {['Long', 'Short'].map(d => (
                  <button
                    key={d} type="button"
                    onClick={() => set('direction', d)}
                    className={`flex-1 py-1.5 text-sm font-medium transition-colors ${
                      form.direction === d
                        ? d === 'Long' ? 'bg-profit text-white' : 'bg-loss text-white'
                        : 'bg-terminal-bg text-terminal-muted hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Strategy" required>
              <select
                className={inputCls}
                value={form.strategy}
                onChange={e => set('strategy', e.target.value)}
              >
                {STRATEGIES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
          </div>

          {/* Row 2 */}
          <div className="grid grid-cols-3 gap-3">
            <Field label="Entry Date" required>
              <input type="date" className={inputCls} value={form.entry_date}
                onChange={e => set('entry_date', e.target.value)} required />
            </Field>
            <Field label="Exit Date">
              <input type="date" className={inputCls} value={form.exit_date}
                onChange={e => set('exit_date', e.target.value)} />
            </Field>
            <Field label="Shares" required>
              <input type="number" className={inputCls} value={form.position_size}
                onChange={e => set('position_size', e.target.value)}
                placeholder="100" min="1" required />
            </Field>
          </div>

          {/* Row 3 */}
          <div className="grid grid-cols-4 gap-3">
            <Field label="Entry Price" required>
              <input type="number" step="0.01" className={inputCls} value={form.entry_price}
                onChange={e => set('entry_price', e.target.value)} placeholder="0.00" required />
            </Field>
            <Field label="Stop Loss" required>
              <input type="number" step="0.01" className={inputCls} value={form.stop_loss}
                onChange={e => set('stop_loss', e.target.value)} placeholder="0.00" required />
            </Field>
            <Field label="Target Price">
              <input type="number" step="0.01" className={inputCls} value={form.target_price}
                onChange={e => set('target_price', e.target.value)} placeholder="0.00" />
            </Field>
            <Field label="Exit Price">
              <input type="number" step="0.01" className={inputCls} value={form.exit_price}
                onChange={e => set('exit_price', e.target.value)} placeholder="0.00" />
            </Field>
          </div>

          {/* Live calculations */}
          <div className="grid grid-cols-3 gap-3 p-3 bg-terminal-bg rounded border border-terminal-border/50">
            <div>
              <div className="text-xs text-terminal-muted mb-0.5">Dollar Risk</div>
              <div className={`text-sm font-medium ${liveRisk != null ? 'text-loss' : 'text-terminal-muted'}`}>
                {liveRisk != null ? `$${liveRisk.toFixed(2)}` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-terminal-muted mb-0.5">Risk / Reward</div>
              <div className={`text-sm font-medium ${liveRR != null ? (liveRR >= 2 ? 'text-profit' : liveRR >= 1.5 ? 'text-breakeven' : 'text-loss') : 'text-terminal-muted'}`}>
                {liveRR != null ? `1 : ${liveRR.toFixed(2)}` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-terminal-muted mb-0.5">Potential P&L</div>
              <div className={`text-sm font-medium ${livePotential != null ? 'text-profit' : 'text-terminal-muted'}`}>
                {livePotential != null ? `$${livePotential.toFixed(2)}` : '—'}
              </div>
            </div>
          </div>

          {/* Row 4 */}
          <div className="grid grid-cols-2 gap-3">
            <Field label="Trade Grade">
              <select className={inputCls} value={form.trade_grade} onChange={e => set('trade_grade', e.target.value)}>
                <option value="">— No grade —</option>
                {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
            <Field label="Followed Plan?">
              <div className="flex rounded overflow-hidden border border-terminal-border">
                {[true, false].map(v => (
                  <button
                    key={String(v)} type="button"
                    onClick={() => set('followed_plan', v)}
                    className={`flex-1 py-1.5 text-sm font-medium transition-colors ${
                      form.followed_plan === v
                        ? v ? 'bg-profit text-white' : 'bg-loss text-white'
                        : 'bg-terminal-bg text-terminal-muted hover:text-white'
                    }`}
                  >
                    {v ? 'Yes' : 'No'}
                  </button>
                ))}
              </div>
            </Field>
          </div>

          <Field label="Notes">
            <textarea
              className={`${inputCls} resize-none`}
              rows={3}
              value={form.notes}
              onChange={e => set('notes', e.target.value)}
              placeholder="Setup rationale, emotions, lessons..."
            />
          </Field>

          {error && <div className="text-loss text-xs">{error}</div>}
        </form>

        <div className="flex items-center justify-between px-5 py-4 border-t border-terminal-border">
          <div>
            {trade && trade.result === 'Open' && (
              <button
                type="button"
                onClick={() => setShowCloseModal(true)}
                className="px-4 py-1.5 text-sm bg-profit/20 text-profit border border-profit/30 rounded hover:bg-profit/30 transition-colors font-medium"
              >
                Close Trade
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button" onClick={onClose}
              className="px-4 py-1.5 text-sm text-terminal-muted hover:text-white border border-terminal-border rounded transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="px-4 py-1.5 text-sm bg-accent text-white rounded hover:bg-accent/80 transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving…' : trade ? 'Update Trade' : 'Add Trade'}
            </button>
          </div>
        </div>

        {/* Close Trade popup */}
        {showCloseModal && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-black/60 rounded-lg">
            <div className="bg-terminal-surface border border-terminal-border rounded-lg w-80 shadow-2xl">
              <div className="flex items-center justify-between px-4 py-3 border-b border-terminal-border">
                <h3 className="text-sm font-semibold text-white">Close Trade — {trade.ticker}</h3>
                <button
                  type="button"
                  onClick={() => { setShowCloseModal(false); setCloseError('') }}
                  className="text-terminal-muted hover:text-white transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="px-4 py-4 space-y-3">
                <div>
                  <label className="block text-xs text-terminal-muted mb-1">Exit Date<span className="text-loss ml-0.5">*</span></label>
                  <input
                    type="date"
                    className={inputCls}
                    value={closeFields.exit_date}
                    onChange={e => setCloseFields(f => ({ ...f, exit_date: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="block text-xs text-terminal-muted mb-1">Exit Price<span className="text-loss ml-0.5">*</span></label>
                  <input
                    type="number"
                    step="0.01"
                    className={inputCls}
                    placeholder="0.00"
                    value={closeFields.exit_price}
                    onChange={e => setCloseFields(f => ({ ...f, exit_price: e.target.value }))}
                  />
                </div>
                {closeError && <p className="text-loss text-xs">{closeError}</p>}
              </div>
              <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-terminal-border">
                <button
                  type="button"
                  onClick={() => { setShowCloseModal(false); setCloseError('') }}
                  className="px-3 py-1.5 text-sm text-terminal-muted hover:text-white border border-terminal-border rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCloseTrade}
                  disabled={closeSaving}
                  className="px-3 py-1.5 text-sm bg-profit text-white rounded hover:bg-profit/80 transition-colors disabled:opacity-50 font-medium"
                >
                  {closeSaving ? 'Saving…' : 'Confirm Close'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
