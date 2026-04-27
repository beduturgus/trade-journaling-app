import { useState, useMemo } from 'react'

// ─── IBD criteria ─────────────────────────────────────────────────────────────

const CRITERIA = [
  { id: 'composite_rating',         label: 'Composite Rating',                        type: 'number',   threshold: '95 or higher',       pass: v => parseFloat(v) >= 95 },
  { id: 'eps_rating',               label: 'EPS Rating',                              type: 'number',   threshold: '90 or higher',       pass: v => parseFloat(v) >= 90 },
  { id: 'eps_change_pct',           label: 'EPS % Change Last Quarter',               type: 'number',   threshold: '25% or higher',      pass: v => parseFloat(v) >= 25 },
  { id: 'avg_eps_growth',           label: 'Last 3 Quarters Average EPS Growth',      type: 'number',   threshold: '35% or higher',      pass: v => parseFloat(v) >= 35 },
  { id: 'eps_acceleration_quarters',label: 'Quarters Of EPS Acceleration',            type: 'number',   threshold: '1 or more',          pass: v => parseFloat(v) >= 1 },
  { id: 'sales_growth_pct',         label: 'Sales Growth Last Quarter',               type: 'number',   threshold: '20% or higher',      pass: v => parseFloat(v) >= 20 },
  { id: 'roe',                      label: 'Return On Equity (ROE)',                   type: 'number',   threshold: '17% or higher',      pass: v => parseFloat(v) >= 17 },
  { id: 'smr_rating',               label: 'SMR Rating (sales, margins, ROE)',         type: 'dropdown', threshold: 'A or B',             pass: v => ['A', 'B'].includes(v), options: ['A', 'B', 'C', 'D', 'E'] },
  { id: 'top_rated_in_group',       label: 'Among Top-Rated Stocks In Group',          type: 'yesno',    threshold: 'Yes',                pass: v => v === 'yes' },
  { id: 'industry_group_rank',      label: 'Industry Group Rank (out of 197)',         type: 'number',   threshold: 'Top 40 among 197',   pass: v => parseFloat(v) >= 1 && parseFloat(v) <= 40 },
  { id: 'fund_ownership_quarters',  label: 'Quarters Of Increasing Fund Ownership',   type: 'number',   threshold: '1 or more',          pass: v => parseFloat(v) >= 1 },
  { id: 'acc_dist_rating',          label: 'Accumulation / Distribution Rating',       type: 'dropdown', threshold: 'A, B or C',          pass: v => ['A', 'B', 'C'].includes(v), options: ['A', 'B', 'C', 'D', 'E'] },
  { id: 'rs_rating',                label: 'Relative Strength Rating',                 type: 'number',   threshold: '75 or higher',       pass: v => parseFloat(v) >= 75 },
  { id: 'share_price',              label: 'Current Share Price ($)',                  type: 'number',   threshold: '$15 or higher',      pass: v => parseFloat(v) >= 15 },
  { id: 'avg_daily_volume',         label: 'Average Daily Volume (shares)',            type: 'number',   threshold: '400,000 or more',    pass: v => parseFloat(v) >= 400000 },
]

// ─── Fiscal sections ──────────────────────────────────────────────────────────

function fmtCurrency(val) {
  const n = parseFloat(val)
  if (isNaN(n)) return '—'
  const abs = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(1)}M`
  return `${sign}$${abs.toLocaleString()}`
}

const FISCAL_SECTIONS = [
  {
    id: 'moat',
    title: 'Economic Moat Check',
    inputs: [
      { key: 'roic_current', label: 'ROIC — Current Year (%)',  placeholder: '18.5' },
      { key: 'roic_1y',      label: 'ROIC — 1 Year Ago (%)',    placeholder: '16.2' },
      { key: 'roic_2y',      label: 'ROIC — 2 Years Ago (%)',   placeholder: '14.8' },
    ],
    conditions: [
      { label: 'ROIC > 15%',                             threshold: '> 15%',      requires: ['roic_current'],                     check: v => parseFloat(v.roic_current) > 15,
        displayValue: v => `${parseFloat(v.roic_current).toFixed(1)}%` },
      { label: 'ROIC trend flat or rising over 3 years', threshold: 'flat or ↑',  requires: ['roic_current','roic_1y','roic_2y'], check: v => { const c=parseFloat(v.roic_current), o=parseFloat(v.roic_2y); return !isNaN(c)&&!isNaN(o)&&c>=o },
        displayValue: v => `${parseFloat(v.roic_2y).toFixed(1)}% → ${parseFloat(v.roic_current).toFixed(1)}%` },
    ],
    info: {
      title: 'Economic Moat Check — ROIC',
      body: 'Return on Invested Capital measures how efficiently a company turns every euro of capital — from both shareholders and lenders — into profit. A high and consistent ROIC (above 15%) indicates the business has a genuine competitive advantage, meaning competitors cannot easily replicate what it does and erode its returns.\n\nWhen ROIC consistently exceeds the company\'s cost of capital (~8–10%), it is creating real value — not just generating accounting profit on paper.',
      formula: [
        { text: 'ROIC = NOPAT / Invested Capital', kind: 'main' },
        { text: 'Where:', kind: 'label' },
        { text: 'NOPAT = Operating Profit × (1 – Tax Rate)', kind: 'sub' },
        { text: "Invested Capital = Shareholders' Equity + Total Debt – Excess Cash", kind: 'sub' },
        { text: 'Excess Cash = (Cash & Equivalents + Short-term Investments) – (2% × Revenue)', kind: 'sub' },
      ],
    },
  },
  {
    id: 'cash',
    title: 'Cash Quality Check',
    inputs: [
      { key: 'fcf',        label: 'Free Cash Flow ($)',  placeholder: '2400000000' },
      { key: 'net_income', label: 'Net Income ($)',       placeholder: '3000000000' },
    ],
    conditions: [
      { label: 'FCF is positive',         threshold: '> 0',    requires: ['fcf'],              check: v => parseFloat(v.fcf) > 0,
        displayValue: v => fmtCurrency(v.fcf) },
      { label: 'FCF > 80% of Net Income', threshold: '> 80%',  requires: ['fcf','net_income'], check: v => { const f=parseFloat(v.fcf), ni=parseFloat(v.net_income); return !isNaN(f)&&!isNaN(ni)&&ni>0&&f>0.8*ni },
        displayValue: v => { const f=parseFloat(v.fcf), ni=parseFloat(v.net_income); return (!isNaN(f)&&!isNaN(ni)&&ni!==0) ? `${((f/ni)*100).toFixed(1)}% of NI` : '—' } },
    ],
    info: {
      title: 'Cash Quality Check — FCF',
      body: 'A business that consistently reports profits but never generates cash is either in serious trouble or aggressively investing in growth. You need to distinguish between the two before investing.\n\nNegative FCF without a clear growth reinvestment story is a hard warning sign regardless of what net income shows.',
    },
  },
  {
    id: 'debt',
    title: 'Debt / Equity Check',
    inputs: [
      { key: 'debt_equity', label: 'Debt / Equity Ratio', placeholder: '0.42' },
    ],
    conditions: [
      { label: 'Debt / Equity < 1.0x', threshold: '< 1.0x', requires: ['debt_equity'], check: v => parseFloat(v.debt_equity) < 1,
        displayValue: v => `${parseFloat(v.debt_equity).toFixed(2)}x` },
    ],
    info: {
      title: 'Debt / Equity Ratio',
      body: 'The Debt-to-Equity ratio measures how much a company relies on borrowed money versus shareholder capital to finance itself. A ratio below 1.0x means the company is funded more by its own equity than debt, indicating financial stability and lower risk.\n\nCompanies with high debt are vulnerable in downturns — revenues can fall but debt obligations don\'t, which can turn a profitable business into a struggling one very quickly.',
      table: {
        headers: ['D/E Ratio', 'Interpretation'],
        rows: [
          ['< 0.5x',      'Conservative — very low financial risk'],
          ['0.5x – 1.0x', 'Acceptable — manageable debt load'],
          ['1.0x – 2.0x', 'Elevated — monitor closely, less room for error'],
          ['> 2.0x',      'High risk — vulnerable to downturns and rising interest rates'],
        ],
      },
    },
  },
]

// ─── EPS Quality logic ────────────────────────────────────────────────────────

const pf = v => { const n = parseFloat(v); return isNaN(n) ? null : n }

function calcEpsGrowth(cur, prior) {
  if (cur === null || prior === null) return null
  if (prior === 0) return null
  if (prior < 0 && cur >= 0) return 'turnaround'
  if (prior < 0 && cur < 0)  return 'both-negative'
  return (cur - prior) / prior * 100
}

function calcShrChange(cur, prior) {
  if (cur === null || prior === null) return null
  if (prior === 0) return null
  return (cur - prior) / prior * 100
}

function calcRCR(revGrowth, epsGrowth) {
  if (revGrowth === null || revGrowth === 'turnaround' || revGrowth === 'both-negative' || typeof revGrowth !== 'number') return null
  if (epsGrowth === null || epsGrowth === 'turnaround' || epsGrowth === 'both-negative' || epsGrowth <= 0) return null
  return revGrowth / epsGrowth
}

function autoGrade(score, total) {
  const pct = score / total
  if (pct >= 0.94) return 'A'
  if (pct >= 0.81) return 'B'
  if (pct >= 0.69) return 'C'
  return 'D'
}

function allFiscalInputsFilled(fiscalValues) {
  return FISCAL_SECTIONS.every(sec => sec.inputs.every(inp => {
    const v = fiscalValues[inp.key]; return v !== undefined && v !== ''
  }))
}

// ─── EPS UI sub-components ────────────────────────────────────────────────────

function GrowthChip({ value, type, label }) {
  if (value == null) return (
    <span className="mt-1.5 block text-[10px] text-gray-600 bg-gray-800 border border-gray-700 rounded px-2 py-0.5">{label}: —</span>
  )
  if (value === 'turnaround') return (
    <span className="mt-1.5 block text-[10px] font-semibold bg-yellow-900/40 text-yellow-400 border border-yellow-800 rounded px-2 py-0.5">{label}: Turnaround</span>
  )
  if (value === 'both-negative') return (
    <span className="mt-1.5 block text-[10px] font-semibold bg-yellow-900/40 text-yellow-400 border border-yellow-800 rounded px-2 py-0.5">{label}: Both in loss</span>
  )
  const sign = value >= 0 ? '+' : ''
  const cls = type === 'eps'
    ? (value >= 25 ? 'bg-green-900/40 text-green-400 border-green-800' : value >= 0 ? 'bg-yellow-900/40 text-yellow-400 border-yellow-800' : 'bg-red-900/40 text-red-400 border-red-800')
    : type === 'rev'
    ? (value >= 20 ? 'bg-green-900/40 text-green-400 border-green-800' : value >= 5  ? 'bg-yellow-900/40 text-yellow-400 border-yellow-800' : 'bg-red-900/40 text-red-400 border-red-800')
    : type === 'revaccel'
    ? (value >= 5  ? 'bg-green-900/40 text-green-400 border-green-800' : value >= -5 ? 'bg-yellow-900/40 text-yellow-400 border-yellow-800' : 'bg-red-900/40 text-red-400 border-red-800')
    : (value > -2  ? 'bg-green-900/40 text-green-400 border-green-800' : value >= -5 ? 'bg-yellow-900/40 text-yellow-400 border-yellow-800' : 'bg-red-900/40 text-red-400 border-red-800')
  const unit = type === 'revaccel' ? 'pp' : '%'
  return (
    <span className={`mt-1.5 block text-[10px] font-semibold border rounded px-2 py-0.5 ${cls}`}>
      {label}: {sign}{value.toFixed(1)}{unit}
    </span>
  )
}

function RcrCell({ rcr, eg }) {
  // Data present but ratio is undefined (flat, declining, or special EPS)
  if (eg === 'turnaround' || eg === 'both-negative' || (typeof eg === 'number' && eg <= 0)) return (
    <span className="mt-1.5 block text-[10px] font-semibold bg-yellow-900/40 text-yellow-400 border border-yellow-800 rounded px-2 py-0.5 text-center">N/A</span>
  )
  // No data entered yet
  if (rcr === null) return (
    <span className="mt-1.5 block text-[10px] text-gray-600 bg-gray-800 border border-gray-700 rounded px-2 py-0.5 text-center">—</span>
  )
  const cls = rcr >= 0.75
    ? 'bg-green-900/40 text-green-400 border-green-800'
    : rcr >= 0.25
    ? 'bg-yellow-900/40 text-yellow-400 border-yellow-800'
    : 'bg-red-900/40 text-red-400 border-red-800'
  return (
    <span className={`mt-1.5 block text-[10px] font-semibold border rounded px-2 py-0.5 text-center ${cls}`}>
      {rcr.toFixed(2)}
    </span>
  )
}

// ─── Shared UI sub-components ─────────────────────────────────────────────────

function YesNo({ value, onChange }) {
  return (
    <div className="flex gap-2 mt-1.5">
      {['yes', 'no'].map(opt => (
        <button key={opt} type="button" onClick={() => onChange(opt)}
          className={`px-4 py-1.5 rounded text-sm font-medium border transition-colors ${
            value === opt
              ? opt === 'yes' ? 'bg-green-700 border-green-600 text-white' : 'bg-red-800 border-red-700 text-white'
              : 'bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-400'
          }`}>
          {opt === 'yes' ? 'Yes' : 'No'}
        </button>
      ))}
    </div>
  )
}

function ConditionRow({ label, passed, ready }) {
  if (!ready) return null
  return (
    <div className={`flex items-center justify-between text-xs px-2.5 py-1.5 rounded mt-1.5 ${passed ? 'bg-green-900/25 text-green-300' : 'bg-red-900/25 text-red-300'}`}>
      <span>{label}</span>
      <span className="text-base">{passed ? '✓' : '✗'}</span>
    </div>
  )
}

function InfoPopup({ section, onClose }) {
  const { info } = section
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 border border-gray-600 rounded-xl w-full max-w-lg shadow-2xl max-h-[85vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700 shrink-0">
          <h3 className="text-sm font-semibold text-gray-100">{info.title}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-200 text-xl leading-none w-7 h-7 flex items-center justify-center">×</button>
        </div>
        <div className="px-5 py-4 overflow-y-auto space-y-4">
          <div className="space-y-3">
            {info.body.split('\n\n').map((para, i) => (
              <p key={i} className="text-sm text-gray-300 leading-relaxed">{para}</p>
            ))}
          </div>
          {info.formula && (
            <div className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-3 space-y-1.5">
              {info.formula.map((item, i) =>
                item.kind === 'main'  ? <p key={i} className="font-mono text-xs font-bold text-blue-300">{item.text}</p>
                : item.kind === 'label' ? <p key={i} className="text-xs text-gray-400 pt-1">{item.text}</p>
                : <p key={i} className="font-mono text-xs font-semibold text-gray-200">{item.text}</p>
              )}
            </div>
          )}
          {info.table && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">How to interpret D/E</p>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr>{info.table.headers.map(h => <th key={h} className="text-left text-xs font-semibold text-gray-400 pb-2 border-b border-gray-700 pr-4">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {info.table.rows.map(([ratio, interp], i) => (
                    <tr key={i} className="border-b border-gray-800">
                      <td className="py-2 pr-4 font-mono text-xs text-gray-300 whitespace-nowrap">{ratio}</td>
                      <td className="py-2 text-xs text-gray-400">{interp}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── EPS step component ───────────────────────────────────────────────────────

const EPS_INPUT_CLS = 'w-full bg-gray-800 border border-gray-600 rounded px-2 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-blue-500 placeholder-gray-600'

function EpsPeriodRow({ label, tag, note, data, onChange, revGrowthChip, epsGrowthChip, shrChangeChip, rcr, eg, hideChips, required }) {
  const tagCls = tag === 'primary'
    ? 'bg-green-900/50 text-green-400 border border-green-800'
    : tag === 'required'
    ? 'bg-yellow-900/50 text-yellow-400 border border-yellow-800'
    : 'bg-gray-700 text-gray-500 border border-gray-600'
  return (
    <div className="grid gap-2 items-start py-3 border-b border-gray-800 last:border-0"
         style={{ gridTemplateColumns: '100px 1fr 1fr 1fr 64px' }}>
      {/* Label */}
      <div className="pt-0.5">
        <div className="text-xs font-bold text-gray-200 mb-1">{label}</div>
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide ${tagCls}`}>
          {tag === 'primary' ? 'Primary' : tag === 'required' ? 'Required' : 'Optional'}
        </span>
        {note && <div className="text-[9px] text-gray-600 mt-1 leading-tight">{note}</div>}
      </div>
      {/* Total Revenue (raw) */}
      <div>
        <input type="number" step="any" placeholder="e.g. 2400000000"
               value={data.rev} onChange={e => onChange('rev', e.target.value)}
               className={EPS_INPUT_CLS + (required && !data.rev ? ' border-yellow-700' : '')} />
        {!hideChips && <GrowthChip value={revGrowthChip} type="rev" label="Rev Δ" />}
      </div>
      {/* Diluted EPS (raw) */}
      <div>
        <input type="number" step="any" placeholder="e.g. 5.60"
               value={data.eps} onChange={e => onChange('eps', e.target.value)}
               className={EPS_INPUT_CLS + (required && !data.eps ? ' border-yellow-700' : '')} />
        {!hideChips && <GrowthChip value={epsGrowthChip} type="eps" label="EPS Δ" />}
      </div>
      {/* Diluted Shares */}
      <div>
        <input type="number" step="any" placeholder="e.g. 940"
               value={data.shares} onChange={e => onChange('shares', e.target.value)}
               className={EPS_INPUT_CLS} />
        {!hideChips && <GrowthChip value={shrChangeChip} type="shares" label="Shr Δ" />}
      </div>
      {/* RCR */}
      <div className="pt-0.5">
        {!hideChips
          ? <RcrCell rcr={rcr} eg={eg} />
          : <span className="mt-1.5 block text-[10px] text-gray-600 bg-gray-800 border border-gray-700 rounded px-2 py-0.5 text-center">—</span>
        }
      </div>
    </div>
  )
}

const EPS_REF_ROWS = [
  {
    metric: 'Total Revenue',
    thresholds: [
      { label: '≥ 20%',  cls: 'bg-green-900/40 text-green-400 border-green-800' },
      { label: '5–19%',  cls: 'bg-yellow-900/40 text-yellow-400 border-yellow-800' },
      { label: '< 5%',   cls: 'bg-red-900/40 text-red-400 border-red-800' },
    ],
    desc: 'Enter the raw revenue figure for each period. The Rev Δ chip computes YoY growth % automatically.',
  },
  {
    metric: 'Diluted EPS',
    thresholds: [
      { label: '≥ 25%',  cls: 'bg-green-900/40 text-green-400 border-green-800' },
      { label: '0–24%',  cls: 'bg-yellow-900/40 text-yellow-400 border-yellow-800' },
      { label: '< 0%',   cls: 'bg-red-900/40 text-red-400 border-red-800' },
    ],
    desc: 'Enter diluted EPS for each period. The EPS Δ chip computes YoY growth % automatically.',
  },
  {
    metric: 'Diluted Shares',
    thresholds: [
      { label: '> −2%',  cls: 'bg-green-900/40 text-green-400 border-green-800' },
      { label: '−2–5%',  cls: 'bg-yellow-900/40 text-yellow-400 border-yellow-800' },
      { label: '< −5%',  cls: 'bg-red-900/40 text-red-400 border-red-800' },
    ],
    desc: 'Share count in millions. Stable or slightly shrinking is ideal. Aggressive buybacks reduce the share count and can inflate EPS without real earnings growth.',
  },
  {
    metric: 'RCR',
    thresholds: [
      { label: '≥ 0.75',      cls: 'bg-green-900/40 text-green-400 border-green-800' },
      { label: '0.25–0.74',   cls: 'bg-yellow-900/40 text-yellow-400 border-yellow-800' },
      { label: '< 0.25',      cls: 'bg-red-900/40 text-red-400 border-red-800' },
    ],
    desc: 'Revenue Confirmation Ratio = Rev Growth % ÷ EPS Growth %. A value close to 1.0 means earnings growth is driven by real revenue, not cost-cutting or share buybacks.',
  },
]

function EpsStep({ epsData, setEpsData }) {
  const [showRefInfo, setShowRefInfo] = useState(false)
  const setEps = (period, field, val) =>
    setEpsData(prev => ({ ...prev, [period]: { ...prev[period], [field]: val } }))

  const ttm  = { rev: pf(epsData.ttm.rev),  eps: pf(epsData.ttm.eps),  shares: pf(epsData.ttm.shares)  }
  const fy1  = { rev: pf(epsData.fy1.rev),  eps: pf(epsData.fy1.eps),  shares: pf(epsData.fy1.shares)  }
  const fy2  = { rev: pf(epsData.fy2.rev),  eps: pf(epsData.fy2.eps),  shares: pf(epsData.fy2.shares)  }

  // Compute YoY growth % from raw values
  const fy1RevGrowth = calcEpsGrowth(fy1.rev, fy2.rev)
  const ttmRevGrowth = calcEpsGrowth(ttm.rev, fy1.rev)
  const fy1Eg        = calcEpsGrowth(fy1.eps, fy2.eps)
  const ttmEg        = calcEpsGrowth(ttm.eps, fy1.eps)
  const fy1Sc        = calcShrChange(fy1.shares, fy2.shares)
  const ttmSc        = calcShrChange(ttm.shares, fy1.shares)
  const fy1RCR       = calcRCR(fy1RevGrowth, fy1Eg)
  const ttmRCR       = calcRCR(ttmRevGrowth, ttmEg)

  return (
    <div>
      {/* Reference panel */}
      <div className="mb-4 border border-gray-700 rounded-lg bg-gray-900 overflow-hidden">
        <div className="px-3 py-2 border-b border-gray-700 bg-gray-800/60 flex items-center justify-between">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">What to look for</p>
          <button
            type="button"
            onClick={() => setShowRefInfo(p => !p)}
            className={`flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium transition-colors ${showRefInfo ? 'bg-blue-900/60 border-blue-700 text-blue-300' : 'bg-gray-800 border-gray-600 text-gray-400 hover:border-gray-400 hover:text-gray-200'}`}
          >
            <span>ℹ</span><span>{showRefInfo ? 'Hide' : 'Info'}</span>
          </button>
        </div>
        <div className="divide-y divide-gray-800">
          {EPS_REF_ROWS.map(({ metric, thresholds, desc }) => (
            <div key={metric} className="px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-gray-300 w-28 shrink-0">{metric}</span>
                <div className="flex gap-1 flex-wrap">
                  {thresholds.map(t => (
                    <span key={t.label} className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${t.cls}`}>{t.label}</span>
                  ))}
                </div>
              </div>
              {showRefInfo && (
                <p className="text-[10px] text-gray-500 leading-relaxed mt-1.5 pl-[112px]">{desc}</p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Column headers */}
      <div className="grid gap-2 pb-2 border-b border-gray-700 mb-1"
           style={{ gridTemplateColumns: '100px 1fr 1fr 1fr 64px' }}>
        {['Period', 'Total Revenue\nRaw value', 'Diluted EPS\nRaw value', 'Diluted Shares\nMillions', 'RCR\nRev÷EPS'].map((h, i) => (
          <div key={i} className={`text-[10px] font-bold text-gray-500 uppercase tracking-wide leading-tight ${i === 4 ? 'text-center' : ''}`}>
            {h.split('\n').map((line, j) => (
              <span key={j} className="block">
                {j === 0 ? line : <span className="font-normal normal-case tracking-normal text-gray-600">{line}</span>}
              </span>
            ))}
          </div>
        ))}
      </div>

      {/* Period rows */}
      <EpsPeriodRow
        label="TTM" tag="optional" note="Trailing 12 months. Not always available."
        data={epsData.ttm} onChange={(f, v) => setEps('ttm', f, v)}
        revGrowthChip={ttmRevGrowth} epsGrowthChip={ttmEg} shrChangeChip={ttmSc}
        rcr={ttmRCR} eg={ttmEg}
      />
      <EpsPeriodRow
        label="FY−1" tag="primary" note="Most recent full year." required
        data={epsData.fy1} onChange={(f, v) => setEps('fy1', f, v)}
        revGrowthChip={fy1RevGrowth} epsGrowthChip={fy1Eg} shrChangeChip={fy1Sc}
        rcr={fy1RCR} eg={fy1Eg}
      />
      <EpsPeriodRow
        label="FY−2" tag="required" note="Two years ago. Required for FY−1 growth calculations."
        data={epsData.fy2} onChange={(f, v) => setEps('fy2', f, v)}
        hideChips
      />
    </div>
  )
}

// ─── View-mode helpers ────────────────────────────────────────────────────────

function reconstructValuesFromStock(stock) {
  const vals = {}
  const numFields = [
    'composite_rating', 'eps_rating', 'eps_change_pct', 'avg_eps_growth',
    'eps_acceleration_quarters', 'sales_growth_pct', 'roe', 'industry_group_rank',
    'fund_ownership_quarters', 'rs_rating', 'share_price', 'avg_daily_volume',
  ]
  for (const f of numFields) {
    if (stock[f] != null) vals[f] = stock[f].toString()
  }
  if (stock.smr_rating)     vals.smr_rating     = stock.smr_rating
  if (stock.acc_dist_rating) vals.acc_dist_rating = stock.acc_dist_rating
  if (stock.top_rated_in_group != null)
    vals.top_rated_in_group = stock.top_rated_in_group ? 'yes' : 'no'
  return vals
}

const VIEW_GRADE_STYLE = {
  A: 'bg-green-900/40 text-green-400 border-green-800',
  B: 'bg-blue-900/40 text-blue-400 border-blue-800',
  C: 'bg-yellow-900/40 text-yellow-400 border-yellow-800',
  D: 'bg-red-900/40 text-red-400 border-red-800',
}

// ─── Accordion section ────────────────────────────────────────────────────────

function AccordionSection({ title, badge, action, isOpen, onToggle, children }) {
  return (
    <div className="border border-gray-700 rounded-xl bg-gray-900 mb-3 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3.5">
        <button
          type="button"
          onClick={onToggle}
          className="flex-1 flex items-center justify-between text-left hover:opacity-80 transition-opacity"
        >
          <span className="text-sm font-semibold text-gray-200">{title}</span>
          <div className="flex items-center gap-3">
            {badge}
            <span className="text-gray-500 text-xs">{isOpen ? '▲' : '▼'}</span>
          </div>
        </button>
        {action && <div className="ml-3 shrink-0" onClick={e => e.stopPropagation()}>{action}</div>}
      </div>
      {isOpen && (
        <div className="px-4 pb-4 border-t border-gray-800 pt-3">
          {children}
        </div>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

// Steps: 0=ticker · 1=ibd-checklist · 2=fiscal-check · 3=eps-quality · 4=result
export default function StockAnalysisFlow({ onClose, onSaved, viewMode = false, initialStock = null }) {
  // Parse stored analysis blob once (not a hook — plain IIFE)
  const initData = (() => {
    if (!initialStock?.analysis_data) return null
    try { return JSON.parse(initialStock.analysis_data) } catch { return null }
  })()

  const [step, setStep] = useState(viewMode ? 4 : 0)
  const [ticker, setTicker] = useState(initialStock?.ticker || '')
  const [values, setValues] = useState(() => {
    if (initData?.values)  return initData.values
    if (initialStock)      return reconstructValuesFromStock(initialStock)
    return {}
  })
  const [fiscalValues, setFiscalValues] = useState(initData?.fiscalValues || {})
  const [epsData, setEpsData] = useState(initData?.epsData || {
    ttm: { rev: '', eps: '', shares: '' },
    fy1: { rev: '', eps: '', shares: '' },
    fy2: { rev: '', eps: '', shares: '' },
  })
  const [openInfo, setOpenInfo] = useState(null)
  const [openSections, setOpenSections] = useState({ ibd: true, fiscal: true, eps: true })
  const [showEpsRef, setShowEpsRef] = useState(false)
  const [grade, setGrade] = useState(initialStock?.grade || '')
  const [notes, setNotes] = useState(initialStock?.notes || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const setVal = (id, v) => setValues(prev => ({ ...prev, [id]: v }))
  const setFiscal = (key, v) => setFiscalValues(prev => ({ ...prev, [key]: v }))
  const toggleSection = key => setOpenSections(prev => ({ ...prev, [key]: !prev[key] }))

  const score = useMemo(() =>
    CRITERIA.reduce((n, c) => { const v = values[c.id]; return n + (v !== undefined && v !== '' && c.pass(v) ? 1 : 0) }, 0),
  [values])

  const allIbdFilled  = useMemo(() => CRITERIA.every(c => values[c.id] !== undefined && values[c.id] !== ''), [values])
  const allFiscalFilled = useMemo(() => allFiscalInputsFilled(fiscalValues), [fiscalValues])
  const hasFY1Rev = epsData.fy1.rev !== ''
  const canAdvanceEps =
    epsData.fy1.rev !== '' && epsData.fy1.eps !== '' && epsData.fy1.shares !== '' &&
    epsData.fy2.rev !== '' && epsData.fy2.eps !== '' && epsData.fy2.shares !== ''

  const suggestedGrade = useMemo(() => autoGrade(score, CRITERIA.length), [score])
  const activeInfoSection = FISCAL_SECTIONS.find(s => s.id === openInfo)

  // ── Result page computations ──────────────────────────────────────────────
  const fiscalConditionResults = useMemo(() =>
    FISCAL_SECTIONS.map(sec => ({
      ...sec,
      conditionResults: sec.conditions.map(cond => {
        const ready = cond.requires.every(k => fiscalValues[k] !== undefined && fiscalValues[k] !== '')
        return {
          label:        cond.label,
          threshold:    cond.threshold,
          displayValue: ready && cond.displayValue ? cond.displayValue(fiscalValues) : '—',
          ready,
          passed:       ready ? cond.check(fiscalValues) : false,
        }
      }),
    })),
  [fiscalValues])

  const fiscalTotal   = useMemo(() => fiscalConditionResults.reduce((n, s) => n + s.conditionResults.filter(c => c.ready).length, 0), [fiscalConditionResults])
  const fiscalPassing = useMemo(() => fiscalConditionResults.reduce((n, s) => n + s.conditionResults.filter(c => c.passed).length, 0), [fiscalConditionResults])

  const resultFy2 = { rev: pf(epsData.fy2.rev), eps: pf(epsData.fy2.eps), shares: pf(epsData.fy2.shares) }
  const resultFy1 = { rev: pf(epsData.fy1.rev), eps: pf(epsData.fy1.eps), shares: pf(epsData.fy1.shares) }
  const resultTtm = { rev: pf(epsData.ttm.rev), eps: pf(epsData.ttm.eps), shares: pf(epsData.ttm.shares) }
  const resultFy1RevGrowth = calcEpsGrowth(resultFy1.rev, resultFy2.rev)
  const resultFy1Eg        = calcEpsGrowth(resultFy1.eps, resultFy2.eps)
  const resultFy1Sc        = calcShrChange(resultFy1.shares, resultFy2.shares)
  const resultTtmRevGrowth = calcEpsGrowth(resultTtm.rev, resultFy1.rev)
  const resultTtmEg        = calcEpsGrowth(resultTtm.eps, resultFy1.eps)
  const resultTtmSc        = calcShrChange(resultTtm.shares, resultFy1.shares)
  const resultFy1RCR       = calcRCR(resultFy1RevGrowth, resultFy1Eg)
  const resultTtmRCR       = calcRCR(resultTtmRevGrowth, resultTtmEg)
  const resultHasTTM = resultTtm.rev !== null || resultTtm.eps !== null || resultTtm.shares !== null

  const handleSave = async () => {
    setSaving(true); setError(null)
    try {
      const body = { ticker: ticker.trim().toUpperCase(), date_analyzed: new Date().toISOString().split('T')[0] }
      for (const c of CRITERIA) {
        const v = values[c.id]
        if (c.type === 'yesno') body[c.id] = v === 'yes'
        else if (c.type === 'number') body[c.id] = parseFloat(v) || null
        else body[c.id] = v || null
      }
      body.score = score
      body.total_criteria = CRITERIA.length
      body.grade = grade || suggestedGrade
      body.notes = notes || null
      body.analysis_data = JSON.stringify({ values, fiscalValues, epsData })
      const res = await fetch('/api/analyzed-stocks', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error(b.error || `Server error ${res.status}`) }
      onSaved()
    } catch (e) { setError(`Save failed: ${e.message}`) }
    setSaving(false)
  }

  const inputCls = 'w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500'

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-40 p-4">
      {activeInfoSection && <InfoPopup section={activeInfoSection} onClose={() => setOpenInfo(null)} />}

      <div className="bg-gray-950 border border-gray-700 rounded-xl w-full max-w-xl max-h-[90vh] flex flex-col shadow-2xl">

        {/* Header */}
        <div className="border-b border-gray-700 px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-base font-bold text-gray-100">Stock Analysis</h1>
            {ticker && <p className="text-sm text-blue-400 font-mono mt-0.5">{ticker.toUpperCase()}</p>}
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-200 text-2xl leading-none w-8 h-8 flex items-center justify-center">×</button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">

          {/* Step 0 — Ticker */}
          {step === 0 && (
            <div>
              <h2 className="text-base font-semibold text-gray-200 mb-1">Enter Ticker</h2>
              <p className="text-xs text-gray-500 mb-4">Enter the stock ticker to begin the analysis checklist.</p>
              <label className="block text-xs text-gray-400 mb-1">Ticker Symbol</label>
              <input type="text" value={ticker} onChange={e => setTicker(e.target.value.toUpperCase())}
                     onKeyDown={e => e.key === 'Enter' && ticker.trim() && setStep(1)}
                     placeholder="AAPL" maxLength={10}
                     className="w-40 bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 font-mono uppercase focus:outline-none focus:border-blue-500" />
            </div>
          )}

          {/* Step 1 — IBD PreBuy Checklist */}
          {step === 1 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-semibold text-gray-200">IBD PreBuy Checklist</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Fill in all 15 criteria from your research.</p>
                </div>
                <span className="text-xs text-gray-500 bg-gray-800 px-2 py-1 rounded font-mono">{score} / {CRITERIA.length} passing</span>
              </div>
              <div className="space-y-3">
                {CRITERIA.map(c => {
                  const v = values[c.id]; const filled = v !== undefined && v !== ''; const passes = filled && c.pass(v)
                  return (
                    <div key={c.id} className="border border-gray-700 rounded-lg p-3 bg-gray-900">
                      <div className="flex items-start justify-between gap-3 mb-1.5">
                        <div className="flex-1">
                          <p className="text-sm text-gray-200">{c.label}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{c.threshold}</p>
                        </div>
                        {filled && <span className={`text-lg shrink-0 mt-0.5 ${passes ? 'text-green-400' : 'text-red-400'}`}>{passes ? '✓' : '✗'}</span>}
                      </div>
                      {c.type === 'number' && <input type="number" step="any" value={v || ''} onChange={e => setVal(c.id, e.target.value)} className="w-36 bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500" />}
                      {c.type === 'yesno'  && <YesNo value={v} onChange={val => setVal(c.id, val)} />}
                      {c.type === 'dropdown' && (
                        <select value={v || ''} onChange={e => setVal(c.id, e.target.value)} className="bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500">
                          <option value="">Select…</option>
                          {c.options.map(o => <option key={o} value={o}>{o}</option>)}
                        </select>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Step 2 — Fiscal.ai Financial Check */}
          {step === 2 && (
            <div>
              <div className="mb-5">
                <h2 className="text-base font-semibold text-gray-200">Fiscal.ai Financial Check</h2>
                <p className="text-xs text-gray-500 mt-0.5">Review the fundamental financial health of the company.</p>
              </div>
              <div className="space-y-4">
                {FISCAL_SECTIONS.map(sec => {
                  const conditionResults = sec.conditions.map(cond => {
                    const ready = cond.requires.every(k => fiscalValues[k] !== undefined && fiscalValues[k] !== '')
                    return { label: cond.label, ready, passed: ready ? cond.check(fiscalValues) : false }
                  })
                  return (
                    <div key={sec.id} className="border border-gray-700 rounded-lg p-4 bg-gray-900">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-gray-200">{sec.title}</h3>
                        <button type="button" onClick={() => setOpenInfo(sec.id)}
                          className="flex items-center gap-1 px-2 py-1 bg-gray-700 hover:bg-gray-600 border border-gray-600 hover:border-gray-500 text-gray-400 hover:text-gray-200 rounded text-xs font-medium transition-colors">
                          <span>ℹ</span><span>Info</span>
                        </button>
                      </div>
                      <div className={`gap-3 mb-1 ${sec.inputs.length > 1 ? 'grid grid-cols-2' : 'flex'}`}>
                        {sec.inputs.map(inp => (
                          <div key={inp.key}>
                            <label className="block text-xs text-gray-400 mb-1">{inp.label}</label>
                            <input type="number" step="any" placeholder={inp.placeholder} value={fiscalValues[inp.key] || ''} onChange={e => setFiscal(inp.key, e.target.value)}
                              className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-blue-500" />
                          </div>
                        ))}
                      </div>
                      <div>{conditionResults.map((cr, i) => <ConditionRow key={i} label={cr.label} passed={cr.passed} ready={cr.ready} />)}</div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Step 3 — EPS & Revenue Growth Confirmation */}
          {step === 3 && (
            <div>
              <div className="mb-4">
                <h2 className="text-base font-semibold text-gray-200">EPS & Revenue Growth Confirmation</h2>
                <p className="text-xs text-gray-500 mt-0.5">Verify that EPS growth is backed by real revenue, not financial engineering.</p>
              </div>
              <EpsStep epsData={epsData} setEpsData={setEpsData} />
            </div>
          )}

          {/* Step 4 — Result */}
          {step === 4 && (
            <div>
              <h2 className="text-base font-semibold text-gray-200 mb-4">Analysis Result</h2>

              {/* ── 1. IBD PreBuy Checklist ── */}
              <AccordionSection
                title="IBD PreBuy Checklist"
                badge={
                  <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${score >= 12 ? 'text-green-400 bg-green-900/30' : score >= 8 ? 'text-yellow-400 bg-yellow-900/30' : 'text-red-400 bg-red-900/30'}`}>
                    {score} / {CRITERIA.length}
                  </span>
                }
                isOpen={openSections.ibd}
                onToggle={() => toggleSection('ibd')}
              >
                <div>
                  {CRITERIA.map(c => {
                    const v = values[c.id]
                    const filled = v !== undefined && v !== ''
                    const passes = filled && c.pass(v)
                    const displayVal = !filled ? '—'
                      : c.type === 'yesno'   ? (v === 'yes' ? 'Yes' : 'No')
                      : c.type === 'number'  ? (() => {
                          const n = parseFloat(v)
                          if (c.id === 'avg_daily_volume') return n >= 1_000_000 ? `${(n / 1_000_000).toFixed(2)}M` : `${(n / 1_000).toFixed(0)}K`
                          return Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 })
                        })()
                      : v
                    return (
                      <div key={c.id} className="grid items-center gap-3 py-2 border-b border-gray-800 last:border-0"
                           style={{ gridTemplateColumns: '1fr auto auto' }}>
                        <span className="text-xs text-gray-300">{c.label}</span>
                        <div className="text-right whitespace-nowrap">
                          <span className="text-xs font-mono font-semibold text-gray-300">
                            {displayVal}
                          </span>
                          <span className="text-[10px] text-gray-600 ml-1.5">{c.threshold}</span>
                        </div>
                        <span className={`text-sm font-bold w-4 text-center ${passes ? 'text-green-400' : 'text-red-400'}`}>
                          {passes ? '✓' : '✗'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </AccordionSection>

              {/* ── 2. Fiscal.ai Financial Check ── */}
              <AccordionSection
                title="Fiscal.ai Financial Check"
                badge={
                  <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded ${fiscalPassing === fiscalTotal ? 'text-green-400 bg-green-900/30' : fiscalPassing >= Math.ceil(fiscalTotal / 2) ? 'text-yellow-400 bg-yellow-900/30' : 'text-red-400 bg-red-900/30'}`}>
                    {fiscalPassing} / {fiscalTotal}
                  </span>
                }
                isOpen={openSections.fiscal}
                onToggle={() => toggleSection('fiscal')}
              >
                <div className="space-y-1">
                  {fiscalConditionResults.map((sec, si) => (
                    <div key={sec.id} className={si > 0 ? 'pt-3 mt-3 border-t border-gray-700/60' : ''}>
                      <p className="text-xs font-semibold text-gray-200 mb-2">{sec.title}</p>
                      {sec.conditionResults.filter(cr => cr.ready).map((cr, i) => (
                        <div key={i} className="grid items-center gap-3 py-2 border-b border-gray-800 last:border-0"
                             style={{ gridTemplateColumns: '1fr auto auto' }}>
                          <span className="text-xs text-gray-300">{cr.label}</span>
                          <div className="text-right whitespace-nowrap">
                            <span className="text-xs font-mono font-semibold text-gray-300">
                              {cr.displayValue}
                            </span>
                            <span className="text-[10px] text-gray-600 ml-1.5">{cr.threshold}</span>
                          </div>
                          <span className={`text-sm font-bold w-4 text-center ${cr.passed ? 'text-green-400' : 'text-red-400'}`}>
                            {cr.passed ? '✓' : '✗'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </AccordionSection>

              {/* ── 3. EPS & Revenue Growth Confirmation ── */}
              <AccordionSection
                title="EPS & Revenue Growth Confirmation"
                isOpen={openSections.eps}
                onToggle={() => toggleSection('eps')}
                action={
                  <button
                    type="button"
                    onClick={() => setShowEpsRef(true)}
                    className="flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-medium bg-gray-800 border-gray-600 text-gray-400 hover:border-gray-400 hover:text-gray-200 transition-colors"
                  >
                    <span>ℹ</span><span>Reference</span>
                  </button>
                }
              >
                <div>
                  {/* Header row */}
                  <div className="grid gap-2 pb-2 mb-1 border-b border-gray-700"
                       style={{ gridTemplateColumns: '60px 1fr 1fr 1fr 64px' }}>
                    {['Period', 'Rev Δ', 'EPS Δ', 'Shr Δ', 'RCR'].map((h, i) => (
                      <span key={h} className={`text-[10px] font-bold text-gray-500 uppercase tracking-wide ${i === 4 ? 'text-center' : ''}`}>{h}</span>
                    ))}
                  </div>
                  {/* Data rows */}
                  {[
                    { label: 'FY−1', revG: resultFy1RevGrowth, eg: resultFy1Eg, sc: resultFy1Sc, rcr: resultFy1RCR },
                    ...(resultHasTTM ? [{ label: 'TTM', revG: resultTtmRevGrowth, eg: resultTtmEg, sc: resultTtmSc, rcr: resultTtmRCR }] : []),
                  ].map(row => (
                    <div key={row.label} className="grid gap-2 py-2 border-b border-gray-800 last:border-0 items-center"
                         style={{ gridTemplateColumns: '60px 1fr 1fr 1fr 64px' }}>
                      <span className="text-xs font-bold text-gray-300">{row.label}</span>
                      <GrowthChip value={row.revG} type="rev"    label="Rev Δ" />
                      <GrowthChip value={row.eg}   type="eps"    label="EPS Δ" />
                      <GrowthChip value={row.sc}   type="shares" label="Shr Δ" />
                      <RcrCell    rcr={row.rcr}     eg={row.eg} />
                    </div>
                  ))}
                </div>
              </AccordionSection>

              {/* Grade + Notes */}
              {viewMode ? (
                <div className="mt-1 flex items-start gap-6 border-t border-gray-800 pt-4">
                  <div className="shrink-0">
                    <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Grade</p>
                    {grade
                      ? <span className={`inline-block px-3 py-1 rounded border text-sm font-bold ${VIEW_GRADE_STYLE[grade] || 'bg-gray-700 text-gray-400 border-gray-600'}`}>{grade}</span>
                      : <span className="text-gray-600 text-sm">—</span>
                    }
                  </div>
                  {notes && (
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5">Notes</p>
                      <p className="text-xs text-gray-400 leading-relaxed">{notes}</p>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="mb-4 mt-1">
                    <label className="block text-xs text-gray-400 mb-1">Grade <span className="text-gray-600">(suggested: {suggestedGrade})</span></label>
                    <div className="flex gap-2">
                      {['A', 'B', 'C', 'D'].map(g => (
                        <button key={g} type="button" onClick={() => setGrade(g)}
                          className={`w-10 py-1.5 rounded border text-sm font-bold transition-colors ${
                            (grade || suggestedGrade) === g
                              ? g === 'A' ? 'bg-green-700 border-green-600 text-white' : g === 'B' ? 'bg-blue-700 border-blue-600 text-white' : g === 'C' ? 'bg-yellow-700 border-yellow-600 text-white' : 'bg-red-800 border-red-700 text-white'
                              : 'bg-gray-800 border-gray-600 text-gray-400 hover:border-gray-400'
                          }`}>{g}</button>
                      ))}
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="block text-xs text-gray-400 mb-1">Notes <span className="text-gray-600">optional</span></label>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
                      className={inputCls + ' resize-none'} placeholder="Observations, catalysts, concerns…" />
                  </div>
                  {error && <p className="text-xs text-red-400 bg-red-900/30 rounded px-3 py-2">{error}</p>}
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-700 px-6 py-4 flex items-center justify-between shrink-0">
          {viewMode ? (
            <button onClick={onClose}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded text-sm transition-colors">
              ← Back to list
            </button>
          ) : (
            <>
              <button onClick={() => step > 0 ? setStep(s => s - 1) : onClose()}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded text-sm transition-colors">
                {step === 0 ? 'Cancel' : '← Back'}
              </button>

              {step === 0 && <button onClick={() => setStep(1)} disabled={!ticker.trim()} className="px-6 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors">Next →</button>}
              {step === 1 && <button onClick={() => setStep(2)} disabled={!allIbdFilled}  className="px-6 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors">Next →</button>}
              {step === 2 && <button onClick={() => setStep(3)} disabled={!allFiscalFilled} className="px-6 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors">Next →</button>}
              {step === 3 && <button onClick={() => setStep(4)} disabled={!canAdvanceEps}      className="px-6 py-2 bg-blue-700 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors">See Result →</button>}
              {step === 4 && <button onClick={handleSave} disabled={saving}                className="px-6 py-2 bg-green-700 hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded text-sm font-semibold transition-colors">{saving ? 'Saving…' : 'Save Analysis ✓'}</button>}
            </>
          )}
        </div>
      </div>

      {/* EPS Reference popup */}
      {showEpsRef && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-700">
              <h3 className="text-sm font-semibold text-gray-100">EPS & Revenue — What to Look For</h3>
              <button
                type="button"
                onClick={() => setShowEpsRef(false)}
                className="text-gray-500 hover:text-gray-200 text-xl leading-none w-7 h-7 flex items-center justify-center transition-colors"
              >
                ×
              </button>
            </div>
            <div className="divide-y divide-gray-800">
              {EPS_REF_ROWS.map(({ metric, thresholds, desc }) => (
                <div key={metric} className="px-5 py-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[11px] font-semibold text-gray-200 w-28 shrink-0">{metric}</span>
                    <div className="flex gap-1.5 flex-wrap">
                      {thresholds.map(t => (
                        <span key={t.label} className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${t.cls}`}>
                          {t.label}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] text-gray-500 leading-relaxed pl-[112px]">{desc}</p>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 border-t border-gray-700 flex justify-end">
              <button
                type="button"
                onClick={() => setShowEpsRef(false)}
                className="px-4 py-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded text-sm transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
