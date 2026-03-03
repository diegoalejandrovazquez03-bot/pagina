document.addEventListener('DOMContentLoaded', () => {
    const historyList = document.getElementById('processed-data-history-list');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const backToMainBtn = document.getElementById('back-to-main-btn');
    const themeToggleBtn = document.getElementById('theme-toggle');
    const body = document.body;
    const HISTORY_KEY = 'processedDataHistory';
    let history = [];

    // Theme Toggle
    function applyTheme(theme) {
        if (theme === 'dark') {
            body.classList.add('dark-mode');
            themeToggleBtn.innerHTML = '<i class="fas fa-sun"></i> Modo Claro';
        } else {
            body.classList.remove('dark-mode');
            themeToggleBtn.innerHTML = '<i class="fas fa-moon"></i> Modo Oscuro';
        }
        renderHistory();
    }

    if (localStorage.getItem('theme') === 'dark') applyTheme('dark');

    themeToggleBtn.addEventListener('click', () => {
        const isDark = body.classList.toggle('dark-mode');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
        applyTheme(isDark ? 'dark' : 'light');
    });

    // --- Statistics Functions ---
    function parseData(i) { return i.split(/[\s,]+/).filter(s => s.trim() !== '').map(Number).filter(n => !isNaN(n)); }
    function calculateMean(d) { return d.length === 0 ? 0 : d.reduce((a, b) => a + b, 0) / d.length; }
    function calculateMedian(d) {
        if (d.length === 0) return 0;
        const s = [...d].sort((a, b) => a - b);
        const m = Math.floor(s.length / 2);
        return s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m];
    }
    function calculateMode(d) {
        if (d.length === 0) return 'N/A';
        const f = {}; d.forEach(x => f[x] = (f[x] || 0) + 1);
        let max = 0, modes = [];
        for (const k in f) {
            if (f[k] > max) { max = f[k]; modes = [Number(k)]; }
            else if (f[k] === max) { modes.push(Number(k)); }
        }
        if (max === 1 && Object.keys(f).length > 1) return 'No hay moda';
        if (modes.length === Object.keys(f).length && Object.keys(f).length > 1) return 'No hay moda';
        return modes.join(', ');
    }
    function calculateMin(d) { return d.length === 0 ? 0 : Math.min(...d); }
    function calculateMax(d) { return d.length === 0 ? 0 : Math.max(...d); }
    function calculateRange(d) { return d.length === 0 ? 0 : Math.max(...d) - Math.min(...d); }

    function calculateFrequencyDistribution(d) {
        if (d.length === 0) return { classes: [], fi: [], fr: [], Fi: [], Fr: [] };
        const s = [...d].sort((a, b) => a - b);
        const min = Math.min(...d), max = Math.max(...d), n = d.length;
        const k = Math.ceil(1 + 3.322 * Math.log10(n));
        const range = max - min;
        let w = range === 0 ? 1 : Math.ceil(range / k);
        const classes = [], fi = new Array(k).fill(0), fr = new Array(k).fill(0), Fi = new Array(k).fill(0), Fr = new Array(k).fill(0);
        let lb = min;
        for (let i = 0; i < k; i++) {
            let ub = lb + w;
            if (i === k - 1) ub = max + 0.0001;
            classes.push(`${lb.toFixed(1)} - ${ub.toFixed(1)}`);
            for (const v of s) { if (v >= lb && (i === k - 1 ? v <= max : v < ub)) fi[i]++; }
            lb = ub;
        }
        let cFi = 0;
        for (let i = 0; i < k; i++) {
            fr[i] = fi[i] / n; cFi += fi[i]; Fi[i] = cFi; Fr[i] = Fi[i] / n;
        }
        return { classes, fi, fr, Fi, Fr };
    }

    function renderHistoryCharts(index, dist, data) {
        const isDark = body.classList.contains('dark-mode');
        const textColor = isDark ? '#F1FAEE' : '#1D3557';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
        const opt = {
            responsive: true,
            scales: {
                y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor } },
                x: { grid: { color: gridColor }, ticks: { color: textColor } }
            },
            plugins: { legend: { labels: { color: textColor, font: { family: 'Outfit' } } } }
        };

        new Chart(document.getElementById(`histogram-${index}`).getContext('2d'), {
            type: 'bar',
            data: {
                labels: dist.classes,
                datasets: [{ label: 'Fi', data: dist.fi, backgroundColor: 'rgba(230, 57, 70, 0.7)', borderColor: isDark ? '#FFF' : '#1D3557', borderWidth: 1 }]
            },
            options: opt
        });

        new Chart(document.getElementById(`polygon-${index}`).getContext('2d'), {
            type: 'line',
            data: {
                labels: dist.classes,
                datasets: [{ label: 'Fi', data: dist.fi, borderColor: '#00308F', backgroundColor: 'rgba(0, 48, 143, 0.2)', fill: true, tension: 0.4 }]
            },
            options: opt
        });

        new Chart(document.getElementById(`ogive-${index}`).getContext('2d'), {
            type: 'line',
            data: {
                labels: dist.classes,
                datasets: [{ label: 'Acc', data: dist.Fi, borderColor: '#FFB703', backgroundColor: 'rgba(255, 183, 3, 0.2)', fill: true, tension: 0.4 }]
            },
            options: opt
        });

        const counts = {}; data.forEach(d => counts[d] = (counts[d] || 0) + 1);
        const sorted = Object.entries(counts).sort(([,a],[,b]) => b-a);
        const paretoL = sorted.map(([v]) => v), paretoD = sorted.map(([,c]) => c);
        const total = paretoD.reduce((s, c) => s + c, 0);
        let cum = 0; const paretoC = paretoD.map(c => { cum += (c / total) * 100; return cum; });

        new Chart(document.getElementById(`pareto-${index}`).getContext('2d'), {
            type: 'bar',
            data: {
                labels: paretoL,
                datasets: [{ label: 'Fi', data: paretoD, backgroundColor: 'rgba(230, 57, 70, 0.7)', order: 1 },
                           { label: '%', data: paretoC, type: 'line', borderColor: '#FFB703', yAxisID: 'y1', order: 0 }]
            },
            options: { ...opt, scales: { ...opt.scales, y1: { type: 'linear', position: 'right', beginAtZero: true, max: 100, grid: { drawOnChartArea: false }, ticks: { color: textColor } } } }
        });
    }

    function renderHistory() {
        const stored = localStorage.getItem(HISTORY_KEY);
        history = stored ? JSON.parse(stored) : [];
        historyList.innerHTML = '';
        if (history.length === 0) {
            historyList.innerHTML = '<p class="text-muted">No hay historial.</p>';
            return;
        }

        history.forEach((item, index) => {
            const data = parseData(item);
            const dist = calculateFrequencyDistribution(data);
            const card = document.createElement('div');
            card.classList.add('history-card');
            card.innerHTML = `
                <div class="history-header"><h3>Análisis #${history.length - index}</h3><p class="history-data-list">Datos: ${item}</p></div>
                <div class="stats-grid">
                    <div class="stat-card"><strong>Media</strong><span>${calculateMean(data).toFixed(2)}</span></div>
                    <div class="stat-card"><strong>Mediana</strong><span>${calculateMedian(data).toFixed(2)}</span></div>
                    <div class="stat-card"><strong>Moda</strong><span>${calculateMode(data)}</span></div>
                </div>
                <div class="table-container">
                    <table><thead><tr><th>Clase</th><th>fi</th><th>fr</th><th>Fi</th><th>Fr</th></tr></thead>
                    <tbody>${dist.classes.map((c, i) => `<tr><td>${c}</td><td>${dist.fi[i]}</td><td>${dist.fr[i].toFixed(4)}</td><td>${dist.Fi[i]}</td><td>${dist.Fr[i].toFixed(4)}</td></tr>`).join('')}</tbody>
                    </table>
                </div>
                <div class="charts-grid" style="margin-top:1.5rem">
                    <div class="chart-container"><canvas id="histogram-${index}"></canvas></div>
                    <div class="chart-container"><canvas id="polygon-${index}"></canvas></div>
                    <div class="chart-container"><canvas id="ogive-${index}"></canvas></div>
                    <div class="chart-container"><canvas id="pareto-${index}"></canvas></div>
                </div>
            `;
            historyList.appendChild(card);
            renderHistoryCharts(index, dist, data);
        });
    }

    clearHistoryBtn.addEventListener('click', () => { if (confirm('¿Limpiar historial?')) { localStorage.removeItem(HISTORY_KEY); renderHistory(); } });
    backToMainBtn.addEventListener('click', () => window.location.href = 'index.html');

    renderHistory();
});
