import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts'

const COLORS = { Win: '#22c55e', Loss: '#ef4444', Breakeven: '#f59e0b' }

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0]
  return (
    <div className="bg-terminal-surface border border-terminal-border rounded px-3 py-2 text-xs">
      <div style={{ color: d.payload.fill }} className="font-semibold">
        {d.name}: {d.value} ({((d.value / d.payload.total) * 100).toFixed(1)}%)
      </div>
    </div>
  )
}

export default function WinLossPie({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0)
  const withTotal = data.map(d => ({ ...d, total }))

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={withTotal}
          cx="50%" cy="50%"
          innerRadius={60} outerRadius={90}
          paddingAngle={3}
          dataKey="value"
        >
          {withTotal.map((entry, i) => (
            <Cell key={i} fill={COLORS[entry.name] || '#58a6ff'} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          formatter={(value) => <span style={{ color: '#8b949e', fontSize: 12 }}>{value}</span>}
          iconType="circle" iconSize={8}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}
