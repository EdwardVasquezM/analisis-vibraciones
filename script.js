document.addEventListener('DOMContentLoaded', () => {
    // --- Referencias al DOM ---
    const inputs = {
        m: document.getElementById('mass'),
        k: document.getElementById('stiffness'),
        c: document.getElementById('damping'),
        x0: document.getElementById('initPos'),
        v0: document.getElementById('initVel'),
        F0: document.getElementById('forceAmp'),
        w: document.getElementById('forceFreq'),
        tMax: document.getElementById('timeMax'),
        dt: document.getElementById('dt'),
    };

    const metrics = {
        wn: document.getElementById('wn-val'),
        tn: document.getElementById('tn-val'),
        zeta: document.getElementById('zeta-val'),
        xmax: document.getElementById('xmax-val'),
    };

    const canvas = document.getElementById('vibrationChart').getContext('2d');
    let chartInstance = null;
    let simulationData = [];

    // --- Motor Matemático (RK4) ---
    function solveSystem(params) {
        const { m, k, c, x0, v0, F0, w, tMax, dt } = params;

        // Estado inicial
        let t = 0;
        let x = x0;
        let v = v0;

        let results = [];
        results.push({ t, x, v });

        // Función de derivadas para el espacio de estados
        // dx/dt = v
        // dv/dt = (F(t) - c*v - k*x) / m
        const derivs = (t, state) => {
            const currentX = state.x;
            const currentV = state.v;

            const F_t = (F0 === 0) ? 0 : F0 * Math.sin(w * t);

            const dxdt = currentV;
            const dvdt = (F_t - c * currentV - k * currentX) / m;

            return { dxdt, dvdt };
        };

        const totalSteps = Math.ceil(tMax / dt);

        for (let i = 0; i < totalSteps; i++) {
            // RK4 Integración
            let k1 = derivs(t, { x, v });

            let k2t = t + 0.5 * dt;
            let k2x = x + 0.5 * dt * k1.dxdt;
            let k2v = v + 0.5 * dt * k1.dvdt;
            let k2 = derivs(k2t, { x: k2x, v: k2v });

            let k3t = t + 0.5 * dt;
            let k3x = x + 0.5 * dt * k2.dxdt;
            let k3v = v + 0.5 * dt * k2.dvdt;
            let k3 = derivs(k3t, { x: k3x, v: k3v });

            let k4t = t + dt;
            let k4x = x + dt * k3.dxdt;
            let k4v = v + dt * k3.dvdt;
            let k4 = derivs(k4t, { x: k4x, v: k4v });

            // Actualizar estado
            x = x + (dt / 6.0) * (k1.dxdt + 2 * k2.dxdt + 2 * k3.dxdt + k4.dxdt);
            v = v + (dt / 6.0) * (k1.dvdt + 2 * k2.dvdt + 2 * k3.dvdt + k4.dvdt);
            t = t + dt;

            results.push({ t, x, v });
        }

        return results;
    }

    // --- Cálculos de Propiedades ---
    function updateMetrics(params) {
        const { m, k, c, x0 } = params;
        const wn = Math.sqrt(k / m);
        const tn = (2 * Math.PI) / wn;
        const cc = 2 * Math.sqrt(k * m); // Amortiguamiento crítico
        const zeta = c / cc;

        // Máximo desplazamiento en la simulación actual (en metros)
        let maxDisp = 0;
        simulationData.forEach(p => {
            if (Math.abs(p.x) > maxDisp) maxDisp = Math.abs(p.x);
        });

        metrics.wn.textContent = `${wn.toFixed(2)} rad/s`;
        metrics.tn.textContent = `${tn.toFixed(3)} s`;
        metrics.zeta.textContent = `${zeta.toFixed(4)}`;
        // Mostrar en mm
        metrics.xmax.textContent = `${(maxDisp * 1000).toFixed(2)} mm`;
    }

    // --- Chart.js ---
    function initChart() {
        const config = {
            type: 'line',
            data: {
                datasets: [
                    {
                        label: 'Desplazamiento (mm)',
                        borderColor: '#00d4ff', // Cyan
                        backgroundColor: 'rgba(0, 212, 255, 0.1)',
                        borderWidth: 2,
                        pointRadius: 0,
                        fill: false,
                        data: [],
                        yAxisID: 'y',
                    },
                    {
                        label: 'Velocidad (mm/s)',
                        borderColor: '#ff0055', // Magenta/Reddish
                        backgroundColor: 'rgba(255, 0, 85, 0.1)',
                        borderWidth: 2,
                        pointRadius: 0,
                        fill: false,
                        data: [],
                        yAxisID: 'y1',
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                interaction: {
                    mode: 'index',
                    intersect: false,
                },
                plugins: {
                    legend: {
                        labels: { color: '#94a3b8' }
                    },
                    tooltip: {
                        mode: 'index',
                        intersect: false,
                    }
                },
                scales: {
                    x: {
                        type: 'linear',
                        title: { display: true, text: 'Tiempo (s)', color: '#94a3b8' },
                        grid: { color: '#2d3340' },
                        ticks: { color: '#94a3b8' }
                    },
                    y: {
                        type: 'linear',
                        display: true,
                        position: 'left',
                        title: { display: true, text: 'Desplazamiento (mm)', color: '#00d4ff' },
                        grid: { color: '#2d3340' },
                        ticks: { color: '#94a3b8' }
                    },
                    y1: {
                        type: 'linear',
                        display: true,
                        position: 'right',
                        title: { display: true, text: 'Velocidad (mm/s)', color: '#ff0055' },
                        grid: { drawOnChartArea: false }, // only want the grid lines for one axis to show up
                        ticks: { color: '#94a3b8' }
                    }
                }
            }
        };
        chartInstance = new Chart(canvas, config);
    }

    function updateChart(data) {
        // Convertir m -> mm y m/s -> mm/s para el gráfico
        const plotDataDisp = data.map(pt => ({ x: pt.t, y: pt.x * 1000 }));
        const plotDataVel = data.map(pt => ({ x: pt.t, y: pt.v * 1000 }));

        chartInstance.data.datasets[0].data = plotDataDisp;
        chartInstance.data.datasets[1].data = plotDataVel;
        chartInstance.update();
    }

    // --- Flujo Principal ---
    function runSimulation() {
        // Leer valores (Inputs de UI están en mm, convertir a SI para cálculo)
        const x0_mm = parseFloat(inputs.x0.value);
        const v0_mms = parseFloat(inputs.v0.value);

        const params = {
            m: parseFloat(inputs.m.value),
            k: parseFloat(inputs.k.value),
            c: parseFloat(inputs.c.value),
            x0: x0_mm / 1000,    // mm -> m
            v0: v0_mms / 1000,   // mm/s -> m/s
            F0: parseFloat(inputs.F0.value),
            w: parseFloat(inputs.w.value),
            tMax: parseFloat(inputs.tMax.value),
            dt: parseFloat(inputs.dt.value)
        };

        // Validaciones básicas
        if (params.m <= 0) { alert("La masa debe ser > 0"); return; }
        if (params.dt <= 0) { alert("El paso de tiempo debe ser > 0"); return; }

        // Resolver (El solver trabaja en SI: metros, segundos, kg, Newtons)
        simulationData = solveSystem(params);

        // Actualizar UI
        updateChart(simulationData);
        updateMetrics(params);
    }

    // --- Exportar ---
    function downloadCSV() {
        if (!simulationData.length) return;

        let csvContent = "data:text/csv;charset=utf-8,Tiempo [s],Desplazamiento [mm],Velocidad [mm/s]\n";
        simulationData.forEach(row => {
            // Convertir a mm y mm/s para el CSV
            const x_mm = row.x * 1000;
            const v_mms = row.v * 1000;
            csvContent += `${row.t.toFixed(4)},${x_mm.toFixed(6)},${v_mms.toFixed(6)}\n`;
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "resultados_vibracion.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function downloadImage() {
        if (!chartInstance) return;
        const link = document.createElement("a");
        link.download = "grafico_vibracion.png";
        link.href = document.getElementById('vibrationChart').toDataURL('image/png');
        link.click();
    }

    // --- Event Listeners ---
    document.getElementById('calcBtn').addEventListener('click', runSimulation);
    document.getElementById('downloadCsvBtn').addEventListener('click', downloadCSV);
    document.getElementById('downloadImgBtn').addEventListener('click', downloadImage);

    // Auto-calculo inicial
    initChart();
    runSimulation();
});
