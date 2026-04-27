import { useState, useEffect, useCallback } from 'react'
import StatCard from '../components/StatCard'
import EquityCurve from '../components/Charts/EquityCurve'
import MonthlyPnL from '../components/Charts/MonthlyPnL'
import WinLossPie from '../components/Charts/WinLossPie'
import RMultipleHistogram from '../components/Charts/RMultipleHistogram'
import DayOfWeekChart from '../components/Charts/DayOfWeekChart'

const STRATEGIES = ['EMA Pullback', 'Breakout', 'Gap Fill', 'VWAP Reclaim', 'Support Bounce', 'Custom']

const fmtMoney = (n) => {
  if (n == null) return '—'
  const abs = Math.abs(n)
  const formatted = abs.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return n < 0 ? `-$${formatted}` : `$${formatted}`
}

function ChartCard({ title, children }) {
  return (
    <div className="bg-terminal-surface border border-terminal-border rounded-lg p-4">
      <div className="text-xs font-medium text-terminal-muted mb-3 uppercase tracking-wider">{title}</div>
      {children}
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({ strategy: '', from_date: '', to_date: '' })

  const fetchStats = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v) })
    const res = await fetch(`/api/stats?${params}`)
    const data = await res.json()
    setStats(data)
    setLoading(false)
  }, [filters])

  useEffect(() => { fetchStats() }, [fetchStats])

  function setFilter(key, value) {
    setFilters(f => ({ ...f, [key]: value }))
  }

  function clearFilters() {
    setFilters({ strategy: '', from_date: '', to_date: '' })
  }

  const hasFilters = Object.values(filters).some(v => v !== '')
  const inputCls = 'bg-terminal-bg border border-terminal-border rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-accent transition-colors'

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-base font-semibold text-white">Dashboard</h1>
          {hasFilters && (
            <p className="text-xs text-terminal-muted mt-0.5">
              Filtered view
              <button onClick={clearFilters} className="ml-2 text-accent hover:text-white transition-colors">
                Clear
              </button>
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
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
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-terminal-muted text-sm">Loading…</div>
      ) : !stats || stats.totalTrades === 0 ? (
        <div className="py-20 text-center">
          <p className="text-terminal-muted text-sm mb-1">No closed trades yet</p>
          <p className="text-terminal-muted/60 text-xs">
            {hasFilters ? 'No trades match the current filters.' : 'Close some trades in the Trade Log to see your performance stats here.'}
          </p>
        </div>
      ) : (
        <>
          {/* Primary stats */}
          <div className="grid grid-cols-5 gap-3 mb-3">
            <StatCard label="Total Trades" value={stats.totalTrades} color="white" />
            <StatCard
              label="Win Rate"
              value={`${stats.winRate}%`}
              color={stats.winRate >= 50 ? 'profit' : 'loss'}
            />
            <StatCard
              label="Avg Risk Multiple"
              value={`${stats.avgRMultiple >= 0 ? '+' : ''}${stats.avgRMultiple}×`}
              color={stats.avgRMultiple >= 0 ? 'profit' : 'loss'}
            />
            <StatCard
              label="Profit Factor"
              value={stats.profitFactor.toFixed(2)}
              color={stats.profitFactor >= 1.5 ? 'profit' : stats.profitFactor >= 1 ? 'breakeven' : 'loss'}
            />
            <StatCard
              label="Total P&L"
              value={fmtMoney(stats.totalPnl)}
              color={stats.totalPnl >= 0 ? 'profit' : 'loss'}
            />
          </div>

          {/* Secondary stats */}
          <div className="grid grid-cols-5 gap-3 mb-6">
            <StatCard label="Avg Win" value={fmtMoney(stats.avgWin)} color="profit" />
            <StatCard label="Avg Loss" value={fmtMoney(stats.avgLoss)} color="loss" />
            <StatCard label="Best Trade" value={fmtMoney(stats.bestTrade)} color="profit" />
            <StatCard label="Worst Trade" value={fmtMoney(stats.worstTrade)} color="loss" />
            <div className="bg-terminal-surface border border-terminal-border rounded-lg px-4 py-3">
              <div className="text-xs text-terminal-muted mb-1">Current Streak</div>
              {stats.currentWinStreak > 0 ? (
                <div className="text-lg font-semibold text-profit">{stats.currentWinStreak}W</div>
              ) : stats.currentLossStreak > 0 ? (
                <div className="text-lg font-semibold text-loss">{stats.currentLossStreak}L</div>
              ) : (
                <div className="text-lg font-semibold text-terminal-muted">—</div>
              )}
            </div>
          </div>

          {/* Charts row 1 */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <ChartCard title="Equity Curve">
              <EquityCurve data={stats.equityCurve} />
            </ChartCard>
            <ChartCard title="Monthly P&L">
              <MonthlyPnL data={stats.monthlyPnl} />
            </ChartCard>
          </div>

          {/* Charts row 2 */}
          <div className="grid grid-cols-3 gap-4">
            <ChartCard title="Win / Loss Breakdown">
              <WinLossPie data={stats.winLossBreakdown} />
            </ChartCard>
            <ChartCard title="Risk Multiple Distribution">
              <RMultipleHistogram data={stats.rMultipleDistribution} />
            </ChartCard>
            <ChartCard title="P&L by Day of Week">
              <DayOfWeekChart data={stats.dayOfWeekStats} />
            </ChartCard>
          </div>
        </>
      )}
    </div>
  )
}
