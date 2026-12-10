// Restocking recommendation engine (pure, no Vue).

const TREND_RANK = { increasing: 0, stable: 1 }

// Work in integer cents to avoid float drift (e.g. 0.1 + 0.2).
const toCents = (amount) => Math.round(amount * 100)
const fromCents = (cents) => cents / 100

/**
 * Build a restocking plan from demand forecasts under a budget.
 * @param {Array} forecasts demand forecast records
 * @param {number} budget available budget (currency units)
 * @param {Set<string>} excludedSkus SKUs the user opted out of
 */
export function buildRecommendations(forecasts, budget, excludedSkus = new Set()) {
  // Only items whose forecast exceeds current demand need restocking.
  // Decreasing items have shortfall <= 0 and drop out here.
  const candidates = (forecasts || [])
    .map((f) => ({
      sku: f.item_sku,
      name: f.item_name,
      trend: f.trend,
      shortfall: f.forecasted_demand - f.current_demand,
      unit_cost: f.unit_cost,
      lead_time_days: f.lead_time_days,
      unitCents: toCents(f.unit_cost)
    }))
    .filter((c) => c.shortfall > 0)

  // Ranking: trend first (increasing before stable), then the cost of the
  // shortfall (highest first, so the biggest needs get budget priority),
  // then SKU ascending as a deterministic tiebreak.
  candidates.sort((a, b) => {
    const trendDiff = (TREND_RANK[a.trend] ?? 2) - (TREND_RANK[b.trend] ?? 2)
    if (trendDiff !== 0) return trendDiff
    const costDiff = b.shortfall * b.unitCents - a.shortfall * a.unitCents
    if (costDiff !== 0) return costDiff
    return a.sku < b.sku ? -1 : a.sku > b.sku ? 1 : 0
  })

  const maxBudgetCents = candidates.reduce((sum, c) => sum + c.shortfall * c.unitCents, 0)
  // Round the full cost up to the next 100 (currency units).
  const maxBudget = Math.ceil(fromCents(maxBudgetCents) / 100) * 100

  let remainingCents = Math.max(0, toCents(budget))
  let selectedCents = 0

  // Greedy fill in rank order. A miss does not stop the loop: cheaper items
  // further down the list may still fit in what is left.
  const rows = candidates.map((c) => {
    let status
    let qty = 0

    if (excludedSkus.has(c.sku)) {
      status = 'excluded'
    } else {
      const fullCents = c.shortfall * c.unitCents
      if (fullCents <= remainingCents) {
        // Whole shortfall fits.
        status = 'selected'
        qty = c.shortfall
      } else {
        // Partial fill: as many whole units as the remaining budget buys.
        const affordable = c.unitCents > 0 ? Math.floor(remainingCents / c.unitCents) : 0
        if (affordable >= 1) {
          status = 'partial'
          qty = affordable
        } else {
          status = 'over_budget'
        }
      }
    }

    const lineCents = qty * c.unitCents
    remainingCents -= lineCents
    selectedCents += lineCents

    return {
      sku: c.sku,
      name: c.name,
      trend: c.trend,
      shortfall: c.shortfall,
      order_qty: qty,
      unit_cost: c.unit_cost,
      line_total: fromCents(lineCents),
      lead_time_days: c.lead_time_days,
      status
    }
  })

  const leadTimeDays = rows.reduce(
    (max, r) => (r.order_qty > 0 ? Math.max(max, r.lead_time_days || 0) : max),
    0
  )

  return {
    rows,
    selectedCost: fromCents(selectedCents),
    remaining: fromCents(remainingCents),
    leadTimeDays,
    maxBudget
  }
}
