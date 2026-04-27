import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
} from 'recharts'

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-terminal-surface border border-terminal-border rounded px-3 py-2 text-xs">
      <div className="text-terminal-muted">Trade #{d.tradeNum} · {d.date}</div>
      <div className={`font-semibold ${d.cumPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
        {d.cumPnl >= 0 ? '+' : ''}${d.cumPnl.toLocaleString('en-US', { minimumFractionDigits: 2 })}
      </div>
    </div>
  )
}

export default function EquityCurve({ data }) {
  const isPositive = data.length === 0 || data[data.length - 1]?.cumPnl >= 0

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
        <defs>
          <linearGradient id="eqGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={isPositive ? '#22c55e' : '#ef4444'} stopOpacity={0.3} />
            <stop offset="95%" stopColor={isPositive ? '#22c55e' : '#ef4444'} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#30363d" />
        <XAxis dataKey="tradeNum" tick={{ fill: '#8b949e', fontSize: 11 }} tickLine={false} axisLine={false} label={{ value: 'Trade #', position: 'insideBottom', fill: '#8b949e', fontSize: 11 }} />
        <YAxis tick={{ fill: '#8b949e', fontSize: 11 }} tickLine={false} axisLine={false}
          tickFormatter={v => `$${v >= 0 ? '' : '-'}${Math.abs(v).toLocaleString()}`} />
        <ReferenceLine y={0} stroke="#30363d" strokeDasharray="4 4" />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone" dataKey="cumPnl"
          stroke={isPositive ? '#22c55e' : '#ef4444'}
          strokeWidth={2}
          fill="url(#eqGradient)"
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
