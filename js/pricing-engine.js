/**
 * PRICING ENGINE
 * ---------------------------------------------------------
 * Feature 1: Matrix-Driven Pricing & Performance-Isolated Currency Switcher.
 *
 * Design:
 *  - All prices derive from a single multi-dimensional configuration matrix:
 *      matrix[tier][cycle-multiplier] x regionalTariff[currency]
 *    No price is ever hardcoded into the DOM/HTML. The markup only contains
 *    `data-field` placeholders; every visible number is computed and injected
 *    at runtime.
 *  - State isolation guardrail: changing currency or billing cycle NEVER
 *    touches the parent .price-card, the grid, or any sibling layout node.
 *    We resolve the exact target text nodes up front (once, on init) and
 *    from then on every update is a direct `textContent` write to those
 *    specific nodes only — no re-render, no innerHTML replace, no DOM
 *    creation/removal, no reflow-triggering class toggles on containers.
 */
(function () {
  'use strict';

  // ---- 1. Base configuration matrix --------------------------------------
  // Base rate = canonical monthly USD price per tier.
  // Annual multiplier = flat 20% discount applied to the yearly total.
  // Regional tariff = currency conversion + market adjustment factor,
  // applied multiplicatively against the USD base.
  var PRICING_MATRIX = {
    tiers: {
      starter:    { base: 29,  label: 'Starter' },
      growth:     { base: 89,  label: 'Growth' },
      enterprise: { base: 249, label: 'Enterprise' }
    },
    cycles: {
      monthly: { multiplier: 1,    months: 1,  periodLabel: '/mo' },
      annual:  { multiplier: 0.8,  months: 12, periodLabel: '/mo' } // 20% flat discount
    },
    tariffs: {
      USD: { symbol: '$', rate: 1,     locale: 'en-US' },
      EUR: { symbol: '€', rate: 0.92,  locale: 'de-DE' },
      INR: { symbol: '₹', rate: 83.1,  locale: 'en-IN' }
    }
  };

  // ---- 2. Pure computation function ---------------------------------------
  function computePrice(tierKey, cycleKey, currencyKey) {
    var tier = PRICING_MATRIX.tiers[tierKey];
    var cycle = PRICING_MATRIX.cycles[cycleKey];
    var tariff = PRICING_MATRIX.tariffs[currencyKey];
    if (!tier || !cycle || !tariff) return null;

    var monthlyUsd = tier.base * cycle.multiplier;
    var converted = monthlyUsd * tariff.rate;

    // Round sensibly per currency (INR/whole-unit currencies: no decimals shown)
    var displayValue = currencyKey === 'INR'
      ? Math.round(converted)
      : Math.round(converted * 100) / 100;

    var annualTotal = displayValue * 12;

    return {
      symbol: tariff.symbol,
      amount: formatAmount(displayValue, currencyKey),
      period: cycle.periodLabel,
      sub: cycleKey === 'annual'
        ? 'Billed ' + tariff.symbol + formatAmount(Math.round(annualTotal), currencyKey) + ' yearly'
        : 'Billed monthly'
    };
  }

  function formatAmount(value, currencyKey) {
    if (currencyKey === 'INR') {
      // Indian numbering grouping (lakh/crore style) for authenticity
      return Number(value).toLocaleString('en-IN');
    }
    return Number.isInteger(value) ? String(value) : value.toFixed(2);
  }

  // ---- 3. State ------------------------------------------------------------
  var state = {
    cycle: 'monthly',
    currency: 'USD'
  };

  // ---- 4. Resolve isolated target text nodes (ONCE, at init) ---------------
  // Each card's editable fields are cached by reference so subsequent
  // updates never query the DOM tree or touch any ancestor node.
  var cardTargets = [];

  function cacheTargets() {
    var cards = document.querySelectorAll('.price-card');
    cards.forEach(function (card) {
      var tierKey = card.getAttribute('data-tier');
      cardTargets.push({
        tier: tierKey,
        symbolEl: card.querySelector('[data-field="symbol"]'),
        amountEl: card.querySelector('[data-field="amount"]'),
        periodEl: card.querySelector('[data-field="period"]'),
        subEl: card.querySelector('[data-field="sub"]')
      });
    });
  }

  // ---- 5. Isolated update — text node writes only, no layout-level churn ---
  function updateAllCards() {
    for (var i = 0; i < cardTargets.length; i++) {
      var t = cardTargets[i];
      var result = computePrice(t.tier, state.cycle, state.currency);
      if (!result) continue;

      // Direct textContent assignment: triggers no component re-render,
      // no reconciliation, no className changes on parents/siblings.
      if (t.symbolEl.textContent !== result.symbol) t.symbolEl.textContent = result.symbol;
      if (t.amountEl.textContent !== result.amount) t.amountEl.textContent = result.amount;
      if (t.periodEl.textContent !== result.period) t.periodEl.textContent = result.period;
      if (t.subEl.textContent !== result.sub) t.subEl.textContent = result.sub;
    }
  }

  // ---- 6. Controls -----------------------------------------------------------
  function initToggle() {
    var toggle = document.querySelector('.toggle');
    if (!toggle) return;
    var options = toggle.querySelectorAll('.toggle__option');

    toggle.addEventListener('click', function (e) {
      var btn = e.target.closest('.toggle__option');
      if (!btn) return;
      var cycle = btn.getAttribute('data-cycle');
      if (cycle === state.cycle) return;

      state.cycle = cycle;

      // Toggle active visual state — scoped strictly to the toggle control,
      // never touches .pricing__grid or any .price-card.
      options.forEach(function (opt) {
        var isActive = opt === btn;
        opt.classList.toggle('is-active', isActive);
        opt.setAttribute('aria-pressed', String(isActive));
      });

      updateAllCards();
    });
  }

  function initCurrencySelect() {
    var select = document.getElementById('currencySelect');
    if (!select) return;
    select.addEventListener('change', function () {
      state.currency = select.value;
      updateAllCards();
    });
  }

  // ---- 7. Init ---------------------------------------------------------------
  function init() {
    cacheTargets();
    updateAllCards(); // populate from matrix on load — no hardcoded HTML values
    initToggle();
    initCurrencySelect();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
