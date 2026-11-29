/**
 * UI translation strings (Korean / English).
 * Clean, plain product copy without decorative emoji prefixes.
 */
const I18N = {
  ko: {
    meta: {
      title: "전기차·수소차 비교 2026 | 글로벌 56종 BEV·FCEV 가격·주행거리·판매량 - EV Global Hub",
      description:
        "벤츠 GLB·GLC·CLA EQ, 제네시스 GV90·GV70·GV60, 포르쉐 카이엔 일렉트릭, 렉서스 ES 350e·RZ, 테슬라 모델 Y, 아이오닉 9·6, 디 올 뉴 넥쏘, 토요타 미라이, BMW iX3 등 56종 순수전기차(BEV)·수소전기차(FCEV)의 4개국 가격, 제원, 출시 연월, 분기별 판매량을 비교하세요."
    },
    heroTitle: "글로벌 전기차·수소차 가격·제원·판매량 비교",
    heroSub: "한국·독일·미국·중국·일본 56종 순수전기차(BEV)·수소전기차(FCEV)의 출시 연월, 4개국 출시가, 제원, 2024~2026 분기별 판매량",
    periodLabel: "기간",
    periods: {
      "2026 Q3": "2026년 3분기",
      "2026 Q2": "2026년 2분기",
      "2026 Q1": "2026년 1분기",
      "2025 YEAR": "2025년 연간",
      "2025 Q4": "2025년 4분기",
      "2025 Q3": "2025년 3분기",
      "2025 Q2": "2025년 2분기",
      "2025 Q1": "2025년 1분기",
      "2024 YEAR": "2024년 연간",
      "2024 Q4": "2024년 4분기",
      "2024 Q3": "2024년 3분기",
      "2024 Q2": "2024년 2분기",
      "2024 Q1": "2024년 1분기",
      ALL: "2024~2026 누적"
    },
    periodShort: { ALL: "24~26 누적", "2024 YEAR": "2024 연간", "2025 YEAR": "2025 연간" },
    currencyLabels: { local: "현지 통화", krw: "원화 환산", usd: "달러 환산" },
    currencyShortLabels: { local: "현지", krw: "원화", usd: "USD" },
    langToggle: "EN",
    themeLabels: { dark: "라이트", light: "다크" },
    allBrandsChip: "전체 브랜드",
    searchPlaceholder: "모델명, 브랜드 검색...",
    sortLabel: "정렬 기준",
    sortOptions: {
      "year-desc": "최신 출시일 순",
      "sales-desc": "판매량 많은 순",
      "range-desc": "주행거리 긴 순",
      "power-desc": "최고출력 높은 순",
      "accel-asc": "제로백 빠른 순",
      "charge-asc": "충전시간 짧은 순",
      "price-kr-asc": "한국 가격 낮은 순",
      "price-us-asc": "미국 가격 낮은 순",
      "price-cn-asc": "중국 가격 낮은 순",
      "price-eu-asc": "유럽 가격 낮은 순"
    },
    segments: { ALL: "전체 차종", SUV: "SUV · 크로스오버", SEDAN: "세단 · 해치백", TRUCK: "픽업트럭" },
    excludeCNChip: "중국 제외",
    multiRegionHint: "여러 국가를 함께 선택할 수 있습니다",
    filter800V: "800V+ 초급속",
    filterFcevOnly: "수소차 (FCEV)",
    filterNewOnly: "2026 신차",
    filterBestOnly: "베스트셀러",
    resetBtn: "초기화",
    tabCards: "카드",
    tabTable: "비교표",
    tabCharts: "차트",
    loadMoreBtn: rem => `더 보기 (${rem}개 남음)`,
    resultCountHtml: count => `<strong class="text-neutral-900 dark:text-white font-semibold">${count}</strong>개 모델`,
    emptyTitle: "조건에 맞는 전기차가 없습니다.",
    emptySub: "필터를 초기화하거나 검색어를 변경해 보세요.",
    kpi: {
      salesTitle: p => `${p} 최다 판매`,
      salesVal: n => `${n}대`,
      rangeTitle: "최장 주행거리",
      accelTitle: "최단 제로백",
      accelVal: (s, hp) => `${s}초 · ${hp}hp`,
      chargeTitle: "최단 급속충전 (10-80%)",
      chargeVal: (m, v, kw) => `${m}분 · ${v}V ${kw}kW`
    },
    launchMeta: y => `${y} 출시`,
    salesLabel: p => `${p} 판매`,
    unitsSuffix: "대",
    preRelease: "집계 전",
    newLaunchBadge: "신규",
    marketKR: "한국",
    marketUS: "미국",
    marketCN: "중국",
    marketEU: "유럽",
    notReleased: "미출시",
    metricRange: "주행거리",
    metricCharge: "급속충전",
    metricH2Refuel: "수소 충전",
    metricPerf: "0–100 · 출력",
    detailsToggle: "주요 특징 및 출처",
    officialSiteBtn: "공식 홈페이지",
    officialSiteShort: "공식홈",
    btnCompareSelected: "비교 중",
    btnCompareAdd: "비교 담기",
    btnTableSelected: "선택됨",
    btnTableAdd: "비교",
    tableHeaders: [
      "순위 · 모델", "브랜드", "출시", "판매량", "미국", "중국",
      "한국", "유럽", "배터리", "주행거리", "출력", "0-100", "충전 (10-80%)", "액션"
    ],
    chartLoading: "차트를 불러오는 중...",
    chartSalesTitle: p => `${p} 글로벌 판매 상위 12개 모델`,
    chartSalesSub: "선택한 기간과 국가·브랜드 필터가 반영됩니다.",
    chartBrandTitle: "제조사 그룹별 분기 순수전기차(BEV) 판매 추이",
    chartBrandSub: "2024 Q1 – 2026 Q3 글로벌 분기별 인도량 (PHEV 제외, 단위: 천 대)",
    chartBrandYAxis: "천 대",
    chartPriceTitle: "주요 모델 4개국 시작가 비교 (USD 환산)",
    chartPriceSub: "3개국 이상 출시된 모델의 시장별 시작가 차이",
    chartScatterTitle: "평균 시작가 대비 주행거리 분포",
    chartScatterSub: "X축: 출시 시장 평균가(USD) / Y축: 인증 주행거리(km)",
    chartScatterX: "평균 시작가 (USD)",
    chartScatterY: "주행거리 (km)",
    clearBtn: "비우기",
    openCompareBtn: "상세 비교",
    removeCompare: "비교함에서 제거",
    modalTitle: "차량 상세 비교",
    modalSub: "항목별 최고 수치는 파란색으로 강조 표시됩니다.",
    closeModal: "비교 창 닫기",
    modalRows: {
      metric: "항목",
      launchYear: "공식 출시 연월",
      sales: p => `${p} 판매량`,
      krPrice: "한국 출시가",
      usPrice: "미국 출시가",
      cnPrice: "중국 출시가",
      euPrice: "유럽 출시가",
      range: "인증 주행거리",
      battery: "배터리 · 수소탱크",
      power: "최고 출력",
      accel: "0 → 100 km/h",
      charge: "충전 (10-80% / H₂)",
      driveSpeed: "구동방식 · 최고속도",
      lengthWeight: "전장 · 공차중량",
      v2l: "V2L 외부전원",
      officialSite: "공식 홈페이지",
      source: "제원 출처"
    },
    v2lYes: "지원",
    v2lNo: "미지원",
    alertMax4: "최대 4대까지 동시에 비교할 수 있습니다.",
    alertMin2: "비교하려면 2대 이상의 차량을 선택하세요.",
    sponsored: "Sponsored",
    aboutHtml: null,
    footnoteHtml: `
      <h2 class="font-semibold text-neutral-900 dark:text-neutral-200">데이터 기준 및 출처</h2>
      <ul class="list-disc list-inside space-y-1 leading-relaxed">
        <li><strong>무공해 전기차(BEV·FCEV) 전용:</strong> 순수 배터리 전기차(BEV 53종)와 승용 수소전기차(FCEV 3종)만 수록하며 내연기관·하이브리드(HEV·PHEV·EREV)는 제외했습니다.</li>
        <li><strong>제원·사진:</strong> 각 제조사 공식 제원표 기준이며, 인증 기준(<code>WLTP</code> / <code>EPA</code> / <code>CLTC</code> / <code>MOTIE</code>)이 다르면 주행거리 직접 비교에 유의해야 합니다. 차량 사진은 제조사 공식 이미지 및 Wikimedia Commons 라이선스 이미지를 사용했습니다.</li>
        <li><strong>판매량:</strong> 모델별 분기 수치는 제조사 실적과 시장 자료 기반 추정치이며 최근 분기는 잠정치입니다.</li>
        <li><strong>가격·환율:</strong> 미국(USD MSRP), 중국(CNY 공식가), 한국(세제혜택 후·보조금 전), 유럽(EUR 독일 부가세 포함). 환산 기준 <code>1 USD = 1,380 KRW = 7.20 CNY = 0.92 EUR</code>.</li>
        <li>최종 업데이트: <time datetime="2026-11-29">2026년 11월 29일</time></li>
      </ul>
    `
  },

  en: {
    meta: {
      title: "EV & FCEV Comparison 2026 | 56 Global Electric & Hydrogen Cars - EV Global Hub",
      description:
        "Compare 56 zero-emission pure electric (BEV) and hydrogen fuel-cell (FCEV) vehicles including Mercedes GLB/GLC/CLA EQ, Genesis GV90/GV70/GV60, Porsche Cayenne Electric, Lexus ES 350e/RZ, Tesla Model Y, IONIQ 9, and NEXO across 4 markets."
    },
    heroTitle: "Global BEV & Hydrogen FCEV Prices, Specs & Sales",
    heroSub: "Launch dates, 4-region prices, verified specs and 2024–2026 quarterly sales across 56 pure BEVs and hydrogen FCEVs",
    periodLabel: "Period",
    periods: {
      "2026 Q3": "2026 Q3",
      "2026 Q2": "2026 Q2",
      "2026 Q1": "2026 Q1",
      "2025 YEAR": "2025 Full Year",
      "2025 Q4": "2025 Q4",
      "2025 Q3": "2025 Q3",
      "2025 Q2": "2025 Q2",
      "2025 Q1": "2025 Q1",
      "2024 YEAR": "2024 Full Year",
      "2024 Q4": "2024 Q4",
      "2024 Q3": "2024 Q3",
      "2024 Q2": "2024 Q2",
      "2024 Q1": "2024 Q1",
      ALL: "2024–2026 Total"
    },
    periodShort: { ALL: "24–26 Total", "2024 YEAR": "2024 FY", "2025 YEAR": "2025 FY" },
    currencyLabels: { local: "Local currency", krw: "KRW (₩)", usd: "USD ($)" },
    currencyShortLabels: { local: "Local", krw: "KRW", usd: "USD" },
    langToggle: "한국어",
    themeLabels: { dark: "Light", light: "Dark" },
    allBrandsChip: "All brands",
    searchPlaceholder: "Search model or brand...",
    sortLabel: "Sort by",
    sortOptions: {
      "year-desc": "Newest launch date",
      "sales-desc": "Highest sales",
      "range-desc": "Longest range",
      "power-desc": "Highest power",
      "accel-asc": "Fastest 0–100 km/h",
      "charge-asc": "Fastest charge",
      "price-kr-asc": "Lowest Korea price",
      "price-us-asc": "Lowest US price",
      "price-cn-asc": "Lowest China price",
      "price-eu-asc": "Lowest Europe price"
    },
    segments: { ALL: "All body types", SUV: "SUV · Crossover", SEDAN: "Sedan · Hatchback", TRUCK: "Pickup" },
    excludeCNChip: "Excl. China",
    multiRegionHint: "Select multiple countries at once",
    filter800V: "800V+",
    filterFcevOnly: "Hydrogen (FCEV)",
    filterNewOnly: "2026 New",
    filterBestOnly: "Best-sellers",
    resetBtn: "Reset",
    tabCards: "Cards",
    tabTable: "Table",
    tabCharts: "Charts",
    loadMoreBtn: rem => `Load more (${rem} remaining)`,
    resultCountHtml: count => `<strong class="text-neutral-900 dark:text-white font-semibold">${count}</strong> models`,
    emptyTitle: "No matching vehicles found.",
    emptySub: "Reset filters or try a different search term.",
    kpi: {
      salesTitle: p => `Top seller (${p})`,
      salesVal: n => `${n} units`,
      rangeTitle: "Longest range",
      accelTitle: "Fastest 0–100 km/h",
      accelVal: (s, hp) => `${s}s · ${hp} hp`,
      chargeTitle: "Fastest 10–80% charge",
      chargeVal: (m, v, kw) => `${m} min · ${v}V ${kw} kW`
    },
    launchMeta: y => `Launched ${y}`,
    salesLabel: p => `${p} sales`,
    unitsSuffix: "",
    preRelease: "N/A",
    newLaunchBadge: "New",
    marketKR: "Korea",
    marketUS: "USA",
    marketCN: "China",
    marketEU: "Europe",
    notReleased: "—",
    metricRange: "Range",
    metricCharge: "Fast charge",
    metricH2Refuel: "H₂ refuel",
    metricPerf: "0–100 · Power",
    detailsToggle: "Highlights & source",
    officialSiteBtn: "Official site",
    officialSiteShort: "Official",
    btnCompareSelected: "Selected",
    btnCompareAdd: "Compare",
    btnTableSelected: "Added",
    btnTableAdd: "Compare",
    tableHeaders: [
      "Rank · Model", "Brand", "Launch", "Sales", "USA", "China",
      "Korea", "Europe", "Battery", "Range", "Power", "0–100", "10–80% Charge", "Action"
    ],
    chartLoading: "Loading charts...",
    chartSalesTitle: p => `Top 12 models by sales (${p})`,
    chartSalesSub: "Reflects active period, country, and brand filters.",
    chartBrandTitle: "Quarterly pure BEV deliveries by automaker group",
    chartBrandSub: "2024 Q1 – 2026 Q3 global volume (excl. PHEVs, thousands)",
    chartBrandYAxis: "k units",
    chartPriceTitle: "4-region starting price comparison (USD)",
    chartPriceSub: "Official base prices across models sold in 3+ markets",
    chartScatterTitle: "Certified range vs. average starting price",
    chartScatterSub: "X: average starting price across launched markets (USD) / Y: range (km)",
    chartScatterX: "Average starting price (USD)",
    chartScatterY: "Range (km)",
    clearBtn: "Clear",
    openCompareBtn: "Compare",
    removeCompare: "Remove from comparison",
    modalTitle: "Side-by-side comparison",
    modalSub: "Leading values in each row are highlighted in blue.",
    closeModal: "Close comparison",
    modalRows: {
      metric: "Metric",
      launchYear: "Official launch date",
      sales: p => `${p} sales`,
      krPrice: "Korea price",
      usPrice: "US price",
      cnPrice: "China price",
      euPrice: "Europe price",
      range: "Certified range",
      battery: "Battery / H₂ tank",
      power: "Max power",
      accel: "0 → 100 km/h",
      charge: "Charge / H₂ refuel",
      driveSpeed: "Drivetrain · Top speed",
      lengthWeight: "Length · Curb weight",
      v2l: "V2L power output",
      officialSite: "Official website",
      source: "Spec source"
    },
    v2lYes: "Supported",
    v2lNo: "No",
    alertMax4: "You can compare up to 4 vehicles at once.",
    alertMin2: "Select at least 2 vehicles to compare.",
    sponsored: "Sponsored",
    aboutHtml: `
      <h2 class="text-sm font-semibold text-neutral-950 dark:text-white">Frequently asked questions</h2>
      <div class="grid gap-4 md:grid-cols-3 leading-relaxed">
        <div>
          <h3 class="font-medium text-neutral-900 dark:text-neutral-200 mb-1">Which electric car sells the most worldwide?</h3>
          <p>The Tesla Model Y remains the best-selling single EV model globally, while BYD became the largest pure-BEV automaker by annual volume in 2025.</p>
        </div>
        <div>
          <h3 class="font-medium text-neutral-900 dark:text-neutral-200 mb-1">Why do prices differ so much by country?</h3>
          <p>Tariffs, local manufacturing, VAT (e.g. 19% in Germany), and subsidy thresholds vary by market. Toggle KRW/USD conversion to compare on one currency.</p>
        </div>
        <div>
          <h3 class="font-medium text-neutral-900 dark:text-neutral-200 mb-1">Can I compare WLTP, EPA and CLTC ranges directly?</h3>
          <p>Not directly. For the same vehicle, CLTC typically reads highest, followed by WLTP, then EPA. Each card states which testing cycle its figure uses.</p>
        </div>
      </div>
    `,
    footnoteHtml: `
      <h2 class="font-semibold text-neutral-900 dark:text-neutral-200">Data notes & sources</h2>
      <ul class="list-disc list-inside space-y-1 leading-relaxed">
        <li><strong>Zero-emission only (BEV &amp; FCEV):</strong> Includes 53 pure battery EVs and 3 passenger hydrogen fuel-cell EVs; HEVs, PHEVs, and EREVs are excluded.</li>
        <li><strong>Specs & photos:</strong> Based on official manufacturer specs; each card states its range cycle (<code>WLTP</code> / <code>EPA</code> / <code>CLTC</code> / <code>MOTIE</code>). Vehicle photos use official automaker media and Wikimedia Commons.</li>
        <li><strong>Sales:</strong> Per-model quarterly figures are estimates derived from manufacturer releases and industry reports; recent quarters are preliminary.</li>
        <li><strong>Prices & FX:</strong> USA (USD MSRP before incentives), China (CNY official), South Korea (KRW after tax benefit, before subsidy), Europe (EUR, German price incl. VAT). Conversion: <code>1 USD = 1,380 KRW = 7.20 CNY = 0.92 EUR</code>.</li>
        <li>Last updated: <time datetime="2026-11-29">November 29, 2026</time></li>
      </ul>
    `
  }
};
