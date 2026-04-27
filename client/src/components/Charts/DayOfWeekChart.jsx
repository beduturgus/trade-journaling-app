import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ReferenceLine } from 'recharts'

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <div className="bg-terminal-surface border border-terminal-border rounded px-3 py-2 text-xs">
      <div className="text-terminal-muted">{d.day} · {d.count} trade{d.count !== 1 ? 's' : ''}</div>
      <div className={`font-semibold ${d.avgPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
        Avg: {d.avgPnl >= 0 ? '+' : ''}${Math.abs(d.avgPnl).toFixed(2)}
      </div>
    </div>
  )
}

export default function DayOfWeekChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#30363d" vertical={false} />
        <XAxis dataKey="day" tick={{ fill: '#8b949e', fontSize: 11 }} tickLine={false} axisLine={false} />
        <YAxis tick={{ fill: '#8b949e', fontSize: 11 }} tickLine={false} axisLine={false}
          tickFormatter={v => `$${v >= 0 ? '' : '-'}${Math.abs(v)}`} />
        <ReferenceLine y={0} stroke="#30363d" />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
        <Bar dataKey="avgPnl" radius={[3, 3, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.avgPnl >= 0 ? '#22c55e' : '#ef4444'} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
