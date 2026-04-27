const express = require('express')
const db = require('../db')

const router = express.Router()

// ─── helpers ──────────────────────────────────────────────────────────────────

function numOrNull(val) {
  if (val === '' || val === undefined || val === null) return null
  const n = parseFloat(val)
  return isNaN(n) ? null : n
}

function intOrNull(val) {
  if (val === '' || val === undefined || val === null) return null
  const n = parseInt(val)
  return isNaN(n) ? null : n
}

// ─── Trade fields to export ───────────────────────────────────────────────────

const TRADE_FIELDS = [
  'ticker', 'direction', 'strategy',
  'entry_date', 'exit_date',
  'entry_price', 'exit_price', 'stop_loss', 'target_price',
  'position_size', 'risk_per_trade',
  'pnl_dollars', 'pnl_percent', 'r_multiple',
  'result', 'trade_grade', 'followed_plan',
  'go_no_go', 'override_used', 'override_justification',
  'notes',
]

// ─── Stock fields to export ───────────────────────────────────────────────────

const STOCK_FIELDS = [
  'ticker', 'date_analyzed',
  'composite_rating', 'eps_rating', 'eps_change_pct', 'avg_eps_growth',
  'eps_acceleration_quarters', 'sales_growth_pct', 'roe', 'smr_rating',
  'new_product', 'top_rated_in_group', 'industry_group_rank',
  'fund_ownership_quarters', 'acc_dist_rating', 'rs_rating',
  'share_price', 'avg_daily_volume',
  'score', 'total_criteria', 'grade', 'notes', 'analysis_data',
]

// ─── Export trades → JSON ─────────────────────────────────────────────────────

router.get('/trades', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM trades ORDER BY entry_date ASC, id ASC').all()
    const exported = rows.map(row => {
      const obj = {}
      for (const f of TRADE_FIELDS) obj[f] = row[f] ?? null
      return obj
    })
    const date = new Date().toISOString().split('T')[0]
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Content-Disposition', `attachment; filename="trades_${date}.json"`)
    res.send(JSON.stringify(exported, null, 2))
  } catch (err) {
    console.error('Export trades error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── Export analyzed stocks → JSON ───────────────────────────────────────────

router.get('/analyzed-stocks', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM analyzed_stocks ORDER BY date_analyzed ASC, id ASC').all()
    const exported = rows.map(row => {
      const obj = {}
      for (const f of STOCK_FIELDS) obj[f] = row[f] ?? null
      // Inline analysis_data as a real object so JSON is clean and lossless
      if (obj.analysis_data) {
        try { obj.analysis_data = JSON.parse(obj.analysis_data) } catch { /* keep as string */ }
      }
      return obj
    })
    const date = new Date().toISOString().split('T')[0]
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Content-Disposition', `attachment; filename="stock_analysis_${date}.json"`)
    res.send(JSON.stringify(exported, null, 2))
  } catch (err) {
    console.error('Export stocks error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── Import trades ← JSON ─────────────────────────────────────────────────────

router.post('/trades', (req, res) => {
  try {
    const rows = req.body.data
    if (!Array.isArray(rows) || rows.length === 0)
      return res.status(400).json({ error: 'No data provided (expected { data: [...] })' })

    const stmt = db.prepare(`
      INSERT INTO trades (
        ticker, direction, strategy,
        entry_date, exit_date,
        entry_price, exit_price, stop_loss, target_price,
        position_size, risk_per_trade,
        pnl_dollars, pnl_percent, r_multiple,
        result, trade_grade, followed_plan,
        go_no_go, override_used, override_justification,
        notes
      ) VALUES (
        @ticker, @direction, @strategy,
        @entry_date, @exit_date,
        @entry_price, @exit_price, @stop_loss, @target_price,
        @position_size, @risk_per_trade,
        @pnl_dollars, @pnl_percent, @r_multiple,
        @result, @trade_grade, @followed_plan,
        @go_no_go, @override_used, @override_justification,
        @notes
      )
    `)

    let inserted = 0, skipped = 0
    const errors = []

    db.transaction(() => {
      for (const row of rows) {
        try {
          if (!row.ticker || !row.entry_date || row.entry_price == null) {
            skipped++
            errors.push(`Skipped (missing ticker/entry_date/entry_price): ${row.ticker || '?'}`)
            continue
          }
          stmt.run({
            ticker:                 row.ticker.toString().trim().toUpperCase(),
            direction:              row.direction || 'Long',
            strategy:               row.strategy || 'EMA Pullback',
            entry_date:             row.entry_date,
            exit_date:              row.exit_date ?? null,
            entry_price:            numOrNull(row.entry_price),
            exit_price:             numOrNull(row.exit_price),
            stop_loss:              numOrNull(row.stop_loss),
            target_price:           numOrNull(row.target_price),
            position_size:          intOrNull(row.position_size),
            risk_per_trade:         numOrNull(row.risk_per_trade),
            pnl_dollars:            numOrNull(row.pnl_dollars),
            pnl_percent:            numOrNull(row.pnl_percent),
            r_multiple:             numOrNull(row.r_multiple),
            result:                 row.result ?? null,
            trade_grade:            row.trade_grade ?? null,
            followed_plan:          row.followed_plan == null ? 1 : (row.followed_plan ? 1 : 0),
            go_no_go:               row.go_no_go ?? null,
            override_used:          row.override_used ? 1 : 0,
            override_justification: row.override_justification ?? null,
            notes:                  row.notes ?? null,
          })
          inserted++
        } catch (e) {
          skipped++
          errors.push(`Row error (${row.ticker || '?'}): ${e.message}`)
        }
      }
    })()

    res.json({ inserted, skipped, errors })
  } catch (err) {
    console.error('Import trades error:', err)
    res.status(500).json({ error: err.message })
  }
})

// ─── Import analyzed stocks ← JSON ───────────────────────────────────────────

router.post('/analyzed-stocks', (req, res) => {
  try {
    const rows = req.body.data
    if (!Array.isArray(rows) || rows.length === 0)
      return res.status(400).json({ error: 'No data provided (expected { data: [...] })' })

    const stmt = db.prepare(`
      INSERT INTO analyzed_stocks (
        ticker, date_analyzed,
        composite_rating, eps_rating, eps_change_pct, avg_eps_growth,
        eps_acceleration_quarters, sales_growth_pct, roe, smr_rating,
        new_product, top_rated_in_group, industry_group_rank,
        fund_ownership_quarters, acc_dist_rating, rs_rating,
        share_price, avg_daily_volume,
        score, total_criteria, grade, notes, analysis_data
      ) VALUES (
        @ticker, @date_analyzed,
        @composite_rating, @eps_rating, @eps_change_pct, @avg_eps_growth,
        @eps_acceleration_quarters, @sales_growth_pct, @roe, @smr_rating,
        @new_product, @top_rated_in_group, @industry_group_rank,
        @fund_ownership_quarters, @acc_dist_rating, @rs_rating,
        @share_price, @avg_daily_volume,
        @score, @total_criteria, @grade, @notes, @analysis_data
      )
    `)

    let inserted = 0, skipped = 0
    const errors = []

    db.transaction(() => {
      for (const row of rows) {
        try {
          if (!row.ticker || !row.date_analyzed) {
            skipped++
            errors.push(`Skipped (missing ticker/date_analyzed): ${row.ticker || '?'}`)
            continue
          }
          // analysis_data may arrive as a parsed object (from JSON export) or string
          const analysisData = row.analysis_data == null ? null
            : typeof row.analysis_data === 'string' ? row.analysis_data
            : JSON.stringify(row.analysis_data)

          stmt.run({
            ticker:                    row.ticker.toString().trim().toUpperCase(),
            date_analyzed:             row.date_analyzed,
            composite_rating:          numOrNull(row.composite_rating),
            eps_rating:                numOrNull(row.eps_rating),
            eps_change_pct:            numOrNull(row.eps_change_pct),
            avg_eps_growth:            numOrNull(row.avg_eps_growth),
            eps_acceleration_quarters: intOrNull(row.eps_acceleration_quarters),
            sales_growth_pct:          numOrNull(row.sales_growth_pct),
            roe:                       numOrNull(row.roe),
            smr_rating:                row.smr_rating || null,
            new_product:               row.new_product ? 1 : 0,
            top_rated_in_group:        row.top_rated_in_group ? 1 : 0,
            industry_group_rank:       intOrNull(row.industry_group_rank),
            fund_ownership_quarters:   intOrNull(row.fund_ownership_quarters),
            acc_dist_rating:           row.acc_dist_rating || null,
            rs_rating:                 numOrNull(row.rs_rating),
            share_price:               numOrNull(row.share_price),
            avg_daily_volume:          numOrNull(row.avg_daily_volume),
            score:                     intOrNull(row.score) ?? 0,
            total_criteria:            intOrNull(row.total_criteria) ?? 15,
            grade:                     row.grade || null,
            notes:                     row.notes || null,
            analysis_data:             analysisData,
          })
          inserted++
        } catch (e) {
          skipped++
          errors.push(`Row error (${row.ticker || '?'}): ${e.message}`)
        }
      }
    })()

    res.json({ inserted, skipped, errors })
  } catch (err) {
    console.error('Import stocks error:', err)
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
