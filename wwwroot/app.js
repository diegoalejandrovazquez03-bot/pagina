document.addEventListener('DOMContentLoaded', () => {
    // --- 1. DECLARACIÓN DE VARIABLES ---
    const getEl = (id) => document.getElementById(id);
    const dataInputField = getEl('data-input-field');
    const generateDataBtn = getEl('generate-data-btn');
    const processDataBtn = getEl('process-data-btn');
    const dataErrorMessage = getEl('data-error-message');
    const processedDataOutput = getEl('processed-data-output');
    const meanSpan = getEl('mean');
    const medianSpan = getEl('median');
    const modeSpan = getEl('mode');
    const minSpan = getEl('min');
    const maxSpan = getEl('max');
    const rangeSpan = getEl('range');
    const varianceSpan = getEl('variance');
    const stdDevSpan = getEl('std-dev');
    const cvSpan = getEl('cv');
    const interpretationText = getEl('interpretation-text');
    const copyReportBtn = getEl('copy-report-btn');
    const frequencyTableBody = document.querySelector('#frequency-table tbody');
    const histogramCtx = getEl('histogram-chart').getContext('2d');
    const frequencyPolygonCtx = getEl('frequency-polygon-chart').getContext('2d');
    const ogiveCtx = getEl('ogive-chart').getContext('2d');
    const paretoCtx = getEl('pareto-chart').getContext('2d');
    let histogramChart, frequencyPolygonChart, ogiveChart, paretoChart;
    const setAInput = getEl('setA');
    const setBInput = getEl('setB');
    const performSetOperationsBtn = getEl('perform-set-operations');
    const setOperationsOutput = getEl('set-operations-output');
    const probAInput = getEl('probA');
    const probBInput = getEl('probB');
    const calculateProbabilityBtn = getEl('calculate-probability');
    const probabilityOutput = getEl('probability-output');
    const customTreeInput = getEl('custom-tree-input');
    const generateTreeBtn = getEl('generate-tree-btn');
    const simulatePathBtn = getEl('simulate-path-btn');
    const treeDiagramOutput = getEl('tree-diagram-output');
    const simulationResult = getEl('simulation-result');
    const favoriteSongInput = getEl('favorite-song');
    const customSongStyle = getEl('custom-song-style');
    const rateSongBtn = getEl('rate-song-btn');
    const songResultOutput = getEl('song-result');
    const audioVisualizer = getEl('audio-visualizer');
    const recentRatingsSpan = getEl('recent-ratings');
    let recentRatings = [];
    const viewHistoryBtn = getEl('view-history-btn');
    const themeToggleBtn = getEl('theme-toggle');
    const body = document.body;
    const HISTORY_KEY = 'processedDataHistory';
    const clearAllBtn = getEl('clear-all-btn');
    const sharePageBtn = getEl('share-page-btn');

    // --- 2. FUNCIONES DE CÁLCULO Y LÓGICA ---
    const parseData = (i) => i.split(/[\s,]+/).filter(s => s.trim()).map(Number).filter(n => !isNaN(n));
    const generateRandomData = () => Array.from({length: 20}, () => Math.floor(Math.random() * 100) + 1);
    const calculateMean = (d) => d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0;
    const calculateMedian = (d) => { if (!d.length) return 0; const s = [...d].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length % 2 === 0 ? (s[m-1]+s[m])/2 : s[m]; };
    const calculateMode = (d) => { if (!d.length) return 'N/A'; const f = {}; d.forEach(x => f[x] = (f[x] || 0) + 1); let max = 0, modes = [], u = Object.keys(f); for (const k in f) { if (f[k] > max) { max = f[k]; modes = [Number(k)]; } else if (f[k] === max) { modes.push(Number(k)); } } if ((max === 1 || modes.length === u.length) && u.length > 1) return 'No hay moda'; return modes.join(', '); };
    const calculateVariance = (d, m) => d.length ? d.map(v => Math.pow(v - m, 2)).reduce((a, b) => a + b, 0) / d.length : 0;
    const getHeroInterpretation = (cv) => { if (cv < 10) return "<b>Misión Estable</b>: Datos sólidos como la armadura de <b>Stark</b>."; if (cv < 25) return "<b>Misión en Progreso</b>: Equilibrio como el de <b>Cap. América</b>."; return "<b>Sentido Arácnido Activado</b>: Datos muy volátiles como <b>Spider-Man</b>."; };
    const calculateFrequencyDistribution = (d) => { if (!d.length) return { classes: [], fi: [], fr: [], Fi: [], Fr: [] }; const s = [...d].sort((a, b) => a - b), min = s[0], max = s[s.length-1], n = d.length, k = Math.ceil(1 + 3.322 * Math.log10(n)), w = Math.ceil((max - min) / k) || 1; const classes = [], fi = new Array(k).fill(0), fr = new Array(k).fill(0), Fi = new Array(k).fill(0), Fr = new Array(k).fill(0); let lb = min; for (let i = 0; i < k; i++) { let ub = lb + w; classes.push(`${lb.toFixed(1)} - ${ub.toFixed(1)}`); for (const v of s) { if (v >= lb && v < ub || (i === k - 1 && v === max)) fi[i]++; } lb = ub; } let cFi = 0; for (let i = 0; i < k; i++) { fr[i] = fi[i] / n; cFi += fi[i]; Fi[i] = cFi; Fr[i] = Fi[i] / n; } return { classes, fi, fr, Fi, Fr }; };
    const applyTheme = (t) => { body.classList.toggle('dark-mode', t === 'dark'); themeToggleBtn.innerHTML = t === 'dark' ? '<i class="fas fa-sun"></i> Modo Claro' : '<i class="fas fa-moon"></i> Modo Oscuro'; if (histogramChart) processDataBtn.click(); };
    const parseTreeInput = () => customTreeInput.value.split('\n').filter(l => l.trim()).map(l => { const m = l.match(/(.+)\((.+)\)/); return m ? { name: m[1].trim(), options: m[2].split(',').map(o => o.trim()) } : null; }).filter(Boolean);
    const generateTree = () => { const steps = parseTreeInput(); if (!steps.length) { treeDiagramOutput.innerHTML = "ERROR: Formato incorrecto."; return; } let r = `>>> CONFIGURACIÓN CARGADA\n\n<b>INICIO</b>\n`; const build = (l, p) => { if (l >= steps.length) return ""; const c = steps[l]; let t = ""; c.options.forEach((o, i) => { const last = i === c.options.length - 1, nP = p + (last ? "    " : "│   "); t += `${p}${last ? "└── " : "├── "}${c.name}: <span style="color: yellow;">${o}</span>\n`; t += build(l + 1, nP); }); return t; }; treeDiagramOutput.innerHTML = r + build(0, ""); simulationResult.innerHTML = ""; };
    
    // --- 3. LÓGICA DE GRÁFICOS (OPTIMIZADA) ---
    function updateCharts(dist, d) {
        const isDark = body.classList.contains('dark-mode');
        const textColor = isDark ? '#F1FAEE' : '#1D3557';
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';

        const getCommonOptions = (beginAtZero = true) => ({
            responsive: false, // Gráficos estáticos
            maintainAspectRatio: false, // No mantiene relación de aspecto al ser estáticos
            animation: false, // DESHABILITA LAS ANIMACIONES
            scales: {
                y: { beginAtZero: beginAtZero, grid: { color: gridColor }, ticks: { color: textColor, font: { family: 'Outfit' } } },
                x: { grid: { color: gridColor }, ticks: { color: textColor, font: { family: 'Outfit' } } }
            },
            plugins: {
                legend: { labels: { color: textColor, font: { family: 'Outfit', size: 14 } } },
                tooltip: {
                    backgroundColor: isDark ? '#0B121E' : '#FFFFFF',
                    titleColor: isDark ? '#FFB703' : '#C1121F',
                    bodyColor: textColor,
                    borderColor: gridColor,
                    borderWidth: 1,
                    padding: 10,
                    titleFont: { weight: 'bold', family: 'Outfit' },
                    bodyFont: { family: 'Outfit' }
                }
            }
        });

        [histogramChart, frequencyPolygonChart, ogiveChart, paretoChart].forEach(c => c?.destroy());

        histogramChart = new Chart(histogramCtx, {
            type: 'bar',
            data: { labels: dist.classes, datasets: [{ label: 'Frecuencia', data: dist.fi, backgroundColor: 'rgba(230, 57, 70, 0.7)', borderColor: textColor, borderWidth: 1 }] },
            options: getCommonOptions(true)
        });

        frequencyPolygonChart = new Chart(frequencyPolygonCtx, {
            type: 'line',
            data: { labels: dist.classes, datasets: [{ label: 'Frecuencia', data: dist.fi, borderColor: '#00308F', backgroundColor: 'rgba(0, 48, 143, 0.2)', fill: true, tension: 0.4 }] },
            options: getCommonOptions(false)
        });

        ogiveChart = new Chart(ogiveCtx, {
            type: 'line',
            data: { labels: dist.classes, datasets: [{ label: 'Frecuencia Acumulada', data: dist.Fi, borderColor: '#FFB703', backgroundColor: 'rgba(255, 183, 3, 0.2)', fill: true, tension: 0.4 }] },
            options: getCommonOptions(false)
        });

        const counts = {}; d.forEach(x => counts[x] = (counts[x] || 0) + 1);
        const sorted = Object.entries(counts).sort(([,a],[,b]) => b-a);
        const pL = sorted.map(([v]) => v), pD = sorted.map(([,c]) => c);
        const total = pD.reduce((a, b) => a + b, 0);
        let c = 0; const pC = pD.map(x => (c += (x/total)*100));
        
        let paretoOptions = getCommonOptions(true);
        paretoOptions.scales.y1 = { type: 'linear', position: 'right', beginAtZero: true, max: 100, grid: { drawOnChartArea: false }, ticks: { color: textColor } };

        paretoChart = new Chart(paretoCtx, {
            type: 'bar',
            data: {
                labels: pL,
                datasets: [
                    { label: 'Frecuencia', data: pD, backgroundColor: 'rgba(69, 123, 157, 0.7)', order: 1 },
                    { label: '% Acumulado', data: pC, type: 'line', borderColor: '#FFB703', yAxisID: 'y1', order: 0 }
                ]
            },
            options: paretoOptions
        });
    }

    // --- 4. EVENT LISTENERS ---
    themeToggleBtn.addEventListener('click', () => { const isDark = !body.classList.contains('dark-mode'); localStorage.setItem('theme', isDark ? 'dark' : 'light'); applyTheme(isDark ? 'dark' : 'light'); });
    generateDataBtn.addEventListener('click', () => { dataInputField.value = generateRandomData().join(', '); });
    processDataBtn.addEventListener('click', () => {
        const d = parseData(dataInputField.value); if (d.length !== 20) { dataErrorMessage.textContent = 'Ingresa exactamente 20 números.'; return; }
        dataErrorMessage.textContent = ''; processedDataOutput.textContent = `Datos: ${d.join(', ')}`;
        const m = calculateMean(d), v = calculateVariance(d, m), s = Math.sqrt(v), cv = m ? (s/m)*100 : 0;
        const stats = [m.toFixed(2), calculateMedian(d).toFixed(2), calculateMode(d), d.length?Math.min(...d):0, d.length?Math.max(...d):0, d.length?Math.max(...d)-Math.min(...d):0, v.toFixed(2), s.toFixed(2), cv.toFixed(2) + "%"];
        [meanSpan, medianSpan, modeSpan, minSpan, maxSpan, rangeSpan, varianceSpan, stdDevSpan, cvSpan].forEach((span, i) => span.textContent = stats[i]);
        interpretationText.innerHTML = getHeroInterpretation(cv);
        const dist = calculateFrequencyDistribution(d);
        frequencyTableBody.innerHTML = dist.classes.map((c, i) => `<tr><td>${c}</td><td>${dist.fi[i]}</td><td>${dist.fr[i].toFixed(4)}</td><td>${dist.Fi[i]}</td><td>${dist.Fr[i].toFixed(4)}</td></tr>`).join('');
        updateCharts(dist, d);
        let h = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); h.unshift(d.join(', ')); localStorage.setItem(HISTORY_KEY, JSON.stringify(h.slice(0, 20)));
    });
    copyReportBtn.addEventListener('click', () => { const report = `INFORME DE MISIÓN STARK\n------------------------\nDatos: ${processedDataOutput.textContent}\nMedia: ${meanSpan.textContent} | Desv. Est.: ${stdDevSpan.textContent}\nAnálisis: ${interpretationText.innerText}`; navigator.clipboard.writeText(report).then(() => alert('Informe de Misión copiado.')); });
    performSetOperationsBtn.addEventListener('click', () => { const a = new Set(setAInput.value.split(',').map(s => s.trim()).filter(Boolean)), b = new Set(setBInput.value.split(',').map(s => s.trim()).filter(Boolean)), u = new Set([...a, ...b]), i = new Set([...a].filter(x => b.has(x))); setOperationsOutput.innerHTML = `<p><strong>Unión:</strong> {${[...u].join(', ')}}</p><p><strong>Intersección:</strong> {${[...i].join(', ')}}</p>`; });
    calculateProbabilityBtn.addEventListener('click', () => { const pa = parseFloat(probAInput.value), pb = parseFloat(probBInput.value); probabilityOutput.innerHTML = `<p><strong>P(A ∩ B) Independiente:</strong> ${(pa * pb).toFixed(4)}</p>`; });
    generateTreeBtn.addEventListener('click', generateTree);
    simulatePathBtn.addEventListener('click', () => { const s = parseTreeInput(); if (!s.length) return; const p = s.map(step => `<span style="color: var(--secondary);">${step.options[Math.floor(Math.random() * step.options.length)]}</span>`); simulationResult.innerHTML = `SIMULACIÓN: ${p.join(" -> ")}`; });
    rateSongBtn.addEventListener('click', () => {
        const song = favoriteSongInput.value.trim(), style = customSongStyle.value.trim(); if (!song || !style) { songResultOutput.innerHTML = '<p class="error">¡Falta la canción o el estilo!</p>'; return; }
        audioVisualizer.style.display = 'flex'; songResultOutput.innerHTML = "PROCESANDO..."; rateSongBtn.disabled = true;
        setTimeout(() => {
            audioVisualizer.style.display = 'none'; rateSongBtn.disabled = false;
            const rating = Math.floor(Math.random() * 3) + 8;
            songResultOutput.innerHTML = `<strong>${rating}/10</strong> - Estilo <strong>"${style}"</strong> analizado.`;
            recentRatings.unshift(`${song.substring(0, 15)}... (${rating})`);
            if (recentRatingsSpan) recentRatingsSpan.textContent = recentRatings.slice(0, 3).join(' | ');
        }, 1200);
    });
    clearAllBtn.addEventListener('click', () => {
        const inputs = [dataInputField, favoriteSongInput, customSongStyle]; inputs.forEach(i => i.value = '');
        const outputs = [dataErrorMessage, processedDataOutput, setOperationsOutput, probabilityOutput, simulationResult, songResultOutput]; outputs.forEach(o => o.innerHTML = '');
        const stats = [meanSpan, medianSpan, modeSpan, minSpan, maxSpan, rangeSpan, varianceSpan, stdDevSpan, cvSpan]; stats.forEach(s => s.textContent = '-');
        interpretationText.innerHTML = 'Procesa los datos para recibir un informe...';
        frequencyTableBody.innerHTML = '';
        treeDiagramOutput.innerHTML = '[SISTEMA LISTO]';
        recentRatings = []; if (recentRatingsSpan) recentRatingsSpan.textContent = 'Ninguna';
        [histogramChart, frequencyPolygonChart, ogiveChart, paretoChart].forEach(c => c?.destroy());
        window.scrollTo({ top: 0, behavior: 'smooth' });
        customTreeInput.value = 'Moneda 1 (Cara, Cruz)\nMoneda 2 (Cara, Cruz)';
        generateTree();
    });
    sharePageBtn.addEventListener('click', async () => {
        const shareData = { title: 'Herramienta de Probabilidad y Estadística', text: '¡Echa un vistazo a esta increíble herramienta de análisis estadístico!', url: window.location.href };
        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else {
                navigator.clipboard.writeText(window.location.href).then(() => alert('¡Enlace copiado al portapapeles!'));
            }
        } catch (err) { console.error('Error al compartir:', err); alert('No se pudo compartir.'); }
    });
    viewHistoryBtn.addEventListener('click', () => window.open('history.html', '_blank'));

    // --- 5. INICIALIZACIÓN ---
    const theme = localStorage.getItem('theme');
    if (theme) applyTheme(theme);
    generateTree();
    dataInputField.value = generateRandomData().join(', ');
    processDataBtn.click();
});
