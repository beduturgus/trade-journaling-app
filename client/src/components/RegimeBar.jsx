import { useRegime } from '../context/RegimeContext'
import { NavLink } from 'react-router-dom'

const REGIME_CONFIG = {
  NORMAL: {
    bg: 'bg-green-950',
    border: 'border-green-800',
    dot: 'bg-green-400',
    label: 'Regime: Normal',
    labelColor: 'text-green-300',
    sub: 'Market conditions are favourable — trade at full size.',
    subColor: 'text-green-600',
  },
  CAUTION: {
    bg: 'bg-yellow-950',
    border: 'border-yellow-800',
    dot: 'bg-yellow-400',
    label: 'Regime: Caution',
    labelColor: 'text-yellow-300',
    sub: 'Reduced-size environment — SPY weak or VIX elevated.',
    subColor: 'text-yellow-700',
  },
  BLOCKED: {
    bg: 'bg-red-950',
    border: 'border-red-900',
    dot: 'bg-red-500',
    label: 'Market Blocked — No New Long Trades',
    labelColor: 'text-red-300',
    sub: 'SPY below 200 EMA, VIX ≥ 35, or major economic event today.',
    subColor: 'text-red-700',
  },
}

function formatTime(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export default function RegimeBar() {
  const { regime, loading, isToday, isStale } = useRegime()

  if (loading) {
    return (
      <div className="border-b border-gray-800 bg-gray-950 px-5 py-2 flex items-center gap-3">
        <div className="w-2 h-2 rounded-full bg-gray-600 animate-pulse" />
        <span className="text-xs text-gray-600">Checking market regime…</span>
      </div>
    )
  }

  if (!regime || (!isToday && !isStale)) {
    return (
      <div className="border-b border-orange-900/50 bg-orange-950/30 px-5 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
          <span className="text-xs text-orange-300 font-medium">Market regime not confirmed for today</span>
          <span className="text-xs text-orange-800 hidden sm:inline">— confirm before placing any trades</span>
        </div>
        <NavLink
          to="/"
          className="text-xs text-orange-400 hover:text-orange-200 border border-orange-800 hover:border-orange-600 rounded px-2 py-0.5 transition-colors"
        >
          Confirm now →
        </NavLink>
      </div>
    )
  }

  const cfg = REGIME_CONFIG[regime.regime] || REGIME_CONFIG.NORMAL

  return (
    <div className={`border-b ${cfg.border} ${cfg.bg} px-5 py-2 flex items-center justify-between`}>
      <div className="flex items-center gap-3">
        <div className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot} ${regime.regime === 'BLOCKED' ? 'animate-pulse' : ''}`} />
        <span className={`text-xs font-semibold ${cfg.labelColor}`}>{cfg.label}</span>
        <span className={`text-xs hidden sm:inline ${cfg.subColor}`}>{cfg.sub}</span>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        {regime.vix != null && (
          <span className="text-xs text-gray-500">
            VIX <span className="font-mono text-gray-400">{parseFloat(regime.vix).toFixed(1)}</span>
          </span>
        )}
        {isStale ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-orange-400 font-medium">⚠ Checked {regime.date}</span>
            <NavLink
              to="/"
              className="text-xs text-orange-400 hover:text-orange-200 border border-orange-800 hover:border-orange-600 rounded px-2 py-0.5 transition-colors"
            >
              Update →
            </NavLink>
          </div>
        ) : (
          <span className="text-xs text-gray-600">
            Confirmed {formatTime(regime.created_at)}
          </span>
        )}
      </div>
    </div>
  )
}
