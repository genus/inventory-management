<template>
  <div class="restocking">
    <div class="page-header">
      <h2>{{ t('restocking.title') }}</h2>
      <p>{{ t('restocking.description') }}</p>
    </div>

    <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <div v-if="createdOrder" class="success-banner" role="status">
        <span>{{ t('restocking.orderSuccess', { orderNumber: createdOrder.order_number }) }}</span>
        <router-link to="/orders" class="banner-link">{{ t('restocking.viewOrders') }}</router-link>
      </div>
      <div v-if="submitError" class="error" role="alert">{{ submitError }}</div>

      <div class="stats-grid">
        <div class="stat-card info">
          <div class="stat-label">{{ t('restocking.budget') }}</div>
          <div class="stat-value">{{ money(budget) }}</div>
        </div>
        <div class="stat-card success">
          <div class="stat-label">{{ t('restocking.selectedCost') }}</div>
          <div class="stat-value">{{ money(plan.selectedCost) }}</div>
        </div>
        <div class="stat-card warning">
          <div class="stat-label">{{ t('restocking.remaining') }}</div>
          <div class="stat-value">{{ money(plan.remaining) }}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">{{ t('restocking.estLeadTime') }}</div>
          <div class="stat-value">{{ t('restocking.days', { days: plan.leadTimeDays }) }}</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('restocking.budgetTitle') }}</h3>
        </div>
        <div class="budget-body">
          <p class="budget-hint">{{ t('restocking.budgetHint') }}</p>
          <div class="budget-control">
            <input
              v-model.number="budget"
              type="range"
              class="budget-slider"
              min="0"
              :max="plan.maxBudget"
              step="50"
              :aria-label="t('restocking.budget')"
            />
            <span class="budget-readout">{{ money(budget) }}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">{{ t('restocking.recommendations') }} ({{ plan.rows.length }})</h3>
          <button
            type="button"
            class="btn btn-primary"
            :disabled="!canSubmit"
            @click="placeOrder"
          >
            {{ submitting ? t('restocking.placingOrder') : t('restocking.placeOrder') }}
          </button>
        </div>
        <div v-if="plan.rows.length === 0" class="empty-state">{{ t('restocking.empty') }}</div>
        <div v-else class="table-container">
          <table>
            <thead>
              <tr>
                <th>{{ t('restocking.table.include') }}</th>
                <th>{{ t('restocking.table.sku') }}</th>
                <th>{{ t('restocking.table.itemName') }}</th>
                <th>{{ t('restocking.table.trend') }}</th>
                <th>{{ t('restocking.table.shortfall') }}</th>
                <th>{{ t('restocking.table.orderQty') }}</th>
                <th>{{ t('restocking.table.unitCost') }}</th>
                <th>{{ t('restocking.table.lineTotal') }}</th>
                <th>{{ t('restocking.table.leadTime') }}</th>
                <th>{{ t('restocking.table.status') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="row in plan.rows"
                :key="row.sku"
                :class="{ dimmed: row.status === 'over_budget' || row.status === 'excluded' }"
              >
                <td>
                  <input
                    type="checkbox"
                    :checked="!excluded.has(row.sku)"
                    :aria-label="`${t('restocking.table.include')} ${row.sku}`"
                    @change="toggleSku(row.sku)"
                  />
                </td>
                <td><strong>{{ row.sku }}</strong></td>
                <td>{{ translateProductName(row.name) }}</td>
                <td>
                  <span :class="['badge', row.trend]">{{ t(`trends.${row.trend}`) }}</span>
                </td>
                <td>{{ row.shortfall }}</td>
                <td><strong>{{ row.order_qty }}</strong></td>
                <td>{{ money(row.unit_cost, 2) }}</td>
                <td>{{ money(row.line_total, 2) }}</td>
                <td>{{ row.lead_time_days }}</td>
                <td>
                  <span :class="['badge', statusClass[row.status]]">
                    {{ t(`restocking.statuses.${row.status}`) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { api } from '../api'
import { useI18n } from '../composables/useI18n'
import { formatCurrency, formatCurrencyWithDecimals } from '../utils/currency'
import { buildRecommendations } from '../utils/restock'

export default {
  name: 'Restocking',
  setup() {
    const { t, currentCurrency, translateProductName } = useI18n()

    const loading = ref(true)
    const error = ref(null)
    const forecasts = ref([])
    const budget = ref(0)
    // Replaced (never mutated) on change so the ref triggers recomputation.
    const excluded = ref(new Set())
    const submitting = ref(false)
    const submitError = ref(null)
    const createdOrder = ref(null)

    const BUDGET_STEP = 50

    // Budget is held in USD (the backend currency); money() converts for display.
    const money = (amount, decimals = 0) =>
      decimals > 0
        ? formatCurrencyWithDecimals(amount, currentCurrency.value, decimals)
        : formatCurrency(amount, currentCurrency.value)

    const plan = computed(() => buildRecommendations(forecasts.value, budget.value, excluded.value))

    const orderItems = computed(() =>
      plan.value.rows
        .filter((r) => r.order_qty > 0)
        .map((r) => ({ sku: r.sku, quantity: r.order_qty }))
    )

    // Fingerprint of what Place Order would send. After a successful submit we
    // remember it and keep the button disabled until the budget or selection
    // changes; otherwise a second click would order the same shortfall twice.
    const planKey = computed(() => JSON.stringify([budget.value, orderItems.value]))
    const submittedPlanKey = ref(null)

    const canSubmit = computed(
      () =>
        orderItems.value.length > 0 &&
        !submitting.value &&
        planKey.value !== submittedPlanKey.value
    )

    const statusClass = {
      selected: 'success',
      partial: 'warning',
      over_budget: 'danger',
      excluded: 'neutral'
    }

    const toggleSku = (sku) => {
      const next = new Set(excluded.value)
      if (next.has(sku)) next.delete(sku)
      else next.add(sku)
      excluded.value = next
    }

    const loadForecasts = async () => {
      try {
        loading.value = true
        error.value = null
        forecasts.value = await api.getDemandForecasts()
        // Default to about half of the full cost, snapped to the slider step.
        // maxBudget does not depend on the budget, so 0 is fine for this probe.
        const { maxBudget } = buildRecommendations(forecasts.value, 0, new Set())
        budget.value = Math.round(maxBudget / 2 / BUDGET_STEP) * BUDGET_STEP
      } catch (err) {
        error.value = t('restocking.loadFailed') + ': ' + err.message
      } finally {
        loading.value = false
      }
    }

    const placeOrder = async () => {
      if (!canSubmit.value) return
      submitting.value = true
      submitError.value = null
      createdOrder.value = null
      try {
        const keyAtSubmit = planKey.value
        createdOrder.value = await api.createRestockOrder({
          budget: budget.value,
          items: orderItems.value
        })
        submittedPlanKey.value = keyAtSubmit
      } catch (err) {
        // FastAPI sends a string detail for our 400s but an array of objects
        // for 422 validation errors; only append it when it is readable text.
        const detail = err.response?.data?.detail
        submitError.value =
          typeof detail === 'string'
            ? `${t('restocking.orderFailed')}: ${detail}`
            : t('restocking.orderFailed')
      } finally {
        submitting.value = false
      }
    }

    onMounted(loadForecasts)

    return {
      t,
      translateProductName,
      loading,
      error,
      budget,
      excluded,
      plan,
      canSubmit,
      submitting,
      submitError,
      createdOrder,
      statusClass,
      money,
      toggleSku,
      placeOrder
    }
  }
}
</script>

<style scoped>
/* .btn-primary, .card-header, .empty-state and .badge.neutral come from base.css. */
.success-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  margin-bottom: var(--space-6);
  background: var(--success-bg);
  border: 1px solid var(--success-solid);
  border-radius: var(--radius-md);
  color: var(--success-fg);
  font-weight: 500;
}

.banner-link {
  color: var(--color-text-strong);
  font-weight: 600;
  text-decoration: underline;
}

/* The card already provides padding, so the body needs none of its own. */
.budget-hint {
  color: var(--color-text-muted);
  font-size: var(--text-base);
  margin-bottom: var(--space-4);
}

.budget-control {
  display: flex;
  align-items: center;
  gap: var(--space-6);
}

.budget-readout {
  min-width: 110px;
  text-align: right;
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--color-text-strong);
  font-variant-numeric: tabular-nums;
}

/* Slider uses the indigo accent for the thumb */
.budget-slider {
  flex: 1;
  min-width: 0;
  -webkit-appearance: none;
  appearance: none;
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--slate-200);
  outline: none;
}

.budget-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: var(--accent);
  border: 2px solid var(--color-surface);
  box-shadow: 0 0 0 1px var(--accent), var(--shadow-sm);
  cursor: pointer;
}

.budget-slider::-moz-range-track {
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--slate-200);
}

.budget-slider::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: var(--accent);
  border: 2px solid var(--color-surface);
  box-shadow: 0 0 0 1px var(--accent), var(--shadow-sm);
  cursor: pointer;
}

.budget-slider:focus-visible {
  box-shadow: var(--focus-ring);
}

tr.dimmed td {
  opacity: 0.5;
}

@media (max-width: 640px) {
  .budget-control {
    flex-direction: column;
    align-items: stretch;
    gap: var(--space-3);
  }

  .budget-readout {
    text-align: left;
  }
}
</style>
