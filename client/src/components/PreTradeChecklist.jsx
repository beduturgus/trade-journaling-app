import { useState, useEffect, useMemo } from 'react'
import { useRegime } from '../context/RegimeContext'

// ─── Signal candle SVG illustrations ──────────────────────────────────────────

// Primitive: single candle. top/bot = body edges, wt/wb = wick tips (SVG y-coords).
function C({ x, top, bot, wt, wb, bull, w = 8 }) {
  const col = bull ? '#22c55e' : '#ef4444'
  const bodyH = Math.max(Math.abs(bot - top), 2)
  return (
    <g>
      <line x1={x} y1={wt} x2={x} y2={wb} stroke={col} strokeWidth="1.5" strokeLinecap="round" />
      <rect x={x - w / 2} y={Math.min(top, bot)} width={w} height={bodyH} fill={col} rx="0.5" />
    </g>
  )
}

// EMA line helper
function EmaLine({ y, x1, x2 }) {
  return <line x1={x1} y1={y} x2={x2} y2={y} stroke="#60a5fa" strokeWidth="1" strokeDasharray="3 2" />
}

// Label helper
function SvgLabel({ x, y, text, col = '#9ca3af' }) {
  return <text x={x} y={y} fill={col} fontSize="7" textAnchor="middle" fontFamily="monospace">{text}</text>
}

const SVG_W = 140
const SVG_H = 90

function BullishEngulfingSVG() {
  return (
    <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="rounded">
      <rect width={SVG_W} height={SVG_H} fill="#111827" rx="4" />
      <EmaLine y={48} x1={8} x2={SVG_W - 8} />
      {/* Prior context: two small red candles */}
      <C x={30} top={30} bot={44} wt={26} wb={48} bull={false} w={7} />
      <C x={50} top={32} bot={46} wt={28} wb={50} bull={false} w={7} />
      {/* Day 1: small red */}
      <C x={72} top={36} bot={46} wt={33} wb={49} bull={false} w={8} />
      {/* Day 2: large green engulfing */}
      <C x={96} top={28} bot={52} wt={24} wb={56} bull={true} w={10} />
      <SvgLabel x={72} y={76} text="D1" />
      <SvgLabel x={96} y={76} text="D2" />
      <SvgLabel x={SVG_W - 16} y={45} text="EMA20" col="#93c5fd" />
    </svg>
  )
}

function HammerSVG() {
  return (
    <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="rounded">
      <rect width={SVG_W} height={SVG_H} fill="#111827" rx="4" />
      <EmaLine y={38} x1={8} x2={SVG_W - 8} />
      {/* Prior red candles (pullback) */}
      <C x={30} top={30} bot={44} wt={26} wb={48} bull={false} w={7} />
      <C x={50} top={34} bot={48} wt={30} wb={52} bull={false} w={7} />
      {/* Hammer: tiny body near EMA, very long lower wick */}
      <C x={84} top={33} bot={38} wt={31} wb={68} bull={true} w={9} />
      <SvgLabel x={84} y={77} text="Hammer" />
      <SvgLabel x={SVG_W - 16} y={35} text="EMA20" col="#93c5fd" />
    </svg>
  )
}

function PiercingLineSVG() {
  return (
    <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="rounded">
      <rect width={SVG_W} height={SVG_H} fill="#111827" rx="4" />
      <EmaLine y={44} x1={8} x2={SVG_W - 8} />
      {/* Day 1: large red */}
      <C x={60} top={22} bot={58} wt={18} wb={62} bull={false} w={10} />
      {/* Day 2: opens below D1 low, closes above D1 midpoint (~40) */}
      <C x={88} top={38} bot={64} wt={35} wb={67} bull={true} w={10} />
      {/* Midpoint dashed indicator */}
      <line x1={50} y1={40} x2={100} y2={40} stroke="#fbbf24" strokeWidth="0.8" strokeDasharray="2 2" />
      <SvgLabel x={60} y={76} text="D1" />
      <SvgLabel x={88} y={76} text="D2" />
      <SvgLabel x={115} y={38} text="mid" col="#fbbf24" />
      <SvgLabel x={SVG_W - 14} y={41} text="EMA20" col="#93c5fd" />
    </svg>
  )
}

function StrongCloseSVG() {
  return (
    <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="rounded">
      <rect width={SVG_W} height={SVG_H} fill="#111827" rx="4" />
      <EmaLine y={50} x1={8} x2={SVG_W - 8} />
      {/* Strong green candle: opens near EMA, closes high, tiny wicks */}
      <C x={70} top={22} bot={48} wt={20} wb={52} bull={true} w={12} />
      {/* Arrow showing "closes near high" */}
      <line x1={86} y1={26} x2={100} y2={26} stroke="#22c55e" strokeWidth="1" markerEnd="url(#arr)" />
      <SvgLabel x={70} y={76} text="Strong Close" />
      <SvgLabel x={SVG_W - 14} y={47} text="EMA20" col="#93c5fd" />
      <SvgLabel x={112} y={24} text="open≈close" col="#4ade80" />
    </svg>
  )
}

function FalseBreakdownSVG() {
  return (
    <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="rounded">
      <rect width={SVG_W} height={SVG_H} fill="#111827" rx="4" />
      <EmaLine y={42} x1={8} x2={SVG_W - 8} />
      {/* Support line */}
      <line x1={8} y1={54} x2={SVG_W - 8} y2={54} stroke="#f97316" strokeWidth="0.8" strokeDasharray="3 2" />
      {/* Prior candle near EMA */}
      <C x={38} top={32} bot={44} wt={28} wb={48} bull={true} w={8} />
      {/* False breakdown: breaks below support */}
      <C x={60} top={38} bot={58} wt={35} wb={64} bull={false} w={8} />
      {/* Reclaim candle: big green back above support + EMA */}
      <C x={82} top={24} bot={52} wt={20} wb={55} bull={true} w={10} />
      <SvgLabel x={60} y={76} text="break" col="#f87171" />
      <SvgLabel x={82} y={76} text="reclaim" col="#4ade80" />
      <SvgLabel x={SVG_W - 14} y={39} text="EMA20" col="#93c5fd" />
      <SvgLabel x={SVG_W - 18} y={52} text="support" col="#fb923c" />
    </svg>
  )
}

function ThreeBarReversalSVG() {
  return (
    <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="rounded">
      <rect width={SVG_W} height={SVG_H} fill="#111827" rx="4" />
      <EmaLine y={42} x1={8} x2={SVG_W - 8} />
      {/* 3 red declining candles into EMA */}
      <C x={30} top={22} bot={36} wt={19} wb={39} bull={false} w={8} />
      <C x={52} top={28} bot={44} wt={25} wb={47} bull={false} w={8} />
      <C x={74} top={34} bot={50} wt={31} wb={53} bull={false} w={8} />
      {/* Strong green reversal candle */}
      <C x={98} top={20} bot={48} wt={17} wb={51} bull={true} w={10} />
      <SvgLabel x={52} y={78} text="1  2  3" col="#f87171" />
      <SvgLabel x={98} y={78} text="↑ GO" col="#4ade80" />
      <SvgLabel x={SVG_W - 14} y={39} text="EMA20" col="#93c5fd" />
    </svg>
  )
}

function BullishFlagSVG() {
  return (
    <svg width={SVG_W} height={SVG_H} viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="rounded">
      <rect width={SVG_W} height={SVG_H} fill="#111827" rx="4" />
      {/* Flagpole: strong up move */}
      <C x={22} top={52} bot={72} wt={50} wb={74} bull={true} w={7} />
      <C x={36} top={38} bot={56} wt={36} wb={58} bull={true} w={7} />
      <C x={50} top={24} bot={42} wt={22} wb={44} bull={true} w={7} />
      {/* Flag: tight consolidation (slight drift down) */}
      <C x={66} top={26} bot={34} wt={24} wb={36} bull={false} w={6} />
      <C x={79} top={28} bot={36} wt={26} wb={38} bull={false} w={6} />
      <C x={92} top={30} bot={38} wt={28} wb={40} bull={false} w={6} />
      {/* Breakout candle */}
      <C x={108} top={18} bot={34} wt={15} wb={36} bull={true} w={8} />
      {/* Upper flag boundary */}
      <line x1={58} y1={24} x2={102} y2={28} stroke="#fbbf24" strokeWidth="0.8" strokeDasharray="2 2" />
      <SvgLabel x={79} y={78} text="flag" col="#fbbf24" />
      <SvgLabel x={108} y={78} text="↑ BO" col="#4ade80" />
    </svg>
  )
}

// ─── Signal candle reference (from 01_EMA_PULLBACK_STRATEGY.md) ───────────────

const SIGNAL_CANDLE_INFO = [
  {
    name: 'Bullish Engulfing',
    quality: 'HIGH',
    desc: 'A down candle followed by a larger up candle that completely engulfs it. Especially strong on above-average volume.',
    details: { where: 'Downtrend / pullback into EMA 20', entry: 'Above Day 2 high', stop: 'Below Day 2 low', note: 'Volume on Day 2 must be significantly higher than Day 1' },
    Svg: BullishEngulfingSVG,
  },
  {
    name: 'Hammer',
    quality: 'HIGH / MEDIUM',
    desc: 'Small body at the top, long lower wick at least 2× the body size. High quality if volume above average; medium if average volume.',
    details: { where: 'Bottom of pullback, touching EMA 20', entry: 'Above hammer high (confirmed next candle)', stop: 'Below hammer low', note: 'Body color doesn\'t matter — close must be near the top' },
    Svg: HammerSVG,
  },
  {
    name: 'Piercing Line',
    quality: 'MEDIUM',
    desc: 'Day 1 is a large red candle. Day 2 opens below Day 1 low but closes above the midpoint of Day 1\'s body.',
    details: { where: 'Support or EMA 20 zone', entry: 'Above Day 2 high', stop: 'Below Day 2 low (or Day 1 low)', note: 'Weaker than engulfing — confirm with volume' },
    Svg: PiercingLineSVG,
  },
  {
    name: 'Strong Close Candle',
    quality: 'MEDIUM',
    desc: 'Opens near EMA 20, dips below intraday, then closes firmly above EMA 20 with a large body and tiny wicks — shows strong buying conviction.',
    details: { where: 'EMA 20 reclaim after brief dip', entry: 'Above candle high or next open', stop: 'Below candle low', note: 'Volume must be well above average — conviction is everything' },
    Svg: StrongCloseSVG,
  },
  {
    name: 'False Breakdown Reclaim',
    quality: 'HIGH',
    desc: 'Price breaks below support (trapping shorts), then a big green candle closes back above support and EMA 20. Valid ONLY if EMA 50 was not violated during the dip.',
    details: { where: 'Key support or EMA 20 with brief violation', entry: 'On close of reclaim candle or above its high', stop: 'Below the false breakdown low', note: 'The deeper the trap → the more aggressive the squeeze' },
    Svg: FalseBreakdownSVG,
  },
  {
    name: 'Three-Bar Reversal',
    quality: 'HIGH',
    desc: '3 red candles into EMA 20 (selling exhaustion), then a strong green candle with volume on the 4th day.',
    details: { where: 'EMA 20 or EMA 50 zone after multi-day selloff', entry: 'Above Day 4 high', stop: 'Below Day 3 low', note: 'Each red candle should be smaller than the last (exhaustion)' },
    Svg: ThreeBarReversalSVG,
  },
  {
    name: 'Bullish Flag Breakout',
    quality: 'HIGH',
    desc: 'Stock consolidates in a tight range after a strong up move, with EMA 20 rising into the flag. Break above upper trendline on volume.',
    details: { where: 'After a strong flagpole (≥10% move)', entry: 'Above upper trendline of flag on volume', stop: 'Below the lowest candle in the flag', note: 'Tight, orderly consolidation is the key quality signal' },
    Svg: BullishFlagSVG,
  },
]

// ─── Section definitions ───────────────────────────────────────────────────────

const SECTION_A = {
  id: 'A', title: 'Market Regime & Context',
  subtitle: "Don't fight the broader market.",
  items: [
    {
      id: 'A1', type: 'yesno', hardFilter: false,
      label: 'S&P 500 (SPY) is above its 50-day EMA',
      pass: v => v === 'yes',
      note: 'If No → risk size auto-capped at 0.5%',
    },
    {
      id: 'A2', type: 'yesno', hardFilter: true,
      label: 'S&P 500 (SPY) is above its 200-day EMA',
      pass: v => v === 'yes',
      failMsg: 'SPY must be above its 200-day EMA for long trades.',
    },
    {
      id: 'A3', type: 'number', hardFilter: true,
      label: 'VIX level',
      pass: v => parseFloat(v) < 35,
      failMsg: 'VIX ≥ 35 — market is too volatile. Trade blocked.',
      warnFn: v => parseFloat(v) >= 25 && parseFloat(v) < 35,
      warnMsg: 'VIX 25–35: market is choppy. Consider reducing position size.',
      note: 'Enter current VIX value (e.g. 18.5)',
    },
    {
      id: 'A4', type: 'yesno', hardFilter: true,
      label: 'No major economic data release (FOMC, CPI, NFP) in the next 24 hours',
      pass: v => v === 'yes',
      failMsg: 'Major economic event within 24 hours — trade blocked.',
    },
    {
      id: 'A5', type: 'yesno', hardFilter: false,
      label: 'No major US holiday / half-day in the next 2 trading days',
      pass: v => v === 'yes',
      warnFn: v => v === 'no',
      warnMsg: 'Holiday/half-day approaching — expect thin volume.',
    },
  ],
}

// Returns calendar-skipping trading-day count from today → dateStr (weekends excluded).
// Returns null for invalid/missing input. Returns 0 if date is today or in the past.
function tradingDaysUntil(dateStr) {
  if (!dateStr || dateStr === 'none') return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dateStr + 'T00:00:00')
  target.setHours(0, 0, 0, 0)
  if (isNaN(target.getTime())) return null
  if (target <= today) return 0
  let count = 0
  const d = new Date(today)
  d.setDate(d.getDate() + 1)
  while (d <= target) {
    const dow = d.getDay()
    if (dow !== 0 && dow !== 6) count++
    d.setDate(d.getDate() + 1)
  }
  return count
}

const SECTION_C = {
  id: 'C', title: 'Trend & Setup Validation',
  subtitle: 'Confirm the EMA Pullback structure is actually present.',
  items: [
    {
      id: 'B3', type: 'earningsdate', hardFilter: true,
      label: 'Next earnings report date',
      pass: v => v === 'none' || (tradingDaysUntil(v) !== null && tradingDaysUntil(v) > 5),
      failMsg: 'Earnings too close — never enter a position within 5 trading days of an earnings report.',
      note: 'Pick the next earnings date, or select "No upcoming earnings" if none are scheduled within the next month.',
    },
    {
      id: 'C3', type: 'yesno', hardFilter: true,
      label: 'Daily chart: price is above EMA 50',
      pass: v => v === 'yes',
      failMsg: 'Price must be above EMA 50 on the daily chart.',
    },
    {
      id: 'C4', type: 'yesno', hardFilter: true,
      label: 'Daily chart: price is above EMA 200',
      pass: v => v === 'yes',
      failMsg: 'Price must be above EMA 200 on the daily chart.',
    },
    {
      id: 'C5', type: 'yesno', hardFilter: true,
      label: 'Daily chart: EMA 50 is above EMA 200 (no Death Cross)',
      pass: v => v === 'yes',
      failMsg: 'Death Cross active — EMA 50 is below EMA 200. No long trades per strategy rules.',
      special: 'death_cross',
    },
    {
      id: 'C6', type: 'number', hardFilter: true,
      label: 'Pullback depth from recent swing high (%)',
      pass: v => { const n = parseFloat(v); return n >= 5 && n <= 25 },
      failMsg: 'Pullback must be between 5% and 25% from the swing high.',
      note: 'Enter % (e.g. 12.5). Ideal zone is 5–15%. 15–25% requires extra confirmation.',
    },
    {
      id: 'C7', type: 'yesno', hardFilter: true,
      label: 'Pullback reclaimed cleanly to EMA 20 (not a multi-candle scramble)',
      pass: v => v === 'yes',
      failMsg: 'Missed entry — wait for a fresh, clean pullback to EMA 20.',
    },
  ],
}

const SECTION_D = {
  id: 'D', title: 'Entry Trigger Quality',
  subtitle: 'Confirm the signal candle is real, not a wick fake-out.',
  items: [
    {
      id: 'D1', type: 'dropdown', hardFilter: true,
      label: 'Signal candle type',
      options: SIGNAL_CANDLE_INFO.map(c => c.name),
      pass: v => !!v,
      failMsg: 'You must identify the signal candle type before proceeding.',
      note: 'Select the pattern that matches what you see on the chart. Use ℹ Reference for descriptions.',
    },
    {
      id: 'D2', type: 'yesno', hardFilter: true,
      label: 'Signal candle body closed above EMA 20 (wick alone does NOT count)',
      pass: v => v === 'yes',
      failMsg: 'Wick rejection ≠ reclaim. This is a bearish signal, not a bullish one. Skip.',
      special: 'wick_only',
    },
    {
      id: 'D3', type: 'yesno', hardFilter: false,
      label: 'Signal candle volume ≥ 20-day average volume',
      pass: v => v === 'yes',
      note: 'Yes = higher-quality setup. No = lower quality but still tradeable.',
    },
    {
      id: 'D4', type: 'yesno', hardFilter: false,
      label: 'Volume on the pullback candles (prior 3–5) was BELOW average',
      pass: v => v === 'yes',
      note: 'Yes = healthy low-volume contraction during pullback.',
    },
    {
      id: 'D5', type: 'yesno', hardFilter: true,
      label: 'RSI(14) is between 40 and 60 on the signal candle day',
      pass: v => v === 'yes',
      failMsg: 'RSI must be between 40 and 60 on the signal day.',
    },
    {
      id: 'D6', type: 'yesno', hardFilter: true,
      label: 'RSI(14) is turning up (not still falling)',
      pass: v => v === 'yes',
      failMsg: 'RSI must be turning upward, not still declining.',
    },
  ],
}

const ALL_SECTIONS = [SECTION_C, SECTION_D]
const ALL_ITEMS = ALL_SECTIONS.flatMap(s => s.items)
// Total scoreable items: C(6) + D(6) + E(5) = 17
const TOTAL_ITEMS = 17

// ─── Scoring helpers ───────────────────────────────────────────────────────────

function evalItem(item, value) {
  if (value === undefined || value === null || value === '') {
    return { passed: false, status: 'empty', msg: 'Required' }
  }
  const passed = item.pass(value)
  if (!passed && item.hardFilter) {
    return { passed: false, status: 'fail', msg: item.failMsg || 'Hard filter failed' }
  }
  if (!passed) {
    const warnTriggered = item.warnFn ? item.warnFn(value) : true
    return { passed: false, status: warnTriggered ? 'warn' : 'fail', msg: item.warnMsg || item.failMsg || '' }
  }
  if (item.warnFn && item.warnFn(value)) {
    return { passed: true, status: 'warn', msg: item.warnMsg || '' }
  }
  return { passed: true, status: 'pass', msg: '' }
}

function computeScore(answers, derived, riskContext) {
  const hardFiltersFailed = []
  let totalPassed = 0

  for (const item of ALL_ITEMS) {
    const r = evalItem(item, answers[item.id])
    if (r.passed) totalPassed++
    if (!r.passed && item.hardFilter) {
      hardFiltersFailed.push({ id: item.id, msg: r.msg })
    }
  }

  // Section E scoring (6 checks, all hard filters)
  if (derived) {
    const { positionSize, entryPrice, stopLoss, stopPct, shares } = derived
    const eChecks = [
      { id: 'E1', pass: positionSize > 0, msg: 'Position size required — choose $5k / $10k / $15k' },
      { id: 'E3', pass: entryPrice > 0, msg: 'Entry price required' },
      { id: 'E4', pass: stopLoss > 0, msg: 'Stop loss required' },
      { id: 'E5', pass: stopPct <= 8, msg: `Stop distance ${stopPct.toFixed(1)}% exceeds 8% maximum` },
      { id: 'E7', pass: shares > 0, msg: 'Position size too small — results in 0 shares at this price' },
    ]
    for (const e of eChecks) {
      if (e.pass) totalPassed++
      else hardFiltersFailed.push({ id: e.id, msg: e.msg })
    }
  } else {
    for (const id of ['E1', 'E3', 'E4', 'E5', 'E7']) {
      hardFiltersFailed.push({ id, msg: 'Section E not completed' })
    }
  }

  // Risk context checks (open positions only — no account-based % checks)
  if (riskContext && riskContext.openPositions >= 6) {
    hardFiltersFailed.push({ id: 'RC1', msg: '6 positions already open — cannot open another' })
  }

  // Scoring thresholds scaled to 17 items (C:6 + D:6 + E:5)
  const d3Pass = evalItem(ALL_ITEMS.find(i => i.id === 'D3'), answers['D3']).passed
  const d4Pass = evalItem(ALL_ITEMS.find(i => i.id === 'D4'), answers['D4']).passed

  let setup_tier
  if (hardFiltersFailed.length > 0 || totalPassed < 12) {
    setup_tier = 'blocked'
  } else if (totalPassed >= 15 && d3Pass && d4Pass) {
    setup_tier = 'A'
  } else if (totalPassed >= 14) {
    setup_tier = 'B'
  } else {
    setup_tier = 'C'
  }

  const go_no_go = hardFiltersFailed.length > 0 || totalPassed < 15 ? 'BLOCKED' : 'GO'

  return { total_passed: totalPassed, total_items: TOTAL_ITEMS, hard_filters_failed: hardFiltersFailed, setup_tier, go_no_go }
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function SignalCandlePopup({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-600 rounded-xl w-full max-w-2xl max-h-[88vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700 sticky top-0 bg-gray-900 z-10">
          <h3 className="text-sm font-semibold text-gray-100">Signal Candle Reference</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-200 text-xl leading-none w-7 h-7 flex items-center justify-center">×</button>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Critical rule banner */}
          <div className="bg-yellow-900/25 border border-yellow-800 rounded-lg px-3 py-2.5">
            <p className="text-xs font-semibold text-yellow-300 mb-1">Critical Rule — The Close Is What Matters</p>
            <p className="text-xs text-yellow-200 leading-relaxed">
              The signal candle MUST <strong>close its body</strong> above EMA 20. A candle whose upper wick merely touches EMA 20 from below is NOT a valid signal — it shows rejection (resistance), not a reclaim. Never enter based on a wick alone.
            </p>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-sm bg-green-500" /> Bullish candle</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-3 h-3 rounded-sm bg-red-500" /> Bearish candle</span>
            <span className="flex items-center gap-1.5"><span className="inline-block w-5 border-t border-dashed border-blue-400" /> EMA 20</span>
          </div>

          {/* Pattern cards */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Valid Signal Candles (in order of preference)</p>
            <div className="grid grid-cols-1 gap-3">
              {SIGNAL_CANDLE_INFO.map(c => (
                <div key={c.name} className="border border-gray-700 rounded-lg overflow-hidden bg-gray-800/40">
                  <div className="flex gap-3 p-3">
                    {/* SVG illustration */}
                    <div className="shrink-0">
                      <c.Svg />
                    </div>
                    {/* Text content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-gray-100">{c.name}</span>
                        <span className={`text-xs px-1.5 py-0.5 rounded font-medium shrink-0 ${
                          c.quality.startsWith('HIGH') ? 'bg-green-900/60 text-green-400' : 'bg-yellow-900/60 text-yellow-400'
                        }`}>
                          {c.quality}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 leading-relaxed mb-2">{c.desc}</p>
                      {c.details && (
                        <div className="space-y-0.5 text-xs">
                          {c.details.where && (
                            <div className="flex gap-1.5">
                              <span className="text-gray-500 shrink-0 w-10">Where:</span>
                              <span className="text-gray-300">{c.details.where}</span>
                            </div>
                          )}
                          {c.details.entry && (
                            <div className="flex gap-1.5">
                              <span className="text-green-500 shrink-0 w-10">Entry:</span>
                              <span className="text-gray-300">{c.details.entry}</span>
                            </div>
                          )}
                          {c.details.stop && (
                            <div className="flex gap-1.5">
                              <span className="text-red-500 shrink-0 w-10">Stop:</span>
                              <span className="text-gray-300">{c.details.stop}</span>
                            </div>
                          )}
                          {c.details.note && (
                            <div className="flex gap-1.5 mt-1">
                              <span className="text-yellow-500 shrink-0 w-10">Note:</span>
                              <span className="text-gray-400 italic">{c.details.note}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pullback depth reference */}
          <div className="bg-gray-800/60 rounded-lg px-3 py-2.5">
            <p className="text-xs font-semibold text-gray-300 mb-1.5">Pullback Depth Reference</p>
            <div className="space-y-1 text-xs">
              <div className="flex gap-2"><span className="text-green-400 font-mono w-14 shrink-0">5–15%</span><span className="text-gray-300">Ideal zone — healthy and tradeable</span></div>
              <div className="flex gap-2"><span className="text-yellow-400 font-mono w-14 shrink-0">15–25%</span><span className="text-gray-300">Deeper — requires strong volume + signal candle</span></div>
              <div className="flex gap-2"><span className="text-red-400 font-mono w-14 shrink-0">&lt; 5%</span><span className="text-gray-300">Barely a pullback — risk/reward poor, skip</span></div>
              <div className="flex gap-2"><span className="text-red-400 font-mono w-14 shrink-0">&gt; 25%</span><span className="text-gray-300">Potential trend change — do not trade</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function YesNoField({ value, onChange }) {
  return (
    <div className="flex gap-2 mt-1">
      {['yes', 'no'].map(opt => (
        <button
          key={opt}
          type="button"
          onClick={() => onChange(opt)}
          className={`px-4 py-1.5 rounded text-sm font-medium border transition-colors ${
            value === opt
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

function ItemRow({ item, value, onChange, action }) {
  const result = value !== undefined && value !== '' ? evalItem(item, value) : null

  return (
    <div className="border border-gray-700 rounded-lg p-4 mb-3 bg-gray-900">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-mono text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded shrink-0">
              {item.id}
            </span>
            {item.hardFilter && (
              <span className="text-xs text-red-400 font-medium shrink-0">HARD FILTER</span>
            )}
            <span className="text-sm text-gray-200">{item.label}</span>
          </div>

          {item.note && (
            <p className="text-xs text-gray-500 mb-2 ml-1">{item.note}</p>
          )}

          {item.type === 'yesno' && (
            <YesNoField value={value} onChange={onChange} />
          )}

          {item.type === 'number' && (
            <input
              type="number"
              value={value || ''}
              onChange={e => onChange(e.target.value)}
              className="mt-1 w-40 bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
              step="any"
            />
          )}

          {item.type === 'dropdown' && (
            <div className="flex items-center gap-2 mt-1">
              <select
                value={value || ''}
                onChange={e => onChange(e.target.value)}
                className="bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
              >
                <option value="">Select...</option>
                {item.options.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
              {action}
            </div>
          )}

          {item.type === 'textarea' && (
            <textarea
              value={value || ''}
              onChange={e => onChange(e.target.value)}
              rows={3}
              className="mt-1 w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500 resize-none"
              placeholder="Min 20 characters..."
            />
          )}

          {item.type === 'earningsdate' && (() => {
            const days = value && value !== 'none' ? tradingDaysUntil(value) : null
            const safe = days !== null && days > 5
            const tooClose = days !== null && days <= 5
            return (
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="date"
                    value={value && value !== 'none' ? value : ''}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => onChange(e.target.value || '')}
                    className="bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={() => onChange('none')}
                    className={`px-3 py-1.5 rounded text-sm font-medium border transition-colors ${
                      value === 'none'
                        ? 'bg-green-800 border-green-700 text-white'
                        : 'bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-400'
                    }`}
                  >
                    No upcoming earnings
                  </button>
                </div>
                {safe && (
                  <p className="text-xs text-green-400 bg-green-900/25 px-2 py-1.5 rounded">
                    ✓ {days} trading day{days === 1 ? '' : 's'} away — safe to trade
                  </p>
                )}
                {tooClose && (
                  <p className="text-xs text-red-300 bg-red-900/35 px-2 py-1.5 rounded">
                    ✗ Only {days} trading day{days === 1 ? '' : 's'} until earnings — trade will be blocked
                  </p>
                )}
                {value === 'none' && (
                  <p className="text-xs text-green-400 bg-green-900/25 px-2 py-1.5 rounded">
                    ✓ No upcoming earnings — safe to trade
                  </p>
                )}
              </div>
            )
          })()}
        </div>

        {result && (
          <div className="mt-6 text-xl shrink-0">
            {result.status === 'pass' && <span className="text-green-400">✓</span>}
            {result.status === 'fail' && <span className="text-red-400">✗</span>}
            {result.status === 'warn' && <span className="text-yellow-400">⚠</span>}
          </div>
        )}
      </div>

      {result && result.msg && result.status !== 'pass' && (
        <p className={`mt-2 text-xs rounded px-2 py-1.5 ${
          result.status === 'fail' ? 'bg-red-900/40 text-red-300' : 'bg-yellow-900/40 text-yellow-300'
        }`}>
          {result.status === 'fail' && item.special === 'death_cross'
            ? 'Death Cross active — EMA 50 is below EMA 200. No long trades per strategy rules.'
            : result.status === 'fail' && item.special === 'wick_only'
            ? 'Wick rejection ≠ reclaim. This is a bearish signal, not a bullish one. Skip.'
            : result.msg}
        </p>
      )}
    </div>
  )
}

function CalcRow({ label, value, highlight }) {
  return (
    <div className={`flex justify-between items-center py-1.5 px-3 rounded mb-1 ${
      highlight === 'bad' ? 'bg-red-900/40' : highlight === 'good' ? 'bg-green-900/20' : 'bg-gray-800/60'
    }`}>
      <span className="text-xs text-gray-400">{label}</span>
      <span className={`text-sm font-mono font-medium ${
        highlight === 'bad' ? 'text-red-300' : highlight === 'good' ? 'text-green-300' : 'text-gray-200'
      }`}>
        {value}
      </span>
    </div>
  )
}

const POSITION_SIZES = [
  { value: 5000, label: '$5,000', sub: 'Low confidence' },
  { value: 10000, label: '$10,000', sub: 'Medium confidence' },
  { value: 15000, label: '$15,000', sub: 'High confidence' },
]

function SectionE({ eState, setEState }) {
  const d = useMemo(() => {
    const ps = eState.positionSize || 0
    const ep = parseFloat(eState.entryPrice) || 0
    const sl = parseFloat(eState.stopLoss) || 0

    if (ps <= 0 || ep <= 0 || sl <= 0 || sl >= ep) return null

    const shares = Math.floor(ps / ep)
    const riskPerShare = ep - sl
    const dollarRisk = shares * riskPerShare
    const stopPct = ((ep - sl) / ep) * 100
    const tp = eState.targetPrice ? parseFloat(eState.targetPrice) : null
    const rr = tp !== null ? (tp - ep) / riskPerShare : null

    return { ps, ep, sl, shares, riskPerShare, dollarRisk, stopPct, tp, rr }
  }, [eState])

  const fmt = (n, dec = 2) => n != null ? n.toFixed(dec) : '—'

  return (
    <div>
      {/* Position size selector */}
      <div className="mb-5">
        <label className="block text-xs text-gray-400 mb-2">Position Size</label>
        <div className="grid grid-cols-3 gap-2">
          {POSITION_SIZES.map(({ value, label, sub }) => (
            <button
              key={value}
              type="button"
              onClick={() => setEState(s => ({ ...s, positionSize: value }))}
              className={`py-2.5 px-3 rounded-lg border text-center transition-colors ${
                eState.positionSize === value
                  ? 'bg-blue-700 border-blue-600 text-white'
                  : 'bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-400'
              }`}
            >
              <div className="text-sm font-semibold">{label}</div>
              <div className={`text-xs mt-0.5 ${eState.positionSize === value ? 'text-blue-200' : 'text-gray-500'}`}>{sub}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Price inputs */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        {[
          { key: 'entryPrice', label: 'Entry Price ($)', placeholder: '150.00' },
          { key: 'stopLoss', label: 'Stop Loss ($)', placeholder: '144.00' },
          { key: 'targetPrice', label: 'Target Price ($)', placeholder: '162.00' },
        ].map(({ key, label, placeholder }) => (
          <div key={key}>
            <label className="block text-xs text-gray-400 mb-1">{label}</label>
            <input
              type="number"
              step="any"
              placeholder={placeholder}
              value={eState[key] || ''}
              onChange={e => setEState(s => ({ ...s, [key]: e.target.value }))}
              className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        ))}
      </div>

      {/* Derived numbers */}
      {d ? (
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-2">Derived Numbers</p>
          <CalcRow label="Shares" value={d.shares} highlight={d.shares > 0 ? 'good' : 'bad'} />
          <CalcRow label="Dollar Risk" value={`$${fmt(d.dollarRisk)}`} />
          <CalcRow label="Risk per Share" value={`$${fmt(d.riskPerShare)}`} />
          <CalcRow
            label="Stop Distance %"
            value={`${fmt(d.stopPct)}%`}
            highlight={d.stopPct > 8 ? 'bad' : 'good'}
          />
          {d.rr !== null && (
            <CalcRow
              label="Risk / Reward"
              value={`${fmt(d.rr, 2)}×`}
              highlight={d.rr >= 2 ? 'good' : 'bad'}
            />
          )}

          {d.stopPct > 8 && (
            <p className="text-xs text-red-300 bg-red-900/40 px-3 py-2 rounded mt-3">
              ✗ Stop distance {fmt(d.stopPct)}% exceeds 8% maximum — trade will be blocked.
            </p>
          )}
        </div>
      ) : (
        eState.positionSize && eState.entryPrice && eState.stopLoss &&
        parseFloat(eState.stopLoss) >= parseFloat(eState.entryPrice) ? (
          <p className="text-xs text-red-300 bg-red-900/40 px-3 py-2 rounded">
            Stop loss must be below entry price.
          </p>
        ) : (
          <p className="text-xs text-gray-600 italic">Fill in position size, entry, and stop to see derived numbers.</p>
        )
      )}
    </div>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────

const STEPS = ['start', 'C', 'D', 'E', 'confirm']

export default function PreTradeChecklist({ onClose, onSaved }) {
  const { regime, isToday } = useRegime()
  const [step, setStep] = useState(0)
  const [selectedStock, setSelectedStock] = useState(null) // { id, ticker, grade, ... }
  const [analyzedStocks, setAnalyzedStocks] = useState([])
  const [direction, setDirection] = useState('Long')
  const [answers, setAnswers] = useState({})
  const [eState, setEState] = useState({})
  const [riskContext, setRiskContext] = useState(null)
  const [showCandleRef, setShowCandleRef] = useState(false)
  const [overrideMode, setOverrideMode] = useState(false)
  const [overrideJustification, setOverrideJustification] = useState('')
  const [strategy, setStrategy] = useState('EMA Pullback')
  const [saving, setSaving] = useState(false)
  const [confirmFields, setConfirmFields] = useState({
    entry_date: new Date().toISOString().split('T')[0],
    exit_date: '',
    exit_price: '',
    followed_plan: true,
    notes: '',
  })

  useEffect(() => {
    fetch('/api/risk-context').then(r => r.json()).then(setRiskContext).catch(() => {})
    fetch('/api/analyzed-stocks').then(r => r.json()).then(setAnalyzedStocks).catch(() => {})
  }, [])

  const setAnswer = (id, val) => setAnswers(a => ({ ...a, [id]: val }))
  const currentSection = STEPS[step]

  const derived = useMemo(() => {
    const ps = eState.positionSize || 0
    const ep = parseFloat(eState.entryPrice) || 0
    const sl = parseFloat(eState.stopLoss) || 0

    if (ps <= 0 || ep <= 0 || sl <= 0 || sl >= ep) return null

    const shares = Math.floor(ps / ep)
    const riskPerShare = ep - sl
    const dollarRisk = shares * riskPerShare
    const stopPct = ((ep - sl) / ep) * 100
    const tp = eState.targetPrice ? parseFloat(eState.targetPrice) : null
    const rr = tp !== null ? (tp - ep) / riskPerShare : null

    return { positionSize: ps, entryPrice: ep, stopLoss: sl, shares, riskPerShare, dollarRisk, stopPct, tp, rr }
  }, [eState])

  const score = useMemo(() => {
    if (currentSection !== 'confirm') return null
    return computeScore(answers, derived, riskContext)
  }, [currentSection, answers, derived, riskContext])

  const isSectionComplete = sid => {
    if (sid === 'E') return derived !== null
    const sec = ALL_SECTIONS.find(s => s.id === sid)
    if (!sec) return true
    return sec.items.every(item => {
      const v = answers[item.id]
      return v !== undefined && v !== ''
    })
  }

  const canAdvance = () => {
    if (step === 0) return selectedStock !== null
    return isSectionComplete(currentSection)
  }

  const handleNext = () => {
    setStep(s => s + 1)
  }

  const buildBody = (goNoGo, overrideUsed, overrideJust, noteOverride) => ({
    ticker: selectedStock?.ticker || '',
    direction,
    strategy,
    entry_date: confirmFields.entry_date,
    exit_date: confirmFields.exit_date || null,
    entry_price: derived?.entryPrice || 0,
    exit_price: confirmFields.exit_price ? parseFloat(confirmFields.exit_price) : null,
    stop_loss: derived?.stopLoss || 0,
    target_price: derived?.tp || null,
    position_size: derived?.shares || 0,
    trade_stage: 'live',
    checklist_data: JSON.stringify({ ...answers, eState }),
    checklist_score: score?.total_passed ?? null,
    checklist_tier: score?.setup_tier ?? null,
    go_no_go: goNoGo,
    override_used: overrideUsed,
    override_justification: overrideJust || null,
    trade_grade: selectedStock?.grade || null,
    followed_plan: confirmFields.followed_plan,
    notes: noteOverride || confirmFields.notes || null,
  })

  const handleSkip = async () => {
    setSaving(true)
    try {
      const failIds = (score?.hard_filters_failed || []).map(f => f.id).join(', ')
      const body = {
        ...buildBody('SKIPPED', false, null, `Skipped. Failing filters: ${failIds}`),
        position_size: 0,
        exit_date: null,
        exit_price: null,
      }
      const res = await fetch('/api/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) onSaved()
    } catch (e) { console.error(e) }
    setSaving(false)
  }

  const handleConfirm = async () => {
    if (!confirmFields.entry_date) return
    setSaving(true)
    try {
      const body = buildBody(overrideMode ? 'OVERRIDDEN' : 'GO', overrideMode, overrideJustification, null)
      const res = await fetch('/api/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.ok) onSaved()
    } catch (e) { console.error(e) }
    setSaving(false)
  }

  const progressPct = Math.round((step / (STEPS.length - 1)) * 100)

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-40 p-4">
      {showCandleRef && <SignalCandlePopup onClose={() => setShowCandleRef(false)} />}

      <div className="bg-gray-950 border border-gray-700 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="border-b border-gray-700 px-6 py-4 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-lg font-bold text-gray-100">Pre-Trade Checklist</h1>
              {selectedStock && (
                <p className="text-sm text-blue-400 font-mono">
                  {selectedStock.ticker} · {direction}
                </p>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-200 text-2xl leading-none w-8 h-8 flex items-center justify-center"
            >
              ×
            </button>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-1.5">
            <div
              className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-xs text-gray-600 mt-1">
            Step {step + 1} of {STEPS.length}
            {['A','B','C','D','E'].includes(currentSection) && <span> — Section {currentSection}</span>}
          </p>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">

          {/* Step 0 — Ticker + Direction */}
          {step === 0 && (
            <div>
              <h2 className="text-base font-semibold text-gray-200 mb-4">New Trade Setup</h2>

              {/* Regime status banner */}
              {!isToday || !regime ? (
                <div className="bg-orange-900/30 border border-orange-700 rounded-lg px-4 py-3 mb-5">
                  <p className="text-xs font-semibold text-orange-300">⚠ Regime not confirmed today</p>
                  <p className="text-xs text-orange-400 mt-0.5">Use the Confirm Regime button before trading to ensure market conditions are safe.</p>
                </div>
              ) : regime.regime === 'BLOCKED' ? (
                <div className="bg-red-900/30 border border-red-800 rounded-lg px-4 py-3 mb-5">
                  <p className="text-xs font-semibold text-red-300">✗ Market Regime: BLOCKED</p>
                  <p className="text-xs text-red-400 mt-0.5">No new long trades per strategy rules. You may still continue to log a paper trade or override.</p>
                </div>
              ) : regime.regime === 'CAUTION' ? (
                <div className="bg-yellow-900/25 border border-yellow-800 rounded-lg px-4 py-3 mb-5">
                  <p className="text-xs font-semibold text-yellow-300">⚠ Market Regime: CAUTION</p>
                  <p className="text-xs text-yellow-500 mt-0.5">Prefer the $5k position size today. VIX {parseFloat(regime.vix).toFixed(1)}.</p>
                </div>
              ) : (
                <div className="bg-green-900/20 border border-green-800 rounded-lg px-4 py-3 mb-5">
                  <p className="text-xs font-semibold text-green-300">✓ Market Regime: Normal — VIX {parseFloat(regime.vix).toFixed(1)}</p>
                  <p className="text-xs text-green-600 mt-0.5">All market conditions confirmed. Trade at full size.</p>
                </div>
              )}

              <div className="mb-5">
                <label className="block text-sm text-gray-400 mb-2">Direction</label>
                <div className="flex gap-3">
                  {['Long', 'Short'].map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDirection(d)}
                      className={`px-5 py-2 rounded text-sm font-medium border transition-colors ${
                        direction === d
                          ? 'bg-green-800 border-green-700 text-white'
                          : 'bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-400'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-2">Select Analyzed Stock</label>
                {analyzedStocks.length === 0 ? (
                  <div className="bg-gray-800/60 border border-gray-700 rounded-lg px-4 py-5 text-center">
                    <p className="text-gray-400 text-sm">No analyzed stocks available.</p>
                    <p className="text-gray-500 text-xs mt-1">Go to <span className="text-blue-400">Stock Analysis</span> tab and analyze a stock first.</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {analyzedStocks.map(s => {
                      const isSelected = selectedStock?.id === s.id
                      const gradeColor = s.grade === 'A' ? 'text-green-400 border-green-700 bg-green-900/30'
                        : s.grade === 'B' ? 'text-blue-400 border-blue-700 bg-blue-900/30'
                        : s.grade === 'C' ? 'text-yellow-400 border-yellow-700 bg-yellow-900/30'
                        : 'text-red-400 border-red-800 bg-red-900/30'
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => setSelectedStock(s)}
                          className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border text-left transition-colors ${
                            isSelected
                              ? 'bg-blue-900/30 border-blue-600'
                              : 'bg-gray-800/60 border-gray-700 hover:border-gray-500'
                          }`}
                        >
                          <div>
                            <span className="font-mono font-bold text-white text-base">{s.ticker}</span>
                            <span className="text-gray-500 text-xs ml-2">{s.date_analyzed}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-gray-400 text-xs font-mono">{s.score}/{s.total_criteria}</span>
                            {s.grade && (
                              <span className={`text-xs font-bold px-2 py-0.5 rounded border ${gradeColor}`}>{s.grade}</span>
                            )}
                            {isSelected && <span className="text-blue-400 text-sm">✓</span>}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sections B, C */}
          {['B', 'C'].includes(currentSection) && (() => {
            const sec = ALL_SECTIONS.find(s => s.id === currentSection)
            return (
              <div>
                <div className="mb-4">
                  <span className="text-xs font-mono text-blue-400 bg-blue-900/30 px-2 py-0.5 rounded">Section {sec.id}</span>
                  <h2 className="text-base font-semibold text-gray-200 mt-1.5">{sec.title}</h2>
                  <p className="text-xs text-gray-500">{sec.subtitle}</p>
                </div>
                {sec.items.map(item => (
                  <ItemRow key={item.id} item={item} value={answers[item.id]} onChange={v => setAnswer(item.id, v)} />
                ))}
              </div>
            )
          })()}

          {/* Section D — with signal candle reference button inside D1 */}
          {currentSection === 'D' && (() => {
            const sec = SECTION_D
            const refBtn = (
              <button
                type="button"
                onClick={() => setShowCandleRef(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 bg-gray-700 hover:bg-gray-600 border border-gray-500 hover:border-gray-400 text-gray-300 hover:text-white rounded text-xs font-medium transition-colors shrink-0"
              >
                <span>ℹ</span> Reference
              </button>
            )
            return (
              <div>
                <div className="mb-4">
                  <span className="text-xs font-mono text-blue-400 bg-blue-900/30 px-2 py-0.5 rounded">Section D</span>
                  <h2 className="text-base font-semibold text-gray-200 mt-1.5">{sec.title}</h2>
                  <p className="text-xs text-gray-500">{sec.subtitle}</p>
                </div>

                {/* Strategy selector */}
                <div className="mb-4 p-3 bg-gray-800/60 border border-gray-700 rounded-lg">
                  <label className="block text-xs font-medium text-gray-400 mb-1.5">Trading Strategy</label>
                  <select
                    value={strategy}
                    onChange={e => setStrategy(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-600 text-gray-200 text-sm rounded px-3 py-1.5 focus:outline-none focus:border-blue-500"
                  >
                    <option value="EMA Pullback">EMA Pullback</option>
                    <option value="Breakout">Breakout</option>
                    <option value="Gap Fill">Gap Fill</option>
                    <option value="VWAP Reclaim">VWAP Reclaim</option>
                    <option value="Support Bounce">Support Bounce</option>
                    <option value="Custom">Custom</option>
                  </select>
                </div>

                {sec.items.map(item => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    value={answers[item.id]}
                    onChange={v => setAnswer(item.id, v)}
                    action={item.id === 'D1' ? refBtn : undefined}
                  />
                ))}
              </div>
            )
          })()}

          {/* Section E */}
          {currentSection === 'E' && (
            <div>
              <div className="mb-4">
                <span className="text-xs font-mono text-blue-400 bg-blue-900/30 px-2 py-0.5 rounded">Section E</span>
                <h2 className="text-base font-semibold text-gray-200 mt-1.5">Risk & Position Sizing</h2>
                <p className="text-xs text-gray-500">Risk must be fully defined before entry. No trade without numbers.</p>
              </div>
              <SectionE eState={eState} setEState={setEState} />
            </div>
          )}

          {/* Confirm — merged score + trade form */}
          {currentSection === 'confirm' && (
            <div>
              {/* Score banner */}
              {score && (
                <div className={`flex items-center justify-between rounded-lg px-4 py-3 mb-4 border ${
                  score.go_no_go === 'GO' ? 'bg-green-900/30 border-green-800' : 'bg-red-900/30 border-red-800'
                }`}>
                  <div className="flex items-center gap-3">
                    <span className={`text-2xl font-bold font-mono ${score.go_no_go === 'GO' ? 'text-green-400' : 'text-red-400'}`}>
                      {score.total_passed}<span className="text-gray-600 text-lg">/{score.total_items}</span>
                    </span>
                    {score.setup_tier !== 'blocked' && (
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                        score.setup_tier === 'A' ? 'bg-green-900/60 text-green-400' :
                        score.setup_tier === 'B' ? 'bg-blue-900/60 text-blue-400' : 'bg-yellow-900/60 text-yellow-400'
                      }`}>Tier {score.setup_tier}</span>
                    )}
                  </div>
                  <span className={`text-sm font-bold tracking-wide px-3 py-1 rounded-full ${
                    score.go_no_go === 'GO' ? 'bg-green-700 text-white' : 'bg-red-800 text-white'
                  }`}>{score.go_no_go}</span>
                </div>
              )}

              {/* Failing hard filters */}
              {score && score.hard_filters_failed.length > 0 && (
                <div className="mb-4 space-y-1.5">
                  <p className="text-xs text-red-400 font-semibold uppercase tracking-wider">
                    Failing Hard Filters ({score.hard_filters_failed.length})
                  </p>
                  {score.hard_filters_failed.map((f, i) => (
                    <div key={i} className="flex items-start gap-2 bg-red-900/25 border border-red-900 rounded px-3 py-2">
                      <span className="text-red-400 text-xs font-mono font-bold shrink-0 mt-0.5">{f.id}</span>
                      <span className="text-red-300 text-xs">{f.msg}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* BLOCKED actions */}
              {score?.go_no_go === 'BLOCKED' && !overrideMode && (
                <div className="space-y-2 mb-4">
                  <button
                    onClick={handleSkip}
                    disabled={saving}
                    className="w-full py-2.5 bg-gray-700 hover:bg-gray-600 disabled:opacity-50 text-white rounded-lg text-sm font-semibold transition-colors"
                  >
                    {saving ? 'Saving...' : 'Skip This Trade (log as Skipped)'}
                  </button>
                  <button
                    onClick={() => setOverrideMode(true)}
                    className="w-full py-2.5 bg-yellow-900 hover:bg-yellow-800 border border-yellow-700 text-yellow-200 rounded-lg text-sm transition-colors"
                  >
                    Override Rules (requires written justification ≥ 100 chars)
                  </button>
                </div>
              )}

              {/* Override justification */}
              {overrideMode && (
                <div className="mb-4">
                  <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg px-3 py-2 mb-3">
                    <p className="text-xs text-yellow-300 font-medium">Override Mode Active</p>
                    <p className="text-xs text-yellow-400 mt-0.5">This trade will be flagged in analytics. Override rate target: &lt; 5% of trades.</p>
                  </div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Justification — {overrideJustification.length} / 100 characters minimum
                  </label>
                  <textarea
                    value={overrideJustification}
                    onChange={e => setOverrideJustification(e.target.value)}
                    rows={3}
                    className="w-full bg-gray-800 border border-yellow-700 rounded px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-yellow-500 resize-none mb-2"
                    placeholder="Explain in detail why you are overriding the rules..."
                  />
                  <button
                    onClick={() => { setOverrideMode(false); setOverrideJustification('') }}
                    className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
                  >
                    ← Cancel override
                  </button>
                </div>
              )}

              {/* Trade details form — shown for GO or override */}
              {(score?.go_no_go === 'GO' || overrideMode) && (
                <div>
                  <div className="bg-gray-900 border border-gray-700 rounded-lg p-4 mb-4">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                      {[
                        ['Ticker', selectedStock?.ticker || '—'],
                        ['Direction', direction],
                        ['Position Size', derived ? `$${derived.positionSize.toLocaleString()}` : '—'],
                        ['Entry Price', derived ? `$${derived.entryPrice.toFixed(2)}` : '—'],
                        ['Stop Loss', derived ? `$${derived.stopLoss.toFixed(2)}` : '—'],
                        ['Shares', derived ? derived.shares : '—'],
                        ['Target Price', derived?.tp ? `$${derived.tp.toFixed(2)}` : '—'],
                      ].map(([k, v]) => (
                        <div key={k} className="flex gap-1">
                          <span className="text-gray-500 shrink-0">{k}:</span>
                          <span className="text-gray-200 font-medium">{v}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-400 mb-1">Entry Date *</label>
                        <input
                          type="date"
                          value={confirmFields.entry_date}
                          onChange={e => setConfirmFields(f => ({ ...f, entry_date: e.target.value }))}
                          className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-400 mb-1">Exit Date (if closed)</label>
                        <input
                          type="date"
                          value={confirmFields.exit_date}
                          onChange={e => setConfirmFields(f => ({ ...f, exit_date: e.target.value }))}
                          className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-400 mb-1">Exit Price (if closed)</label>
                        <input
                          type="number"
                          step="any"
                          value={confirmFields.exit_price}
                          onChange={e => setConfirmFields(f => ({ ...f, exit_price: e.target.value }))}
                          className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-gray-400 mb-1">Notes</label>
                      <textarea
                        value={confirmFields.notes}
                        onChange={e => setConfirmFields(f => ({ ...f, notes: e.target.value }))}
                        rows={3}
                        className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500 resize-none"
                        placeholder="Execution notes, observations..."
                      />
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={confirmFields.followed_plan}
                        onChange={e => setConfirmFields(f => ({ ...f, followed_plan: e.target.checked }))}
                        className="w-4 h-4 rounded border-gray-600 accent-blue-500"
                      />
                      <span className="text-sm text-gray-300">I followed the plan on this trade</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-700 px-6 py-4 flex items-center justify-between shrink-0">
          <button
            onClick={() => step > 0 ? setStep(s => s - 1) : onClose()}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded text-sm transition-colors"
          >
            {step === 0 ? 'Cancel' : '← Back'}
          </button>

          {currentSection !== 'confirm' && (
            <button
              onClick={handleNext}
              disabled={!canAdvance()}
              className="px-6 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors"
            >
              Next →
            </button>
          )}

          {currentSection === 'confirm' && score?.go_no_go === 'GO' && (
            <button
              onClick={handleConfirm}
              disabled={saving || !confirmFields.entry_date}
              className="px-6 py-2 bg-green-700 hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors"
            >
              {saving ? 'Saving...' : 'Log Trade ✓'}
            </button>
          )}

          {currentSection === 'confirm' && overrideMode && (
            <button
              onClick={handleConfirm}
              disabled={saving || !confirmFields.entry_date || overrideJustification.trim().length < 100}
              className="px-6 py-2 bg-yellow-700 hover:bg-yellow-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors"
            >
              {saving ? 'Saving...' : 'Log with Override ✓'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
