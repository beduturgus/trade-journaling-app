const express = require('express')
const db = require('../db')

const router = express.Router()

// GET all analyzed stocks (most recent first)
router.get('/', (req, res) => {
  try {
    const rows = db.prepare(
      'SELECT * FROM analyzed_stocks ORDER BY date_analyzed DESC, id DESC'
    ).all()
    res.json(rows)
  } catch (err) {
    console.error('GET /api/analyzed-stocks error:', err)
    res.status(500).json({ error: err.message })
  }
})

// POST — save a new stock analysis
router.post('/', (req, res) => {
  try {
    const {
      ticker, date_analyzed,
      composite_rating, eps_rating, eps_change_pct, avg_eps_growth,
      eps_acceleration_quarters, sales_growth_pct, roe, smr_rating,
      new_product, top_rated_in_group, industry_group_rank,
      fund_ownership_quarters, acc_dist_rating, rs_rating,
      share_price, avg_daily_volume,
      score, total_criteria, grade, notes, analysis_data,
    } = req.body

    if (!ticker) return res.status(400).json({ error: 'Ticker is required' })

    const info = db.prepare(`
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
    `).run({
      ticker: ticker.trim().toUpperCase(),
      date_analyzed: date_analyzed || new Date().toISOString().split('T')[0],
      composite_rating: composite_rating ?? null,
      eps_rating: eps_rating ?? null,
      eps_change_pct: eps_change_pct ?? null,
      avg_eps_growth: avg_eps_growth ?? null,
      eps_acceleration_quarters: eps_acceleration_quarters ?? null,
      sales_growth_pct: sales_growth_pct ?? null,
      roe: roe ?? null,
      smr_rating: smr_rating || null,
      new_product: new_product ? 1 : 0,
      top_rated_in_group: top_rated_in_group ? 1 : 0,
      industry_group_rank: industry_group_rank ?? null,
      fund_ownership_quarters: fund_ownership_quarters ?? null,
      acc_dist_rating: acc_dist_rating || null,
      rs_rating: rs_rating ?? null,
      share_price: share_price ?? null,
      avg_daily_volume: avg_daily_volume ?? null,
      score: score ?? 0,
      total_criteria: total_criteria ?? 16,
      grade: grade || null,
      notes: notes || null,
      analysis_data: analysis_data || null,
    })

    const created = db.prepare('SELECT * FROM analyzed_stocks WHERE id = ?').get(info.lastInsertRowid)
    res.status(201).json(created)
  } catch (err) {
    console.error('POST /api/analyzed-stocks error:', err)
    res.status(500).json({ error: err.message })
  }
})

// DELETE
router.delete('/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM analyzed_stocks WHERE id = ?').run(req.params.id)
    res.json({ ok: true })
  } catch (err) {
    console.error('DELETE /api/analyzed-stocks error:', err)
    res.status(500).json({ error: err.message })
  }
})

module.exports = router
