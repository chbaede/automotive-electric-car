/**
 * EV Global Hub — application logic.
 *
 * Architecture
 * - data.js : EV_DATA, REGIONS, QUARTERS, BRAND_QUARTERLY_SUMMARY, EXCHANGE_RATES
 * - i18n.js : I18N UI strings (ko / en)
 * - app.js  : state, memoized period-sales lookup, delegated events ([data-action]), and rendering.
 */
(() => {
  "use strict";

  const CHART_JS_SRC = "https://cdn.jsdelivr.net/npm/chart.js@4.4.3/dist/chart.umd.min.js";
  const PREFS_KEY = "evhub:prefs";
  const MAX_COMPARE = 4;
  const NEW_LAUNCH_YEAR = 2026;
  const CARD_BATCH = 12;
  const PERIOD_ORDER = [
    "2026 Q3", "2026 Q2", "2026 Q1",
    "2025 YEAR", "2025 Q4", "2025 Q3", "2025 Q2", "2025 Q1",
    "2024 YEAR", "2024 Q4", "2024 Q3", "2024 Q2", "2024 Q1", "ALL"
  ];
  const CURRENCY_ORDER = ["local", "krw", "usd"];
  const ORIGIN_COLORS = {
    US: "#2563eb",
    CN: "#dc2626",
    KR: "#059669",
    DE: "#d97706",
    JP: "#4f46e5"
  };
  const QUICK_FILTERS = { new: "onlyNew", "800v": "only800V", fcev: "onlyFcev", best: "onlyBestSeller" };

  // Minimal 14px SVG icons (no emoji chrome)
  const ICON = {
    sun: `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41"/></svg>`,
    moon: `<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>`,
    ext: `<svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><path d="M15 3h6v6"/><path d="M10 14L21 3"/></svg>`,
    chev: `<svg class="w-3.5 h-3.5 transition-transform group-open/det:rotate-180 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9l6 6 6-6"/></svg>`
  };

  // Pre-encoded SVG silhouette fallbacks (computed once)
  const FALLBACK_SVGS = Object.fromEntries(
    Object.entries({
      SUV: "M55 128 L82 84 C90 72 104 66 125 66 L235 66 C255 66 272 75 284 90 L318 98 C332 102 342 112 344 128 Z",
      SEDAN: "M50 128 L88 90 C102 76 120 72 145 72 L225 72 C248 72 268 82 285 96 L325 104 C338 108 345 116 346 128 Z",
      TRUCK: "M48 128 L68 78 L195 78 L212 100 L338 100 L344 128 Z"
    }).map(([seg, body]) => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 180"><rect width="400" height="180" fill="#e5e7eb"/><path d="${body}" fill="#cbd5e1" stroke="#64748b" stroke-width="3" stroke-linejoin="round"/><circle cx="115" cy="130" r="19" fill="#f8fafc" stroke="#64748b" stroke-width="4"/><circle cx="285" cy="130" r="19" fill="#f8fafc" stroke="#64748b" stroke-width="4"/></svg>`;
      return [seg, `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`];
    })
  );

  // Pre-computed immutable indexes (built once at startup)
  const EV_BY_ID = new Map(EV_DATA.map(ev => [ev.id, ev]));
  const ALL_ORIGIN_CODES = Object.keys(REGIONS).filter(k => k !== "ALL");
  const NON_CN_CODES = ALL_ORIGIN_CODES.filter(k => k !== "CN");
  const REGION_COUNTS = Object.fromEntries(
    ALL_ORIGIN_CODES.map(code => [code, EV_DATA.filter(e => e.origin === code).length])
  );
  const NO_CN_COUNT = EV_DATA.length - (REGION_COUNTS.CN || 0);
  const formatLaunchDate = ev =>
    ev.releaseMonth ? `${ev.releaseYear}.${String(ev.releaseMonth).padStart(2, "0")}` : String(ev.releaseYear);
  const releaseDateValue = ev => ev.releaseYear * 100 + (ev.releaseMonth || 0);
  const SEARCH_INDEX = new Map(
    EV_DATA.map(ev => [
      ev.id,
      [
        ev.brand, ev.brandKo, ev.name, ev.nameKo, ev.nameEn, ev.segment, ev.segmentEn,
        ev.badge, ev.badgeEn, ev.specs.batteryType, String(ev.releaseYear), formatLaunchDate(ev),
        ...(ev.highlights || []), ...(ev.highlightsEn || [])
      ].filter(Boolean).join(" ").toLowerCase()
    ])
  );

  const $ = id => document.getElementById(id);
  const isNewModel = ev => ev.releaseYear >= NEW_LAUNCH_YEAR;
  const isFCEV = ev => ev.powertrain === "FCEV";
  const energyText = ev =>
    isFCEV(ev)
      ? ev.specs.batteryKwh >= 10
        ? `${ev.specs.hydrogenKg}kg H₂ + ${ev.specs.batteryKwh}kWh`
        : `${ev.specs.hydrogenKg}kg H₂`
      : `${ev.specs.batteryKwh}kWh ${ev.specs.batteryType || ""}`.trim();
  const chargeMetaText = ev => (isFCEV(ev) ? "700 bar H₂" : `${ev.specs.chargingKw}kW · ${ev.specs.architectureV}V`);

  // ---------------------------------------------------------------- state
  const prefs = loadPrefs();
  const urlLang = new URLSearchParams(location.search).get("lang");

  const state = {
    lang: urlLang === "en" || urlLang === "ko" ? urlLang : prefs.lang || "ko",
    theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
    period: "2026 Q3",
    selectedRegions: new Set(),
    selectedBrands: new Set(),
    segment: "ALL",
    searchQuery: "",
    sortBy: "year-desc",
    only800V: false,
    onlyNew: false,
    onlyFcev: false,
    onlyBestSeller: false,
    currencyMode: CURRENCY_ORDER.includes(prefs.currencyMode) ? prefs.currencyMode : "local",
    activeView: "cards",
    compareIds: ["mercedes-glc-eq", "mercedes-cla-ev", "bmw-ix3-neue-klasse", "tesla-model-y-juniper"]
  };

  const charts = {};
  const periodSalesCache = new Map();
  let chartJsPromise = null;
  let staticKoAbout = null;
  let currentCardList = [];
  let renderedCardCount = 0;
  let sentinelObserver = null;

  // ---------------------------------------------------------------- helpers
  function loadPrefs() {
    try {
      return JSON.parse(localStorage.getItem(PREFS_KEY)) || {};
    } catch {
      return {};
    }
  }

  function savePrefs() {
    try {
      localStorage.setItem(
        PREFS_KEY,
        JSON.stringify({ lang: state.lang, theme: state.theme, currencyMode: state.currencyMode })
      );
    } catch {
      /* private mode */
    }
  }

  const t = () => I18N[state.lang];
  const isKo = () => state.lang === "ko";
  const brandLabel = ev => (isKo() ? ev.brandKo : ev.brand);
  const subName = ev => (isKo() ? ev.nameKo : ev.nameEn || ev.name);
  const segmentLabel = ev => (isKo() ? ev.segment : ev.segmentEn || ev.segment);
  const highlights = ev => (isKo() ? ev.highlights : ev.highlightsEn || ev.highlights);
  const officialLink = ev => (isKo() ? ev.officialUrlKo || ev.officialUrl : ev.officialUrl || ev.officialUrlKo);
  const regionLabel = code => (isKo() ? REGIONS[code].labelKo : REGIONS[code].labelEn);
  const periodLabel = (p = state.period) => t().periodShort[p] || p;
  const fmt = n => n.toLocaleString("en-US");

  function getPeriodSalesMap(period = state.period) {
    let map = periodSalesCache.get(period);
    if (!map) {
      map = new Map();
      const targetQuarters =
        period === "ALL" ? QUARTERS
        : period.endsWith("YEAR") ? QUARTERS.filter(q => q.startsWith(period.slice(0, 4)))
        : [period];
      for (const ev of EV_DATA) {
        let sum = 0;
        for (const q of targetQuarters) sum += ev.quarterlySales[q] || 0;
        map.set(ev.id, sum);
      }
      periodSalesCache.set(period, map);
    }
    return map;
  }

  function salesFor(ev, period = state.period) {
    return getPeriodSalesMap(period).get(ev.id) || 0;
  }

  function byPrice(market) {
    return (a, b) => (a.prices[market] ?? Infinity) - (b.prices[market] ?? Infinity);
  }

  // On any tie under the active sort condition, prioritize Mercedes-Benz first
  const benzFirst = (a, b) => Number(b.brand === "Mercedes-Benz") - Number(a.brand === "Mercedes-Benz");
  const withTieBreak = primary => (a, b) => primary(a, b) || benzFirst(a, b) || salesFor(b) - salesFor(a);

  const SORTERS = {
    "year-desc": withTieBreak((a, b) => releaseDateValue(b) - releaseDateValue(a)),
    "sales-desc": withTieBreak((a, b) => salesFor(b) - salesFor(a)),
    "range-desc": withTieBreak((a, b) => b.specs.rangeKm - a.specs.rangeKm),
    "power-desc": withTieBreak((a, b) => b.specs.powerHp - a.specs.powerHp),
    "accel-asc": withTieBreak((a, b) => a.specs.zeroToHundred - b.specs.zeroToHundred),
    "charge-asc": withTieBreak((a, b) => a.specs.chargeTimeMin - b.specs.chargeTimeMin),
    "price-kr-asc": withTieBreak(byPrice("kr")),
    "price-us-asc": withTieBreak(byPrice("us")),
    "price-cn-asc": withTieBreak(byPrice("cn")),
    "price-eu-asc": withTieBreak(byPrice("eu"))
  };

  function qoqChange(ev, period = state.period) {
    const idx = QUARTERS.indexOf(period);
    if (idx <= 0) return null;
    const prev = ev.quarterlySales[QUARTERS[idx - 1]] || 0;
    const curr = ev.quarterlySales[period] || 0;
    if (prev === 0) return curr > 0 ? "NEW" : null;
    return ((curr - prev) / prev) * 100;
  }

  function toUSD(amount, market) {
    if (amount == null) return null;
    switch (market) {
      case "us": return amount;
      case "cn": return amount / EXCHANGE_RATES.CNY;
      case "kr": return (amount * 10000) / EXCHANGE_RATES.KRW;
      case "eu": return amount / EXCHANGE_RATES.EUR;
      default: return null;
    }
  }

  function formatManWon(manWon, approx) {
    const prefix = approx ? "~" : "";
    if (manWon >= 10000) {
      const eok = Math.floor(manWon / 10000);
      const man = manWon % 10000;
      return `${prefix}${eok}억${man ? ` ${fmt(man)}만` : ""}`;
    }
    return `${prefix}${fmt(manWon)}만`;
  }

  function formatPrice(amount, market) {
    if (amount == null) return `<span class="text-neutral-300 dark:text-neutral-600">${t().notReleased}</span>`;
    const mode = state.currencyMode;
    if (mode === "usd") return `~$${fmt(Math.round(toUSD(amount, market)))}`;
    if (mode === "krw") {
      const manWon = market === "kr" ? amount : Math.round((toUSD(amount, market) * EXCHANGE_RATES.KRW) / 10000);
      const approx = market !== "kr";
      return isKo() ? formatManWon(manWon, approx) : `${approx ? "~" : ""}₩${(manWon / 100).toFixed(1)}M`;
    }
    if (market === "us") return `$${fmt(amount)}`;
    if (market === "cn") return `¥${fmt(amount)}`;
    if (market === "eu") return `€${fmt(amount)}`;
    return isKo() ? formatManWon(amount, false) : `₩${(amount / 100).toFixed(1)}M`;
  }

  function avgUSDPrice(ev) {
    const list = ["us", "cn", "kr", "eu"].map(m => toUSD(ev.prices[m], m)).filter(v => v != null);
    return list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null;
  }

  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  function optionsHtml(entries, selected) {
    return entries.map(([v, l]) => `<option value="${v}"${v === selected ? " selected" : ""}>${l}</option>`).join("");
  }

  // ---------------------------------------------------------------- data selection
  function isRegionMatch(origin) {
    return state.selectedRegions.size === 0 || state.selectedRegions.has(origin);
  }

  function isExcludeChinaPresetActive() {
    return (
      state.selectedRegions.size === NON_CN_CODES.length &&
      NON_CN_CODES.every(code => state.selectedRegions.has(code)) &&
      !state.selectedRegions.has("CN")
    );
  }

  function getFilteredEVs() {
    const q = state.searchQuery.trim().toLowerCase();
    getPeriodSalesMap(state.period); // warm O(1) cache before sort
    return EV_DATA.filter(ev => {
      if (!isRegionMatch(ev.origin)) return false;
      if (state.selectedBrands.size && !state.selectedBrands.has(ev.brand)) return false;
      if (state.segment !== "ALL" && ev.segmentCode !== state.segment) return false;
      if (state.only800V && (isFCEV(ev) || ev.specs.architectureV < 800)) return false;
      if (state.onlyNew && !isNewModel(ev)) return false;
      if (state.onlyFcev && !isFCEV(ev)) return false;
      if (state.onlyBestSeller && !ev.isBestSeller) return false;
      if (q && !SEARCH_INDEX.get(ev.id).includes(q)) return false;
      return true;
    }).sort(SORTERS[state.sortBy] || SORTERS["year-desc"]);
  }

  // ---------------------------------------------------------------- static / language UI
  function renderLanguage() {
    const d = t();
    document.documentElement.lang = state.lang;
    document.title = d.meta.title;
    document.querySelector('meta[name="description"]').setAttribute("content", d.meta.description);

    $("heroTitle").textContent = d.heroTitle;
    $("heroSub").textContent = d.heroSub;
    $("periodLabelText").textContent = d.periodLabel;
    $("globalPeriodSelect").setAttribute("aria-label", d.periodLabel);
    $("langToggleLabel").textContent = d.langToggle;
    $("searchInput").placeholder = d.searchPlaceholder;
    $("searchInput").setAttribute("aria-label", d.searchPlaceholder);
    $("sortSelect").setAttribute("aria-label", d.sortLabel);

    $("globalPeriodSelect").innerHTML = optionsHtml(PERIOD_ORDER.map(p => [p, d.periods[p]]), state.period);
    $("sortSelect").innerHTML = optionsHtml(Object.entries(d.sortOptions), state.sortBy);
    $("segmentFilter").innerHTML = optionsHtml(Object.entries(d.segments), state.segment);

    $("filter800V").textContent = d.filter800V;
    $("filterFcevOnly").textContent = d.filterFcevOnly;
    $("filterNewOnly").textContent = d.filterNewOnly;
    $("filterBestOnly").textContent = d.filterBestOnly;
    $("resetFiltersBtn").textContent = d.resetBtn;

    $("tabCardsLabel").textContent = d.tabCards;
    $("tabTableLabel").textContent = d.tabTable;
    $("tabChartsLabel").textContent = d.tabCharts;

    $("chartSalesSub").textContent = d.chartSalesSub;
    $("chartBrandTitle").textContent = d.chartBrandTitle;
    $("chartBrandSub").textContent = d.chartBrandSub;
    $("chartPriceTitle").textContent = d.chartPriceTitle;
    $("chartPriceSub").textContent = d.chartPriceSub;
    $("chartScatterTitle").textContent = d.chartScatterTitle;
    $("chartScatterSub").textContent = d.chartScatterSub;

    $("sponsoredLabel").textContent = d.sponsored;
    $("aboutSection").innerHTML = d.aboutHtml || staticKoAbout;
    $("footnoteSection").innerHTML = d.footnoteHtml;

    $("clearCompareBtn").textContent = d.clearBtn;
    $("openCompareBtnText").textContent = d.openCompareBtn;
    $("modalTitle").textContent = d.modalTitle;
    $("modalSub").textContent = d.modalSub;
    $("closeCompareModalBtn").setAttribute("aria-label", d.closeModal);
  }

  function renderToolbarState() {
    const d = t();
    const dark = state.theme === "dark";
    $("themeToggleIcon").innerHTML = dark ? ICON.sun : ICON.moon;
    $("themeToggleLabel").textContent = d.themeLabels[state.theme];
    $("currencyToggleLabel").textContent = d.currencyLabels[state.currencyMode];
    $("currencyToggleShortLabel").textContent = d.currencyShortLabels[state.currencyMode];
    document.querySelector('meta[name="theme-color"]').setAttribute("content", dark ? "#0e1014" : "#f5f6f8");

    Object.entries(QUICK_FILTERS).forEach(([key, prop]) => {
      const btn = document.querySelector(`[data-action="quick"][data-key="${key}"]`);
      btn.classList.toggle("active", state[prop]);
      btn.setAttribute("aria-pressed", String(state[prop]));
    });

    document.querySelectorAll('[data-action="view"]').forEach(btn => {
      const active = btn.dataset.view === state.activeView;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    ["cards", "table", "charts"].forEach(v => $(`view-${v}`).classList.toggle("hidden", v !== state.activeView));
    if (state.activeView !== "cards") $("cardsSentinel").classList.add("hidden");
  }

  // ---------------------------------------------------------------- filters
  function renderRegionPills() {
    const d = t();
    const allActive = state.selectedRegions.size === 0;
    const noCnActive = isExcludeChinaPresetActive();

    const allBtnHtml = `
      <button type="button" data-action="region" data-region="ALL" aria-pressed="${allActive}"
        class="region-pill ${allActive ? "active" : ""}">
        <span>${regionLabel("ALL")}</span>
        <span class="opacity-65 tabular-nums">${EV_DATA.length}</span>
      </button>`;

    const noCnBtnHtml = `
      <button type="button" data-action="region-preset" data-preset="NO_CN" aria-pressed="${noCnActive}"
        class="region-pill ${noCnActive ? "active" : ""}" title="${d.multiRegionHint}">
        <span>${d.excludeCNChip}</span>
        <span class="opacity-65 tabular-nums">${NO_CN_COUNT}</span>
      </button>`;

    const countryBtnsHtml = ALL_ORIGIN_CODES.map(code => {
      const active = state.selectedRegions.has(code);
      return `
        <button type="button" data-action="region" data-region="${code}" aria-pressed="${active}"
          class="region-pill ${active ? "active" : ""}" title="${d.multiRegionHint}">
          <span aria-hidden="true">${REGIONS[code].flag}</span><span>${regionLabel(code)}</span>
          <span class="opacity-65 tabular-nums">${REGION_COUNTS[code]}</span>
        </button>`;
    }).join("");

    $("regionFilterGroup").innerHTML = allBtnHtml + noCnBtnHtml + countryBtnsHtml;
  }

  function renderBrandChips() {
    const brands = new Map();
    for (const e of EV_DATA) {
      if (!isRegionMatch(e.origin)) continue;
      const entry = brands.get(e.brand) || { brand: e.brand, brandKo: e.brandKo, count: 0 };
      entry.count += 1;
      brands.set(e.brand, entry);
    }

    const allActive = state.selectedBrands.size === 0;
    $("brandFilterGroup").innerHTML =
      `<button type="button" data-action="brand" data-brand="" aria-pressed="${allActive}"
        class="brand-chip ${allActive ? "active" : ""}">${t().allBrandsChip}</button>` +
      [...brands.values()]
        .map(b => {
          const active = state.selectedBrands.has(b.brand);
          return `
            <button type="button" data-action="brand" data-brand="${b.brand}" aria-pressed="${active}"
              class="brand-chip ${active ? "active" : ""}">
              <span>${isKo() ? b.brandKo : b.brand}</span><span class="opacity-55 tabular-nums text-[11px]">${b.count}</span>
            </button>`;
        })
        .join("");
  }

  // ---------------------------------------------------------------- unified benchmark strip (single pass)
  function renderKPIs(list) {
    const d = t().kpi;
    const pool = list.length ? list : EV_DATA;
    const p = periodLabel();

    let seller = pool[0], sellerVal = salesFor(pool[0]);
    let range = pool[0], accel = pool[0];
    const chargePool = pool.some(ev => !isFCEV(ev)) ? pool.filter(ev => !isFCEV(ev)) : pool;
    let charge = chargePool[0];

    for (let i = 1; i < pool.length; i++) {
      const ev = pool[i];
      const s = salesFor(ev);
      if (s > sellerVal) { seller = ev; sellerVal = s; }
      if (ev.specs.rangeKm > range.specs.rangeKm) range = ev;
      if (ev.specs.zeroToHundred < accel.specs.zeroToHundred) accel = ev;
    }
    for (let i = 1; i < chargePool.length; i++) {
      if (chargePool[i].specs.chargeTimeMin < charge.specs.chargeTimeMin) charge = chargePool[i];
    }

    const chargeValText = isFCEV(charge)
      ? `${charge.specs.chargeTimeMin} min · 700 bar H₂`
      : d.chargeVal(charge.specs.chargeTimeMin, charge.specs.architectureV, charge.specs.chargingKw);

    const items = [
      { title: d.salesTitle(p), ev: seller, val: d.salesVal(fmt(sellerVal)) },
      { title: d.rangeTitle, ev: range, val: `${range.specs.rangeKm} km (${range.rangeCycle})` },
      { title: d.accelTitle, ev: accel, val: d.accelVal(accel.specs.zeroToHundred, accel.specs.powerHp) },
      { title: isFCEV(charge) ? d.metricH2Refuel : d.chargeTitle, ev: charge, val: chargeValText }
    ];

    $("kpiSection").innerHTML = items
      .map(c => `
        <div class="bg-white dark:bg-[#161920] px-3 py-2.5 sm:px-4 sm:py-3.5">
          <div class="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">${c.title}</div>
          <div class="mt-0.5 text-xs sm:text-sm font-semibold text-neutral-950 dark:text-white truncate">${brandLabel(c.ev)} ${c.ev.name}</div>
          <div class="mt-0.5 text-[11px] sm:text-xs font-medium text-blue-600 dark:text-blue-400 tabular-nums truncate">${c.val}</div>
        </div>`)
      .join("");
  }

  // ---------------------------------------------------------------- cards view
  function sparkline(ev) {
    const quarters = QUARTERS.slice(-7);
    const vals = quarters.map(q => ev.quarterlySales[q] || 0);
    const max = Math.max(...vals, 1);
    return `<div class="flex items-end gap-0.5 h-5 w-16 shrink-0" aria-hidden="true">${quarters
      .map((q, i) => {
        const h = Math.max(15, Math.round((vals[i] / max) * 100));
        const color = q === state.period ? "bg-blue-600 dark:bg-blue-400" : "bg-neutral-300 dark:bg-neutral-700";
        return `<div class="flex-1 h-full flex items-end" title="${q}: ${fmt(vals[i])}"><div class="w-full rounded-[1px] ${color}" style="height:${h}%"></div></div>`;
      })
      .join("")}</div>`;
  }

  function priceCell(flag, label, amount, market) {
    return `
      <div class="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-md bg-neutral-50 dark:bg-[#11141a] border border-neutral-100 dark:border-[#222730]">
        <span class="text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0"><span aria-hidden="true">${flag}</span> ${label}</span>
        <span class="text-xs font-medium text-neutral-900 dark:text-neutral-100 tabular-nums truncate">${formatPrice(amount, market)}</span>
      </div>`;
  }

  const COMPARE_CARD_ON = ["border-blue-600", "dark:border-blue-500", "ring-1", "ring-blue-600/20"];
  const COMPARE_CARD_OFF = ["border-neutral-200/90", "dark:border-[#262b35]"];
  const COMPARE_BTN_CARD_ON = "px-3 py-1.5 rounded-lg text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 transition-colors";
  const COMPARE_BTN_CARD_OFF = "px-3 py-1.5 rounded-lg text-xs font-medium border border-neutral-200 dark:border-[#2a303c] text-neutral-700 dark:text-neutral-300 hover:border-neutral-400 hover:text-neutral-950 dark:hover:text-white transition-colors";
  const COMPARE_BTN_TABLE_ON = "px-2 py-1 rounded text-[11px] font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-950";
  const COMPARE_BTN_TABLE_OFF = "px-2 py-1 rounded text-[11px] font-medium border border-neutral-200 dark:border-[#2a303c] text-neutral-700 dark:text-neutral-300 hover:border-neutral-400";

  function cardHtml(ev, index) {
    const d = t();
    const origin = REGIONS[ev.origin];
    const sales = salesFor(ev);
    const qoq = qoqChange(ev);
    const selected = state.compareIds.includes(ev.id);
    const url = officialLink(ev);
    const imgSrc = ev.imageUrl || FALLBACK_SVGS[ev.segmentCode] || FALLBACK_SVGS.SUV;
    const imgLoadAttrs = index < 3 ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';

    let qoqHtml = "";
    if (qoq === "NEW") {
      qoqHtml = `<span class="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">${d.newLaunchBadge}</span>`;
    } else if (typeof qoq === "number") {
      const cls = qoq >= 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400";
      qoqHtml = `<span class="text-[11px] tabular-nums ${cls}">${qoq >= 0 ? "+" : ""}${qoq.toFixed(1)}%</span>`;
    }

    return `
      <article data-card-id="${ev.id}" class="ev-card cv-auto ${(selected ? COMPARE_CARD_ON : COMPARE_CARD_OFF).join(" ")}">
        <div>
          <!-- Unobstructed Vehicle Photo -->
          <div class="relative aspect-[16/10] w-full ${ev.imageFit === "contain" ? "bg-neutral-100 dark:bg-[#1e232d]" : "bg-neutral-100 dark:bg-[#0e1014]"} overflow-hidden">
            <img
              src="${imgSrc}"
              alt="${brandLabel(ev)} ${ev.name}"
              width="640"
              height="400"
              ${imgLoadAttrs}
              decoding="async"
              referrerpolicy="no-referrer"
              data-seg="${ev.segmentCode}"
              class="w-full h-full ${ev.imageFit === "contain" ? "object-contain p-3" : "object-cover object-center"}"
            />
            <span class="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/65 text-white text-[11px] font-semibold tabular-nums">${index + 1}</span>
            <div class="absolute top-2.5 right-2.5 flex items-center gap-1">
              ${isFCEV(ev) ? `<span class="px-2 py-0.5 rounded-md bg-teal-600 text-white text-[10px] font-semibold tracking-wide">H₂ FCEV</span>` : ""}
              ${isNewModel(ev) ? `<span class="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-semibold tracking-wide">2026 NEW</span>` : ""}
            </div>
          </div>

          <!-- Card Body -->
          <div class="p-4 space-y-3.5">
            <!-- Identity -->
            <div>
              <div class="flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                <span class="truncate"><span aria-hidden="true">${origin.flag}</span> ${brandLabel(ev)} · ${segmentLabel(ev)}</span>
                <span class="tabular-nums shrink-0">${d.launchMeta(formatLaunchDate(ev))}${ev.specs.lengthMm ? ` · ${fmt(ev.specs.lengthMm)}mm` : ""}</span>
              </div>
              <h3 class="mt-1 text-base font-bold text-neutral-950 dark:text-white leading-snug">${ev.name}</h3>
              <p class="text-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">${subName(ev)}</p>
            </div>

            <!-- 3-Column Tabular Key Specs -->
            <div class="grid grid-cols-3 divide-x divide-neutral-200/80 dark:divide-[#262b35] border-y border-neutral-100 dark:border-[#222730] py-2.5 text-left">
              <div class="pr-2">
                <div class="text-[10px] text-neutral-400 dark:text-neutral-500">${d.metricRange}</div>
                <div class="text-sm font-bold text-neutral-950 dark:text-white tabular-nums mt-0.5">${ev.specs.rangeKm} km</div>
                <div class="text-[10px] text-neutral-500 dark:text-neutral-400 tabular-nums truncate">${ev.rangeCycle} · ${energyText(ev)}</div>
              </div>
              <div class="px-2">
                <div class="text-[10px] text-neutral-400 dark:text-neutral-500">${isFCEV(ev) ? d.metricH2Refuel : d.metricCharge}</div>
                <div class="text-sm font-bold text-neutral-950 dark:text-white tabular-nums mt-0.5">${ev.specs.chargeTimeMin} min</div>
                <div class="text-[10px] text-neutral-500 dark:text-neutral-400 tabular-nums truncate">${chargeMetaText(ev)}</div>
              </div>
              <div class="pl-2">
                <div class="text-[10px] text-neutral-400 dark:text-neutral-500">${d.metricPerf}</div>
                <div class="text-sm font-bold text-neutral-950 dark:text-white tabular-nums mt-0.5">${ev.specs.zeroToHundred}s</div>
                <div class="text-[10px] text-neutral-500 dark:text-neutral-400 tabular-nums truncate">${ev.specs.powerHp}hp · ${ev.specs.drivetrain}</div>
              </div>
            </div>

            <!-- 4-Region Price Matrix -->
            <div class="grid grid-cols-2 gap-1.5">
              ${priceCell("🇰🇷", d.marketKR, ev.prices.kr, "kr")}
              ${priceCell("🇺🇸", d.marketUS, ev.prices.us, "us")}
              ${priceCell("🇨🇳", d.marketCN, ev.prices.cn, "cn")}
              ${priceCell("🇪🇺", d.marketEU, ev.prices.eu, "eu")}
            </div>

            <!-- Sales & Sparkline -->
            <div class="flex items-center justify-between gap-2 text-xs">
              <div class="flex items-baseline gap-1.5 min-w-0">
                <span class="text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0">${d.salesLabel(periodLabel())}</span>
                <span class="font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums truncate">${sales > 0 ? `${fmt(sales)}${d.unitsSuffix}` : d.preRelease}</span>
                ${qoqHtml}
              </div>
              ${sparkline(ev)}
            </div>

            <!-- Collapsible Highlights & Spec Source (Zero JS, keeps grid clean) -->
            <details class="card-details group/det border-t border-neutral-100 dark:border-[#222730] pt-2.5">
              <summary class="flex items-center justify-between text-[11px] font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200 cursor-pointer select-none">
                <span>${d.detailsToggle}</span>
                ${ICON.chev}
              </summary>
              <ul class="mt-2 space-y-1 text-[11px] text-neutral-600 dark:text-neutral-400 leading-relaxed">
                ${highlights(ev).map(h => `<li class="flex items-start gap-1.5"><span class="text-neutral-400">–</span><span>${h}</span></li>`).join("")}
              </ul>
              <p class="mt-2 text-[10px] text-neutral-400 dark:text-neutral-500">${ev.sourceNote}</p>
            </details>
          </div>
        </div>

        <!-- Card Footer -->
        <div class="px-4 py-2.5 border-t border-neutral-100 dark:border-[#222730] bg-neutral-50/70 dark:bg-[#11141a]/70 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            ${url ? `
              <a href="${url}" target="_blank" rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 hover:text-blue-600 dark:text-neutral-400 dark:hover:text-blue-400 transition-colors truncate">
                <span>${d.officialSiteBtn}</span>${ICON.ext}
              </a>` : ""}
            ${ev.specs.v2l ? `<span class="px-1.5 py-0.5 rounded bg-neutral-200/70 dark:bg-[#222730] text-[10px] font-medium text-neutral-600 dark:text-neutral-300 shrink-0">V2L</span>` : ""}
          </div>
          <button type="button" data-action="compare" data-context="card" data-id="${ev.id}" aria-pressed="${selected}"
            class="${selected ? COMPARE_BTN_CARD_ON : COMPARE_BTN_CARD_OFF} shrink-0">
            ${selected ? d.btnCompareSelected : d.btnCompareAdd}
          </button>
        </div>
      </article>`;
  }

  function updateCardsSentinel() {
    const sentinel = $("cardsSentinel");
    const remaining = currentCardList.length - renderedCardCount;
    if (state.activeView === "cards" && remaining > 0) {
      $("loadMoreBtn").textContent = t().loadMoreBtn(remaining);
      sentinel.classList.remove("hidden");
    } else {
      sentinel.classList.add("hidden");
    }
  }

  function appendNextCardBatch() {
    if (renderedCardCount >= currentCardList.length) return;
    const nextEnd = Math.min(renderedCardCount + CARD_BATCH, currentCardList.length);
    const html = currentCardList
      .slice(renderedCardCount, nextEnd)
      .map((ev, offset) => cardHtml(ev, renderedCardCount + offset))
      .join("");
    $("view-cards").insertAdjacentHTML("beforeend", html);
    renderedCardCount = nextEnd;
    updateCardsSentinel();
  }

  function renderCards(list) {
    const d = t();
    currentCardList = list;
    renderedCardCount = 0;
    if (!list.length) {
      $("view-cards").innerHTML = `<div class="col-span-full surface rounded-xl p-12 text-center">
           <h3 class="text-sm font-semibold text-neutral-900 dark:text-white">${d.emptyTitle}</h3>
           <p class="text-xs text-neutral-500 dark:text-neutral-400 mt-1">${d.emptySub}</p>
         </div>`;
      updateCardsSentinel();
      return;
    }
    $("view-cards").innerHTML = "";
    appendNextCardBatch();
  }

  // ---------------------------------------------------------------- table view
  function renderTable(list) {
    const d = t();
    const headers = [...d.tableHeaders];
    headers[3] = `${periodLabel()} ${headers[3]}`;
    const last = headers.length - 1;

    $("tableHeadRow").innerHTML = headers
      .map((h, i) => {
        const cls =
          i === 0 ? "px-3 sm:px-4 sticky left-0 bg-neutral-50 dark:bg-[#11141a] z-10 sticky-col-shadow"
          : i === 1 ? "px-3"
          : i === 2 ? "px-3 text-center"
          : i === 3 ? "px-3 text-right text-neutral-900 dark:text-white"
          : i === last ? "px-3 text-center"
          : "px-3 text-right";
        return `<th scope="col" class="py-3 ${cls}">${h}</th>`;
      })
      .join("");

    $("evTableBody").innerHTML = list
      .map((ev, idx) => {
        const origin = REGIONS[ev.origin];
        const sales = salesFor(ev);
        const selected = state.compareIds.includes(ev.id);
        const url = officialLink(ev);
        const imgSrc = ev.imageUrl || FALLBACK_SVGS[ev.segmentCode] || FALLBACK_SVGS.SUV;
        return `
          <tr class="hover:bg-neutral-50 dark:hover:bg-[#1b2029] transition-colors whitespace-nowrap">
            <th scope="row" class="py-2.5 px-3 sm:px-4 sticky left-0 bg-white dark:bg-[#161920] z-10 text-left font-normal sticky-col-shadow max-w-[165px] sm:max-w-none">
              <div class="flex items-center gap-2">
                <span class="w-4 text-center text-[11px] font-medium text-neutral-400 shrink-0">${idx + 1}</span>
                <img src="${imgSrc}" alt="${ev.name}" width="48" height="30" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-seg="${ev.segmentCode}"
                  class="w-12 h-7 rounded object-cover border border-neutral-200 dark:border-[#262b35] hidden sm:block shrink-0" />
                <div class="min-w-0">
                  <div class="font-semibold text-neutral-950 dark:text-white flex items-center gap-1.5">
                    <span class="truncate">${ev.name}</span>
                    ${isFCEV(ev) ? `<span class="px-1 py-0.5 rounded bg-teal-600 text-white text-[9px] font-semibold shrink-0">H₂</span>` : ""}
                    ${isNewModel(ev) ? `<span class="px-1 py-0.5 rounded bg-blue-600 text-white text-[9px] font-semibold shrink-0">NEW</span>` : ""}
                  </div>
                  <div class="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">${subName(ev)}</div>
                </div>
              </div>
            </th>
            <td class="py-2.5 px-3 text-neutral-700 dark:text-neutral-300"><span aria-hidden="true">${origin.flag}</span> ${brandLabel(ev)}</td>
            <td class="py-2.5 px-3 text-center text-neutral-600 dark:text-neutral-300">${formatLaunchDate(ev)}</td>
            <td class="py-2.5 px-3 text-right font-semibold text-neutral-950 dark:text-white">${sales > 0 ? `${fmt(sales)}${d.unitsSuffix}` : "—"}</td>
            <td class="py-2.5 px-3 text-right text-neutral-700 dark:text-neutral-300">${formatPrice(ev.prices.us, "us")}</td>
            <td class="py-2.5 px-3 text-right text-neutral-700 dark:text-neutral-300">${formatPrice(ev.prices.cn, "cn")}</td>
            <td class="py-2.5 px-3 text-right font-semibold text-neutral-950 dark:text-white">${formatPrice(ev.prices.kr, "kr")}</td>
            <td class="py-2.5 px-3 text-right text-neutral-700 dark:text-neutral-300">${formatPrice(ev.prices.eu, "eu")}</td>
            <td class="py-2.5 px-3 text-right text-neutral-700 dark:text-neutral-300">${energyText(ev)}</td>
            <td class="py-2.5 px-3 text-right font-semibold text-neutral-950 dark:text-white">${ev.specs.rangeKm} km <span class="text-[10px] font-normal text-neutral-400">${ev.rangeCycle}</span></td>
            <td class="py-2.5 px-3 text-right text-neutral-700 dark:text-neutral-300">${ev.specs.powerHp} hp</td>
            <td class="py-2.5 px-3 text-right text-neutral-700 dark:text-neutral-300">${ev.specs.zeroToHundred}s</td>
            <td class="py-2.5 px-3 text-right text-neutral-700 dark:text-neutral-300">${ev.specs.chargeTimeMin}m · ${chargeMetaText(ev)}</td>
            <td class="py-2.5 px-3 text-center">
              <div class="inline-flex items-center gap-1.5">
                ${url ? `<a href="${url}" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded text-[11px] font-medium text-neutral-600 hover:text-blue-600 dark:text-neutral-400 dark:hover:text-blue-400">${d.officialSiteShort}</a>` : ""}
                <button type="button" data-action="compare" data-context="table" data-id="${ev.id}" aria-pressed="${selected}"
                  class="${selected ? COMPARE_BTN_TABLE_ON : COMPARE_BTN_TABLE_OFF}">
                  ${selected ? d.btnTableSelected : d.btnTableAdd}
                </button>
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  // ---------------------------------------------------------------- charts view (Chart.js lazy-loaded)
  function loadChartJs() {
    if (window.Chart) return Promise.resolve();
    if (!chartJsPromise) {
      chartJsPromise = new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = CHART_JS_SRC;
        s.async = true;
        s.onload = resolve;
        s.onerror = () => {
          chartJsPromise = null;
          reject(new Error("Chart.js failed to load"));
        };
        document.head.appendChild(s);
      });
    }
    return chartJsPromise;
  }

  function drawChart(key, canvasId, config) {
    charts[key]?.destroy();
    charts[key] = new window.Chart($(canvasId), config);
  }

  async function renderCharts(list) {
    const d = t();
    $("chartSalesTitle").textContent = d.chartSalesTitle(periodLabel());
    if (!window.Chart) {
      $("chartLoading").textContent = d.chartLoading;
      $("chartLoading").classList.remove("hidden");
      try {
        await loadChartJs();
      } catch {
        return;
      }
      $("chartLoading").classList.add("hidden");
      if (state.activeView !== "charts") return;
    }

    const dark = state.theme === "dark";
    const tick = dark ? "#8d95a5" : "#5b616e";
    const label = dark ? "#f2f4f7" : "#111317";
    const grid = dark ? "rgba(255, 255, 255, 0.06)" : "rgba(17, 19, 23, 0.06)";
    const legend = size => ({ position: "bottom", labels: { color: label, boxWidth: 10, font: { size } } });
    const base = { responsive: true, maintainAspectRatio: false, animation: { duration: 250 } };

    // 1. Top 12 models
    const top12 = [...(list.length ? list : EV_DATA)].sort(SORTERS["sales-desc"]).slice(0, 12);
    drawChart("topBar", "topModelsBarChart", {
      type: "bar",
      data: {
        labels: top12.map(e => `${REGIONS[e.origin].flag} ${brandLabel(e)} ${e.name}`),
        datasets: [{ label: periodLabel(), data: top12.map(e => salesFor(e)), backgroundColor: top12.map(e => ORIGIN_COLORS[e.origin]), borderRadius: 4 }]
      },
      options: {
        ...base,
        indexAxis: "y",
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: tick }, grid: { color: grid } },
          y: { ticks: { color: label, font: { size: 11 } }, grid: { display: false } }
        }
      }
    });

    // 2. Automaker quarterly trend
    const activeBrandSummaries = Object.values(BRAND_QUARTERLY_SUMMARY).filter(info => isRegionMatch(info.origin));
    drawChart("brandLine", "brandTrendLineChart", {
      type: "line",
      data: {
        labels: QUARTERS,
        datasets: activeBrandSummaries.map(info => ({
          label: isKo() ? info.labelKo : info.labelEn,
          data: QUARTERS.map(q => info.sales[q]),
          borderColor: info.color,
          backgroundColor: info.color,
          tension: 0.25,
          borderWidth: 2,
          pointRadius: 2
        }))
      },
      options: {
        ...base,
        interaction: { mode: "index", intersect: false },
        plugins: { legend: legend(10) },
        scales: {
          x: { ticks: { color: tick, font: { size: 10 } }, grid: { color: grid } },
          y: { ticks: { color: tick }, grid: { color: grid }, title: { display: true, text: d.chartBrandYAxis, color: tick } }
        }
      }
    });

    // 3. 4-region price comparison
    const markets = [
      ["us", d.marketUS, "#2563eb"],
      ["cn", d.marketCN, "#dc2626"],
      ["kr", d.marketKR, "#059669"],
      ["eu", d.marketEU, "#d97706"]
    ];
    const multi = EV_DATA.filter(
      e => isRegionMatch(e.origin) && markets.filter(([m]) => e.prices[m] != null).length >= 3
    ).slice(0, 10);
    drawChart("regionalPrice", "regionalPriceBarChart", {
      type: "bar",
      data: {
        labels: multi.map(e => `${brandLabel(e)} ${e.name.split(" ")[0]}`),
        datasets: markets.map(([m, name, color]) => ({
          label: `${name} (USD)`,
          data: multi.map(e => (e.prices[m] != null ? Math.round(toUSD(e.prices[m], m)) : null)),
          backgroundColor: color
        }))
      },
      options: {
        ...base,
        plugins: { legend: legend(11) },
        scales: {
          x: { ticks: { color: label, font: { size: 10 } }, grid: { display: false } },
          y: { ticks: { color: tick, callback: v => `$${(v / 1000).toFixed(0)}k` }, grid: { color: grid } }
        }
      }
    });

    // 4. Price vs range scatter
    drawChart("scatter", "priceRangeScatterChart", {
      type: "scatter",
      data: {
        datasets: ALL_ORIGIN_CODES
          .filter(code => isRegionMatch(code))
          .map(code => ({
            label: `${REGIONS[code].flag} ${regionLabel(code)}`,
            data: EV_DATA.filter(e => e.origin === code && avgUSDPrice(e) != null).map(e => ({
              x: avgUSDPrice(e),
              y: e.specs.rangeKm,
              name: `${brandLabel(e)} ${e.name} (${e.rangeCycle})`
            })),
            backgroundColor: ORIGIN_COLORS[code],
            pointRadius: 5.5,
            pointHoverRadius: 8
          }))
      },
      options: {
        ...base,
        plugins: {
          legend: legend(11),
          tooltip: { callbacks: { label: ctx => `${ctx.raw.name}: ~$${fmt(ctx.raw.x)} / ${ctx.raw.y} km` } }
        },
        scales: {
          x: { title: { display: true, text: d.chartScatterX, color: tick }, ticks: { color: tick, callback: v => `$${(v / 1000).toFixed(0)}k` }, grid: { color: grid } },
          y: { title: { display: true, text: d.chartScatterY, color: tick }, ticks: { color: tick }, grid: { color: grid } }
        }
      }
    });
  }

  // ---------------------------------------------------------------- compare dock & modal
  function renderCompareDock() {
    const dock = $("compareDock");
    $("compareCountBadge").textContent = state.compareIds.length;
    dock.classList.toggle("translate-y-full", state.compareIds.length === 0);
    dock.toggleAttribute("inert", state.compareIds.length === 0);

    $("compareSlotList").innerHTML = state.compareIds
      .map(id => EV_BY_ID.get(id))
      .filter(Boolean)
      .map(ev => `
        <div class="flex items-center gap-1.5 bg-neutral-100 dark:bg-[#222730] rounded-lg px-2.5 py-1 text-xs shrink-0">
          <span aria-hidden="true">${REGIONS[ev.origin].flag}</span>
          <span class="font-medium text-neutral-900 dark:text-white">${brandLabel(ev)} ${ev.name}</span>
          <button type="button" data-action="compare" data-id="${ev.id}" aria-label="${t().removeCompare}" class="text-neutral-400 hover:text-neutral-900 dark:hover:text-white ml-0.5">✕</button>
        </div>`)
      .join("");
  }

  // Surgical in-place UI update when toggling compare (avoids rebuilding all 48 cards)
  function syncCompareUI(ids) {
    const d = t();
    for (const id of ids) {
      const selected = state.compareIds.includes(id);
      const card = document.querySelector(`[data-card-id="${id}"]`);
      if (card) {
        card.classList.remove(...(selected ? COMPARE_CARD_OFF : COMPARE_CARD_ON));
        card.classList.add(...(selected ? COMPARE_CARD_ON : COMPARE_CARD_OFF));
      }
      document.querySelectorAll(`[data-action="compare"][data-id="${id}"][data-context]`).forEach(btn => {
        btn.setAttribute("aria-pressed", String(selected));
        if (btn.dataset.context === "card") {
          btn.className = `${selected ? COMPARE_BTN_CARD_ON : COMPARE_BTN_CARD_OFF} shrink-0`;
          btn.textContent = selected ? d.btnCompareSelected : d.btnCompareAdd;
        } else {
          btn.className = selected ? COMPARE_BTN_TABLE_ON : COMPARE_BTN_TABLE_OFF;
          btn.textContent = selected ? d.btnTableSelected : d.btnTableAdd;
        }
      });
    }
    renderCompareDock();
  }

  function toggleCompare(id) {
    const idx = state.compareIds.indexOf(id);
    if (idx >= 0) {
      state.compareIds.splice(idx, 1);
    } else if (state.compareIds.length >= MAX_COMPARE) {
      alert(t().alertMax4);
      return;
    } else {
      state.compareIds.push(id);
    }
    syncCompareUI([id]);
  }

  function openCompareModal() {
    const d = t();
    const models = state.compareIds.map(id => EV_BY_ID.get(id)).filter(Boolean);
    if (models.length < 2) {
      alert(d.alertMin2);
      return;
    }

    const bestOf = (fn, pick) => pick(...models.map(fn));
    const rowLabel = text => `<th scope="row" class="py-2.5 px-3 sm:px-4 font-normal text-left text-neutral-500 dark:text-neutral-400 sticky left-0 bg-white dark:bg-[#161920] z-10 sticky-col-shadow">${text}</th>`;
    const row = (label, cellFn) => `<tr>${rowLabel(label)}${models.map(m => `<td class="py-2.5 px-3 sm:px-4 text-neutral-900 dark:text-neutral-100">${cellFn(m)}</td>`).join("")}</tr>`;
    const winRow = (label, valueFn, pick, renderFn) => {
      const best = bestOf(valueFn, pick);
      return row(label, m => {
        const isBest = valueFn(m) === best && valueFn(m) > 0;
        return `<span class="${isBest ? "text-blue-600 dark:text-blue-400 font-semibold" : ""}">${renderFn(m)}</span>`;
      });
    };
    const r = d.modalRows;

    $("compareModalBody").innerHTML = `
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse text-xs">
          <thead>
            <tr class="border-b border-neutral-200 dark:border-[#262b35]">
              <th scope="col" class="py-3 px-3 sm:px-4 text-neutral-400 font-medium w-28 sm:w-44 sticky left-0 bg-white dark:bg-[#161920] z-10 sticky-col-shadow">${r.metric}</th>
              ${models.map(m => {
                const imgSrc = m.imageUrl || FALLBACK_SVGS[m.segmentCode] || FALLBACK_SVGS.SUV;
                return `
                  <th scope="col" class="py-3 px-3 sm:px-4 min-w-[170px] sm:min-w-[190px] align-top">
                    <img src="${imgSrc}" alt="${m.name}" width="320" height="200" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-seg="${m.segmentCode}"
                      class="w-full aspect-[16/10] ${m.imageFit === "contain" ? "object-contain p-2 bg-neutral-100 dark:bg-[#1e232d]" : "object-cover"} rounded-lg mb-2.5 border border-neutral-200 dark:border-[#262b35]" />
                    <div class="text-[11px] font-normal text-neutral-500 dark:text-neutral-400"><span aria-hidden="true">${REGIONS[m.origin].flag}</span> ${brandLabel(m)} · ${segmentLabel(m)}</div>
                    <div class="text-sm font-bold text-neutral-950 dark:text-white mt-0.5">${m.name}</div>
                    <div class="text-[11px] font-normal text-neutral-500 dark:text-neutral-400 mt-0.5">${subName(m)}</div>
                  </th>`;
              }).join("")}
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-100 dark:divide-[#222730] tabular-nums">
            ${row(r.launchYear, m => `<span class="font-semibold">${formatLaunchDate(m)}</span>`)}
            ${winRow(r.sales(periodLabel()), m => salesFor(m), Math.max, m => `${fmt(salesFor(m))}${d.unitsSuffix}`)}
            ${row(r.krPrice, m => `<span class="font-semibold">${formatPrice(m.prices.kr, "kr")}</span>`)}
            ${row(r.usPrice, m => formatPrice(m.prices.us, "us"))}
            ${row(r.cnPrice, m => formatPrice(m.prices.cn, "cn"))}
            ${row(r.euPrice, m => formatPrice(m.prices.eu, "eu"))}
            ${winRow(r.range, m => m.specs.rangeKm, Math.max, m => `${m.specs.rangeKm} km <span class="text-[10px] font-normal text-neutral-400">${m.rangeCycle}</span>`)}
            ${row(r.battery, m => energyText(m))}
            ${winRow(r.power, m => m.specs.powerHp, Math.max, m => `${m.specs.powerHp} hp`)}
            ${winRow(r.accel, m => m.specs.zeroToHundred, Math.min, m => `${m.specs.zeroToHundred}s`)}
            ${winRow(r.charge, m => m.specs.chargeTimeMin, Math.min, m => `${m.specs.chargeTimeMin} min (${chargeMetaText(m)})`)}
            ${row(r.driveSpeed, m => `${m.specs.drivetrain} · ${m.specs.topSpeedKmh} km/h`)}
            ${row(r.lengthWeight, m => `${m.specs.lengthMm ? `${fmt(m.specs.lengthMm)} mm` : "—"} · ${fmt(m.specs.weightKg)} kg`)}
            ${row(r.v2l, m => m.specs.v2l ? `<span class="text-emerald-700 dark:text-emerald-400 font-medium">${d.v2lYes}</span>` : `<span class="text-neutral-400">${d.v2lNo}</span>`)}
            ${row(r.officialSite, m => {
              const u = officialLink(m);
              return u ? `<a href="${u}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400 hover:underline">${d.officialSiteBtn}${ICON.ext}</a>` : "—";
            })}
            ${row(r.source, m => `<span class="text-[11px] text-neutral-500">${m.sourceNote}</span>`)}
          </tbody>
        </table>
      </div>`;

    const modal = $("compareModal");
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
    $("closeCompareModalBtn").focus();
  }

  function closeCompareModal() {
    const modal = $("compareModal");
    if (modal.classList.contains("hidden")) return;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "";
    $("openCompareModalBtn").focus();
  }

  // ---------------------------------------------------------------- render orchestration
  function renderResults() {
    const list = getFilteredEVs();
    $("resultCountWrapper").innerHTML = t().resultCountHtml(list.length);
    renderKPIs(list);
    if (state.activeView === "cards") renderCards(list);
    else if (state.activeView === "table") renderTable(list);
    else renderCharts(list);
    renderCompareDock();
  }

  function renderFilters() {
    renderRegionPills();
    renderBrandChips();
    renderToolbarState();
  }

  function renderAll() {
    renderLanguage();
    renderFilters();
    renderResults();
  }

  // ---------------------------------------------------------------- actions
  const actions = {
    region: el => {
      const code = el.dataset.region;
      if (code === "ALL") {
        state.selectedRegions.clear();
      } else {
        if (state.selectedRegions.has(code)) state.selectedRegions.delete(code);
        else state.selectedRegions.add(code);
        if (state.selectedRegions.size === ALL_ORIGIN_CODES.length) state.selectedRegions.clear();
      }
      state.selectedBrands.clear();
      renderFilters();
      renderResults();
    },
    "region-preset": el => {
      if (el.dataset.preset === "NO_CN") {
        if (isExcludeChinaPresetActive()) state.selectedRegions.clear();
        else state.selectedRegions = new Set(NON_CN_CODES);
        state.selectedBrands.clear();
        renderFilters();
        renderResults();
      }
    },
    brand: el => {
      const brand = el.dataset.brand;
      if (!brand) state.selectedBrands.clear();
      else if (state.selectedBrands.has(brand)) state.selectedBrands.delete(brand);
      else state.selectedBrands.add(brand);
      renderBrandChips();
      renderResults();
    },
    quick: el => {
      const prop = QUICK_FILTERS[el.dataset.key];
      state[prop] = !state[prop];
      renderToolbarState();
      renderResults();
    },
    reset: () => {
      Object.assign(state, { segment: "ALL", searchQuery: "", only800V: false, onlyNew: false, onlyFcev: false, onlyBestSeller: false });
      state.selectedRegions.clear();
      state.selectedBrands.clear();
      $("searchInput").value = "";
      $("segmentFilter").value = "ALL";
      renderFilters();
      renderResults();
    },
    view: el => {
      state.activeView = el.dataset.view;
      renderToolbarState();
      renderResults();
    },
    currency: () => {
      state.currencyMode = CURRENCY_ORDER[(CURRENCY_ORDER.indexOf(state.currencyMode) + 1) % CURRENCY_ORDER.length];
      savePrefs();
      renderToolbarState();
      renderResults();
    },
    lang: () => {
      state.lang = isKo() ? "en" : "ko";
      const url = new URL(location.href);
      if (state.lang === "en") url.searchParams.set("lang", "en");
      else url.searchParams.delete("lang");
      history.replaceState(null, "", url);
      savePrefs();
      renderAll();
    },
    theme: () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", state.theme === "dark");
      savePrefs();
      renderToolbarState();
      if (state.activeView === "charts") renderResults();
    },
    compare: el => toggleCompare(el.dataset.id),
    "load-more": appendNextCardBatch,
    "clear-compare": () => {
      const prev = [...state.compareIds];
      state.compareIds = [];
      syncCompareUI(prev);
    },
    "open-compare": openCompareModal,
    "close-compare": closeCompareModal
  };

  function initEvents() {
    if ("IntersectionObserver" in window) {
      sentinelObserver = new IntersectionObserver(
        entries => {
          if (entries[0]?.isIntersecting) appendNextCardBatch();
        },
        { rootMargin: "600px 0px" }
      );
      sentinelObserver.observe($("cardsSentinel"));
    }
    document.addEventListener("error", e => {
      const img = e.target;
      if (img && img.tagName === "IMG" && img.dataset.seg && !img.dataset.fb) {
        img.dataset.fb = "1";
        img.src = FALLBACK_SVGS[img.dataset.seg] || FALLBACK_SVGS.SUV;
      }
    }, true);

    document.addEventListener("click", e => {
      const el = e.target.closest("[data-action]");
      if (el && actions[el.dataset.action]) {
        actions[el.dataset.action](el);
        return;
      }
      if (e.target.id === "compareModal") closeCompareModal();
    });

    document.addEventListener("keydown", e => {
      if (e.key === "Escape") closeCompareModal();
    });

    $("globalPeriodSelect").addEventListener("change", e => {
      state.period = e.target.value;
      renderResults();
    });
    $("sortSelect").addEventListener("change", e => {
      state.sortBy = e.target.value;
      renderResults();
    });
    $("segmentFilter").addEventListener("change", e => {
      state.segment = e.target.value;
      renderResults();
    });

    const onSearch = debounce(value => {
      state.searchQuery = value;
      renderResults();
    }, 150);
    $("searchInput").addEventListener("input", e => onSearch(e.target.value));
  }

  // ---------------------------------------------------------------- boot
  staticKoAbout = $("aboutSection").innerHTML;
  initEvents();
  renderAll();
})();
