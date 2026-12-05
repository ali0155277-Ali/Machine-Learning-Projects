/* ═══════════════════════════════════════════════════════════
   analytics.js — Insights & Analytics Dashboard
   Pure Vanilla JS + Chart.js + PapaParse
   Features:
     • CSV parsing on the client (zero backend dependency)
     • Brand dropdown populated from actual data
     • Category filtering (Gaming, Business, Ultrabook, Budget, Premium)
     • KPI stats: total, avg price, min, max
     • 4 Charts: Price Distribution, RAM, Brand Pie, CPU
     • Top 6 Best-Value Picks
     • State-aware: reads lastLaptopSearch from localStorage
     • Dynamic hero image via Unsplash
═══════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    // ── DOM References ──────────────────────────────────────
    const brandSelect       = document.getElementById('brandSelect');
    const categorySelect    = document.getElementById('categorySelect');
    const filterStatusText  = document.getElementById('filterStatusText');
    const kpiRow            = document.getElementById('kpiRow');
    const chartsGrid        = document.getElementById('chartsGrid');
    const topPicksSection   = document.getElementById('topPicksSection');
    const picksGrid         = document.getElementById('picksGrid');
    const emptyState        = document.getElementById('emptyState');
    const loadingSection    = document.getElementById('loadingSection');
    const heroImageSection  = document.getElementById('heroImageSection');
    const heroImage         = document.getElementById('heroImage');
    const heroImageLabel    = document.getElementById('heroImageLabel');
    const totalRecordsFooter = document.getElementById('totalRecordsFooter');

    const kpiTotalValue = document.getElementById('kpiTotalValue');
    const kpiAvgValue   = document.getElementById('kpiAvgValue');
    const kpiMinValue   = document.getElementById('kpiMinValue');
    const kpiMaxValue   = document.getElementById('kpiMaxValue');

    // ── Chart instances (for cleanup) ───────────────────────
    let priceChartInstance = null;
    let ramChartInstance   = null;
    let brandPieInstance   = null;
    let cpuChartInstance   = null;

    // ── Global data ─────────────────────────────────────────
    let allRows = [];

    // ── Color Palette for Charts ────────────────────────────
    const CHART_COLORS = [
        'rgba(0, 200, 255, 0.8)',    // Cyber Blue
        'rgba(191, 95, 255, 0.8)',   // Electric Purple
        'rgba(0, 255, 136, 0.8)',    // Data Green
        'rgba(255, 140, 0, 0.8)',    // Energy Orange
        'rgba(0, 255, 224, 0.8)',    // Aqua Cyan
        'rgba(255, 71, 87, 0.8)',    // Red
        'rgba(59, 130, 246, 0.8)',   // Blue
        'rgba(236, 72, 153, 0.8)',   // Pink
        'rgba(132, 204, 22, 0.8)',   // Lime
        'rgba(251, 191, 36, 0.8)',   // Amber
    ];

    const CHART_BORDERS = CHART_COLORS.map(c => c.replace('0.8)', '1)'));

    // ── Unsplash Hero Images ────────────────────────────────
    const HERO_IMAGES = {
        'all':        'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1100&h=350&fit=crop&q=80',
        'gaming':     'https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=1100&h=350&fit=crop&q=80',
        'business':   'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1100&h=350&fit=crop&q=80',
        'ultrabook':  'https://images.unsplash.com/photo-1541807084-5c52b6b3adef?w=1100&h=350&fit=crop&q=80',
        'budget':     'https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=1100&h=350&fit=crop&q=80',
        'premium':    'https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=1100&h=350&fit=crop&q=80',
        'default':    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1100&h=350&fit=crop&q=80',
    };

    // ── Price Brackets ──────────────────────────────────────
    const PRICE_BRACKETS = [
        { label: '< 20k',    min: 0,      max: 20000  },
        { label: '20-30k',   min: 20000,  max: 30000  },
        { label: '30-40k',   min: 30000,  max: 40000  },
        { label: '40-50k',   min: 40000,  max: 50000  },
        { label: '50-70k',   min: 50000,  max: 70000  },
        { label: '70-100k',  min: 70000,  max: 100000 },
        { label: '100-150k', min: 100000, max: 150000 },
        { label: '150k+',    min: 150000, max: Infinity },
    ];

    // ── RAM Sizes to detect ─────────────────────────────────
    const RAM_SIZES = ['4GB', '8GB', '12GB', '16GB', '24GB', '32GB', '64GB', '96GB'];

    // ── CPU Families to detect ──────────────────────────────
    const CPU_FAMILIES = [
        { label: 'Core i3',      pattern: /core\s*i3/i },
        { label: 'Core i5',      pattern: /core\s*i5/i },
        { label: 'Core i7',      pattern: /core\s*i7/i },
        { label: 'Core i9',      pattern: /core\s*i9/i },
        { label: 'Core Ultra',   pattern: /core\s*ultra/i },
        { label: 'Ryzen 3',      pattern: /ryzen\s*3/i },
        { label: 'Ryzen 5',      pattern: /ryzen\s*5/i },
        { label: 'Ryzen 7',      pattern: /ryzen\s*7/i },
        { label: 'Ryzen 9',      pattern: /ryzen\s*9/i },
        { label: 'Apple M',      pattern: /apple\s*m[1-4]/i },
        { label: 'Snapdragon',   pattern: /snapdragon/i },
        { label: 'Celeron',      pattern: /celeron/i },
        { label: 'MediaTek',     pattern: /mediatek|kompanio/i },
    ];

    // ══════════════════════════════════════════════════════
    //  HELPER FUNCTIONS
    // ══════════════════════════════════════════════════════

    function getPrice(row) {
        const raw = row.price || row.Price || '';
        const n = parseFloat(String(raw).replace(/[^0-9.]/g, ''));
        return isNaN(n) ? 0 : n;
    }

    function getModel(row) {
        return String(row.model || row.Model || '').trim();
    }

    function getBrand(row) {
        return String(row.brand_name || row.brand || '').trim();
    }

    function fmt(n) {
        return Number(n).toLocaleString('en-EG');
    }

    /** Categorize a laptop row into a type category */
    function categorize(row) {
        const model = getModel(row).toLowerCase();
        const price = getPrice(row);

        if (/gaming|rtx\s*(20|30|40|50)|victus|omen|rog|tuf\s*gaming|predator|helios|nitro|legion|loq|katana|raider|titan|cyborg|sword/i.test(model))
            return 'gaming';
        if (/slim|ultrabook|air\b|zenbook|swift|prestige|yoga\s*slim/i.test(model))
            return 'ultrabook';
        if (/pro\b|thinkpad|thinkbook|vostro|latitude|elitebook|expertbook|zbook|precision|workstation/i.test(model))
            return 'business';
        if (price > 0 && price < 30000)
            return 'budget';
        if (price >= 100000)
            return 'premium';
        return 'other';
    }

    /** Filter rows by brand + category selections */
    function filterRows(rows, brand, category) {
        let filtered = rows.filter(r => getPrice(r) > 0);

        if (brand !== 'all') {
            filtered = filtered.filter(r => getBrand(r).toLowerCase() === brand.toLowerCase());
        }

        if (category !== 'all') {
            filtered = filtered.filter(r => categorize(r) === category);
        }

        return filtered;
    }

    // ══════════════════════════════════════════════════════
    //  CHART.JS GLOBAL CONFIG
    // ══════════════════════════════════════════════════════

    Chart.defaults.font.family = "'Inter', system-ui, -apple-system, sans-serif";
    Chart.defaults.font.size = 11;
    Chart.defaults.color = '#8b949e';
    Chart.defaults.plugins.legend.display = false;
    Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(6, 12, 30, 0.92)';
    Chart.defaults.plugins.tooltip.borderColor = 'rgba(0, 200, 255, 0.3)';
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.cornerRadius = 10;
    Chart.defaults.plugins.tooltip.padding = 12;
    Chart.defaults.plugins.tooltip.titleFont = { weight: 'bold', size: 12 };
    Chart.defaults.animation.duration = 1200;
    Chart.defaults.animation.easing = 'easeOutQuart';

    // ══════════════════════════════════════════════════════
    //  BUILD CHARTS
    // ══════════════════════════════════════════════════════

    function buildPriceChart(rows) {
        const ctx = document.getElementById('priceChart').getContext('2d');
        if (priceChartInstance) priceChartInstance.destroy();

        const data = PRICE_BRACKETS.map(b => ({
            label: b.label,
            count: rows.filter(r => { const p = getPrice(r); return p >= b.min && p < b.max; }).length,
        })).filter(d => d.count > 0);

        priceChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(d => d.label),
                datasets: [{
                    label: 'Models',
                    data: data.map(d => d.count),
                    backgroundColor: CHART_COLORS.slice(0, data.length),
                    borderColor: CHART_BORDERS.slice(0, data.length),
                    borderWidth: 1.5,
                    borderRadius: 6,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { color: 'rgba(255,255,255,0.04)' },
                        ticks: { color: '#8b949e', font: { size: 10 } }
                    },
                    y: {
                        grid: { color: 'rgba(255,255,255,0.04)' },
                        ticks: { color: '#8b949e', font: { size: 10 } },
                        beginAtZero: true,
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: ctx => `${ctx.parsed.y} models`
                        }
                    }
                }
            }
        });
    }

    function buildRamChart(rows) {
        const ctx = document.getElementById('ramChart').getContext('2d');
        if (ramChartInstance) ramChartInstance.destroy();

        const data = RAM_SIZES.map(size => ({
            label: size,
            count: rows.filter(r => {
                const model = getModel(r);
                const re = new RegExp(`[\\/ (]\\s*${size}[\\b/ )]`, 'i');
                return re.test(model);
            }).length,
        })).filter(d => d.count > 0).sort((a, b) => b.count - a.count);

        ramChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(d => d.label),
                datasets: [{
                    label: 'Models',
                    data: data.map(d => d.count),
                    backgroundColor: 'rgba(191, 95, 255, 0.7)',
                    borderColor: 'rgba(191, 95, 255, 1)',
                    borderWidth: 1.5,
                    borderRadius: 6,
                    borderSkipped: false,
                }]
            },
            options: {
                indexAxis: 'y',
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { color: 'rgba(255,255,255,0.04)' },
                        ticks: { color: '#8b949e' },
                        beginAtZero: true,
                    },
                    y: {
                        grid: { display: false },
                        ticks: { color: '#8b949e', font: { weight: '600' } }
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: { label: ctx => `${ctx.parsed.x} models` }
                    }
                }
            }
        });
    }

    function buildBrandPieChart(rows) {
        const ctx = document.getElementById('brandPieChart').getContext('2d');
        if (brandPieInstance) brandPieInstance.destroy();

        const brandMap = {};
        rows.forEach(r => {
            const b = getBrand(r) || 'Other';
            brandMap[b] = (brandMap[b] || 0) + 1;
        });

        const sorted = Object.entries(brandMap)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10);

        brandPieInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: sorted.map(([name]) => name),
                datasets: [{
                    data: sorted.map(([, val]) => val),
                    backgroundColor: CHART_COLORS.slice(0, sorted.length),
                    borderColor: 'rgba(3, 6, 15, 0.6)',
                    borderWidth: 2,
                    hoverOffset: 12,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '55%',
                plugins: {
                    legend: {
                        display: true,
                        position: 'right',
                        labels: {
                            color: '#8b949e',
                            font: { size: 10, weight: '500' },
                            padding: 8,
                            boxWidth: 12,
                            boxHeight: 12,
                            borderRadius: 3,
                            useBorderRadius: true,
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: ctx => {
                                const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
                                const pct = ((ctx.parsed / total) * 100).toFixed(1);
                                return `${ctx.label}: ${ctx.parsed} models (${pct}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    function buildCpuChart(rows) {
        const ctx = document.getElementById('cpuChart').getContext('2d');
        if (cpuChartInstance) cpuChartInstance.destroy();

        const data = CPU_FAMILIES.map(cpu => ({
            label: cpu.label,
            count: rows.filter(r => cpu.pattern.test(getModel(r))).length,
        })).filter(d => d.count > 0).sort((a, b) => b.count - a.count);

        cpuChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: data.map(d => d.label),
                datasets: [{
                    label: 'Models',
                    data: data.map(d => d.count),
                    backgroundColor: CHART_COLORS.slice(0, data.length).map(c => c.replace('0.8', '0.6')),
                    borderColor: CHART_BORDERS.slice(0, data.length),
                    borderWidth: 1.5,
                    borderRadius: 6,
                    borderSkipped: false,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { color: 'rgba(255,255,255,0.04)' },
                        ticks: { color: '#8b949e', font: { size: 9 }, maxRotation: 45, minRotation: 30 }
                    },
                    y: {
                        grid: { color: 'rgba(255,255,255,0.04)' },
                        ticks: { color: '#8b949e' },
                        beginAtZero: true,
                    }
                },
                plugins: {
                    tooltip: {
                        callbacks: { label: ctx => `${ctx.parsed.y} models` }
                    }
                }
            }
        });
    }

    // ══════════════════════════════════════════════════════
    //  KPI ANIMATED COUNTER
    // ══════════════════════════════════════════════════════

    function animateValue(el, target, suffix = '') {
        const duration = 800;
        const start = performance.now();
        const initial = 0;
        el.classList.add('count-animated');

        function step(now) {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            const current = Math.round(initial + (target - initial) * eased);
            el.textContent = fmt(current) + suffix;
            if (progress < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    // ══════════════════════════════════════════════════════
    //  TOP PICKS BUILDER
    // ══════════════════════════════════════════════════════

    function buildTopPicks(rows) {
        picksGrid.innerHTML = '';

        const top = [...rows]
            .filter(r => getPrice(r) > 0)
            .sort((a, b) => getPrice(a) - getPrice(b))
            .slice(0, 6);

        if (!top.length) {
            topPicksSection.style.display = 'none';
            return;
        }
        topPicksSection.style.display = '';

        const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣'];

        top.forEach((row, i) => {
            const card = document.createElement('div');
            card.className = 'pick-card';
            card.style.animationDelay = `${i * 0.08}s`;

            const model = getModel(row);
            const brand = getBrand(row);
            const price = getPrice(row);

            card.innerHTML = `
                <div class="pick-header">
                    <span class="pick-medal">${medals[i]}</span>
                    <span class="pick-brand-tag">${brand || 'Unknown'}</span>
                </div>
                <p class="pick-model">${model || 'Laptop'}</p>
                <div class="pick-footer">
                    <span class="pick-price">${fmt(price)} EGP</span>
                    <span class="pick-rank">#${i + 1} Best Value</span>
                </div>
            `;

            picksGrid.appendChild(card);
        });
    }

    // ══════════════════════════════════════════════════════
    //  HERO IMAGE
    // ══════════════════════════════════════════════════════

    function updateHeroImage(brand, category) {
        heroImageSection.style.display = '';

        // Choose image based on category first, then brand
        let imgUrl = HERO_IMAGES['default'];
        let label = 'All Laptops';

        if (category !== 'all') {
            imgUrl = HERO_IMAGES[category] || HERO_IMAGES['default'];
            const catLabels = {
                gaming: '🎮 Gaming Laptops',
                business: '💼 Business & Professional',
                ultrabook: '✈️ Ultrabook & Slim',
                budget: '💲 Budget-Friendly',
                premium: '👑 Premium Collection',
            };
            label = catLabels[category] || category;
        }

        if (brand !== 'all') {
            // Use a brand-specific Unsplash search
            imgUrl = `https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=1100&h=350&fit=crop&q=80`;
            label = brand + ' Laptops';
            if (category !== 'all') {
                const catLabels = { gaming: 'Gaming', business: 'Business', ultrabook: 'Ultrabook', budget: 'Budget', premium: 'Premium' };
                label = brand + ' — ' + (catLabels[category] || category);
            }
        }

        heroImage.src = imgUrl;
        heroImage.alt = label;
        heroImageLabel.textContent = label;

        // Fallback for broken images
        heroImage.onerror = function () {
            this.src = '';
            this.alt = '';
            this.parentElement.innerHTML = `
                <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:5rem;opacity:0.4;">💻</div>
                <div class="hero-image-overlay"></div>
                <div class="hero-image-label">${label}</div>
            `;
        };
    }

    // ══════════════════════════════════════════════════════
    //  MAIN UPDATE FUNCTION
    // ══════════════════════════════════════════════════════

    function updateDashboard() {
        const brand = brandSelect.value;
        const category = categorySelect.value;
        const rows = filterRows(allRows, brand, category);

        // Update status
        let statusMsg = '';
        if (brand !== 'all' && category !== 'all') {
            statusMsg = `Showing ${category} laptops from ${brand}`;
        } else if (brand !== 'all') {
            statusMsg = `Showing all laptops from ${brand}`;
        } else if (category !== 'all') {
            statusMsg = `Showing ${category} laptops from all brands`;
        } else {
            statusMsg = `Showing all ${allRows.filter(r => getPrice(r) > 0).length.toLocaleString()} laptops`;
        }
        filterStatusText.textContent = statusMsg + ` — ${rows.length.toLocaleString()} results`;

        if (rows.length === 0) {
            kpiRow.style.display = 'none';
            chartsGrid.style.display = 'none';
            topPicksSection.style.display = 'none';
            heroImageSection.style.display = 'none';
            emptyState.style.display = '';
            return;
        }

        emptyState.style.display = 'none';

        // ── KPIs ──
        kpiRow.style.display = '';
        const prices = rows.map(getPrice).filter(p => p > 0);
        const total = rows.length;
        const avg = Math.round(prices.reduce((a, b) => a + b, 0) / prices.length);
        const min = Math.min(...prices);
        const max = Math.max(...prices);

        animateValue(kpiTotalValue, total);
        animateValue(kpiAvgValue, avg, ' EGP');
        animateValue(kpiMinValue, min, ' EGP');
        animateValue(kpiMaxValue, max, ' EGP');

        // Re-trigger KPI animations
        document.querySelectorAll('.kpi-animate').forEach(el => {
            el.style.animation = 'none';
            el.offsetHeight; // reflow
            el.style.animation = '';
        });

        // ── Hero Image ──
        updateHeroImage(brand, category);

        // ── Charts ──
        chartsGrid.style.display = '';
        document.querySelectorAll('.chart-animate').forEach(el => {
            el.style.animation = 'none';
            el.offsetHeight;
            el.style.animation = '';
        });

        buildPriceChart(rows);
        buildRamChart(rows);
        buildBrandPieChart(rows);
        buildCpuChart(rows);

        // ── Top Picks ──
        buildTopPicks(rows);
    }

    // ══════════════════════════════════════════════════════
    //  POPULATE BRAND DROPDOWN FROM CSV
    // ══════════════════════════════════════════════════════

    function populateBrands(rows) {
        // ── Build a case-insensitive map: lowercased → { displayName, count }
        // This handles duplicates like "Dell" vs "DELL" — picks the most common casing
        const brandMap = {};   // key = lowercase, value = { variants: {name: count}, total: n }

        rows.forEach(r => {
            const raw = getBrand(r);
            if (!raw || raw.toLowerCase() === 'nan' || raw.length === 0) return;

            const key = raw.toLowerCase().trim();
            if (!brandMap[key]) {
                brandMap[key] = { variants: {}, total: 0 };
            }
            brandMap[key].variants[raw] = (brandMap[key].variants[raw] || 0) + 1;
            brandMap[key].total++;
        });

        // ── For each unique brand (case-insensitive), pick the most common variant as display name
        const uniqueBrands = Object.entries(brandMap).map(([key, info]) => {
            // Pick the variant with the highest count as the "canonical" display name
            const displayName = Object.entries(info.variants)
                .sort((a, b) => b[1] - a[1])[0][0];
            return { key, displayName, count: info.total };
        });

        // ── Sort alphabetically by display name
        uniqueBrands.sort((a, b) => a.displayName.localeCompare(b.displayName));

        // ── Clear existing options, add "All Brands" default
        const validCount = rows.filter(r => getPrice(r) > 0).length;
        brandSelect.innerHTML = '<option value="all">All Brands (' + validCount.toLocaleString() + ')</option>';

        uniqueBrands.forEach(brand => {
            const opt = document.createElement('option');
            opt.value = brand.displayName;
            opt.textContent = `${brand.displayName} (${brand.count})`;
            brandSelect.appendChild(opt);
        });
    }

    // ══════════════════════════════════════════════════════
    //  STATE-AWARENESS: Read from localStorage
    // ══════════════════════════════════════════════════════

    function applyStateFromSearch() {
        const lastSearch = localStorage.getItem('lastLaptopSearch');
        if (!lastSearch) return;

        const query = lastSearch.trim().toLowerCase();

        // Try to match a brand first
        const brands = [...brandSelect.options].map(o => o.value.toLowerCase());
        const matchedBrand = brands.find(b => b !== 'all' && query.includes(b));

        if (matchedBrand) {
            // Find the exact-case version
            const exactBrand = [...brandSelect.options].find(
                o => o.value.toLowerCase() === matchedBrand
            );
            if (exactBrand) {
                brandSelect.value = exactBrand.value;
                return;
            }
        }

        // Try to match a category
        const categoryMap = {
            'gaming': 'gaming',
            'business': 'business',
            'professional': 'business',
            'slim': 'ultrabook',
            'ultrabook': 'ultrabook',
            'budget': 'budget',
            'premium': 'premium',
        };

        for (const [keyword, cat] of Object.entries(categoryMap)) {
            if (query.includes(keyword)) {
                categorySelect.value = cat;
                return;
            }
        }
    }

    // ══════════════════════════════════════════════════════
    //  INIT: Load CSV + Bootstrap
    // ══════════════════════════════════════════════════════

    function init() {
        Papa.parse('Full_Data.Laptops.csv', {
            download: true,
            header: true,
            skipEmptyLines: true,
            complete: function (results) {
                allRows = results.data;
                totalRecordsFooter.textContent = allRows.length.toLocaleString();

                loadingSection.style.display = 'none';

                populateBrands(allRows);
                applyStateFromSearch();
                updateDashboard();
            },
            error: function (err) {
                loadingSection.innerHTML = `
                    <div style="color: #f85149; text-align: center;">
                        <p style="font-size: 2rem; margin-bottom: 0.5rem;">⚠️</p>
                        <p>Failed to load dataset: ${err.message}</p>
                    </div>
                `;
            }
        });
    }

    // ── Event Listeners ─────────────────────────────────────
    brandSelect.addEventListener('change', updateDashboard);
    categorySelect.addEventListener('change', updateDashboard);

    // ── Start ───────────────────────────────────────────────
    init();

})();
