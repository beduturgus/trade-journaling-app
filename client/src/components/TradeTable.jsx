import { useState } from 'react'

const fmt = (n, digits = 2) =>
  n == null ? '—' : Number(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })

const fmtMoney = (n) => {
  if (n == null) return '—'
  const abs = Math.abs(n)
  const formatted = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return n < 0 ? `-$${formatted}` : `$${formatted}`
}

function PnlCell({ value }) {
  if (value == null) return <span className="text-terminal-muted">—</span>
  const color = value > 0 ? 'text-profit' : value < 0 ? 'text-loss' : 'text-breakeven'
  return <span className={color}>{fmtMoney(value)}</span>
}

function PnlPctCell({ value }) {
  if (value == null) return <span className="text-terminal-muted">—</span>
  const color = value > 0 ? 'text-profit' : value < 0 ? 'text-loss' : 'text-breakeven'
  return <span className={color}>{value > 0 ? '+' : ''}{fmt(value)}%</span>
}

function RiskMultipleCell({ value }) {
  if (value == null) return <span className="text-terminal-muted">—</span>
  const color = value > 0 ? 'text-profit' : value < 0 ? 'text-loss' : 'text-breakeven'
  return <span className={color}>{value > 0 ? '+' : ''}{fmt(value)}×</span>
}

function ResultBadge({ result, goNoGo }) {
  if (goNoGo === 'SKIPPED') {
    return (
      <span className="px-1.5 py-0.5 rounded border text-xs font-medium bg-gray-500/15 text-gray-400 border-gray-500/30">
        Skipped
      </span>
    )
  }
  if (goNoGo === 'OVERRIDDEN') {
    return (
      <span className="px-1.5 py-0.5 rounded border text-xs font-medium bg-yellow-500/15 text-yellow-400 border-yellow-500/30">
        Override
      </span>
    )
  }
  const map = {
    Win: 'bg-profit/15 text-profit border-profit/30',
    Loss: 'bg-loss/15 text-loss border-loss/30',
    Breakeven: 'bg-breakeven/15 text-breakeven border-breakeven/30',
    Open: 'bg-accent/15 text-accent border-accent/30',
  }
  return (
    <span className={`px-1.5 py-0.5 rounded border text-xs font-medium ${map[result] || ''}`}>
      {result === 'Breakeven' ? 'BE' : result}
    </span>
  )
}

const COLS = [
  { key: 'entry_date', label: 'Entry Date' },
  { key: 'ticker', label: 'Ticker' },
  { key: 'strategy', label: 'Strategy' },
  { key: 'entry_price', label: 'Entry Price' },
  { key: 'stop_loss', label: 'Stop' },
  { key: 'position_size', label: 'Shares' },
  { key: 'position_value', label: 'Position $' },
  { key: 'risk_per_trade', label: 'Risk $' },
  { key: 'pnl_dollars', label: 'P&L $' },
  { key: 'pnl_percent', label: 'P&L %' },
  { key: 'r_multiple', label: 'Risk Multiple' },
  { key: 'result', label: 'Result' },
  { key: 'trade_grade', label: 'Grade' },
]

export default function TradeTable({ trades, onEdit, onDelete }) {
  const [sortKey, setSortKey] = useState('entry_date')
  const [sortDir, setSortDir] = useState('desc')
  const [pendingDeleteId, setPendingDeleteId] = useState(null)

  function handleSort(key) {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('desc') }
  }

  const posVal = t => (t.entry_price != null && t.position_size != null) ? t.entry_price * t.position_size : null

  const sorted = [...trades].sort((a, b) => {
    let av = sortKey === 'position_value' ? posVal(a) : a[sortKey]
    let bv = sortKey === 'position_value' ? posVal(b) : b[sortKey]
    if (av == null) return 1
    if (bv == null) return -1
    if (typeof av === 'string') av = av.toLowerCase(), bv = bv.toLowerCase()
    return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1)
  })

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-terminal-border">
            {COLS.map(col => (
              <th
                key={col.key}
                onClick={() => handleSort(col.key)}
                className="px-2 py-2 text-left text-terminal-muted font-medium cursor-pointer hover:text-white select-none whitespace-nowrap"
              >
                {col.label}
                {sortKey === col.key && (
                  <span className="ml-1 text-accent">{sortDir === 'asc' ? '▲' : '▼'}</span>
                )}
              </th>
            ))}
            <th className="px-2 py-2" />
          </tr>
        </thead>
        <tbody>
          {sorted.map(trade => (
            <tr
              key={trade.id}
              onClick={() => onEdit(trade)}
              className="border-b border-terminal-border/50 hover:bg-white/[0.04] cursor-pointer transition-colors"
            >
              <td className="px-2 py-1.5 text-terminal-muted whitespace-nowrap">{trade.entry_date}</td>
              <td className="px-2 py-1.5 font-semibold text-white">{trade.ticker}</td>
              <td className="px-2 py-1.5 text-terminal-muted whitespace-nowrap">{trade.strategy}</td>
              <td className="px-2 py-1.5">${fmt(trade.entry_price)}</td>
              <td className="px-2 py-1.5 text-loss">${fmt(trade.stop_loss)}</td>
              <td className="px-2 py-1.5">{trade.position_size}</td>
              <td className="px-2 py-1.5">{fmtMoney(posVal(trade))}</td>
              <td className="px-2 py-1.5 text-loss">{fmtMoney(trade.risk_per_trade)}</td>
              <td className="px-2 py-1.5"><PnlCell value={trade.pnl_dollars} /></td>
              <td className="px-2 py-1.5"><PnlPctCell value={trade.pnl_percent} /></td>
              <td className="px-2 py-1.5"><RiskMultipleCell value={trade.r_multiple} /></td>
              <td className="px-2 py-1.5"><ResultBadge result={trade.result} goNoGo={trade.go_no_go} /></td>
              <td className="px-2 py-1.5">
                {trade.trade_grade
                  ? <span className="text-terminal-muted">{trade.trade_grade}</span>
                  : <span className="text-terminal-muted">—</span>}
              </td>
              <td className="px-2 py-1.5 text-right" onClick={e => e.stopPropagation()}>
                {pendingDeleteId === trade.id ? (
                  <div className="flex items-center gap-2 justify-end">
                    <span className="text-xs text-terminal-muted">Sure?</span>
                    <button
                      onClick={() => { setPendingDeleteId(null); onDelete(trade) }}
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
                    onClick={() => setPendingDeleteId(trade.id)}
                    className="text-terminal-muted/50 hover:text-loss text-xs transition-colors"
                  >
                    ×
                  </button>
                )}
              </td>
            </tr>
          ))}
          {sorted.length === 0 && (
            <tr>
              <td colSpan={14} className="px-4 py-10 text-center text-terminal-muted">
                No trades found. Click "+ New Trade" to log your first trade.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
