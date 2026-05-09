const API = window.location.origin;
const COLORS = [
    "#00c6ff","#00ff99","#ff6b6b","#ffd700","#ff9f43","#a29bfe",
    "#fd79a8","#55efc4","#fdcb6e","#e17055","#74b9ff","#81ecec",
    "#fab1a0","#636e72","#b2bec3","#6c5ce7","#00b894","#d63031",
    "#0984e3","#e84393","#2d3436","#00cec9","#ff7675","#a8e6cf",
    "#dfe6e9","#f8c291","#6a89cc","#82ccdd","#b8e994"
];
const CHART_OPTS = {
    animation: false,
    plugins: { legend: { labels: { color: "white" } } },
    scales: {
        x: { ticks: { color: "white" } },
        y: { ticks: { color: "white" } }
    }
};

let priceChartInstance = null;
let riskChartInstance = null;
let returnChartInstance = null;
let sharpeChartInstance = null;

function register() {
    fetch(API + "/register", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            email: document.getElementById("email").value,
            phone: document.getElementById("phone").value,
            password: document.getElementById("password").value
        })
    })
    .then(res => res.json())
    .then(data => alert(data.message));
}

function login() {
    fetch(API + "/login", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
            email: document.getElementById("email").value,
            password: document.getElementById("password").value
        })
    })
    .then(res => res.json())
    .then(data => {
        document.getElementById("otp").innerText = "OTP: " + data.otp;
        window.location.href = "/home";
    });
}

function selectAll() {
    document.querySelectorAll(".stock-checkbox").forEach(cb => cb.checked = true);
}

function clearAll() {
    document.querySelectorAll(".stock-checkbox").forEach(cb => cb.checked = false);
    document.getElementById("results-container").classList.add("hidden");
}

function getSelectedStocks() {
    return [...document.querySelectorAll(".stock-checkbox:checked")].map(cb => cb.value);
}

function compareAll() {
    fetch(API + "/compare")
    .then(res => res.json())
    .then(data => {
        const stocks = Object.keys(data);
        document.querySelectorAll(".stock-checkbox").forEach(cb => cb.checked = stocks.includes(cb.value));
        renderResults(stocks, data);
    });
}

function analyzeSelected() {
    const selected = getSelectedStocks();
    if (selected.length === 0) { alert("Please select at least one stock."); return; }

    Promise.all(selected.map(s => fetch(API + "/risk?stock=" + s).then(r => r.json())))
    .then(results => {
        const data = {};
        results.forEach(r => data[r.stock] = r);
        renderResults(selected, data);
    });
}

function renderResults(stocks, data) {
    renderKPIs(stocks, data);
    renderBarChart("riskChart", riskChartInstance, stocks, stocks.map(s => data[s].risk), "Risk (Volatility)", stocks.map((_, i) => COLORS[i]), inst => riskChartInstance = inst);
    renderBarChart("returnChart", returnChartInstance, stocks, stocks.map(s => data[s].return * 100), "Avg Return (%)", stocks.map((_, i) => COLORS[i]), inst => returnChartInstance = inst);
    renderBarChart("sharpeChart", sharpeChartInstance, stocks, stocks.map(s => data[s].sharpe), "Sharpe Ratio", stocks.map((_, i) => COLORS[i]), inst => sharpeChartInstance = inst);
    renderPriceChart(stocks, data);
    document.getElementById("results-container").classList.remove("hidden");
}

function renderKPIs(stocks, data) {
    const metrics = [
        { label: "Risk", key: "risk", fmt: v => v.toFixed(4), icon: "⚡", lower: true },
        { label: "Avg Return", key: "return", fmt: v => (v * 100).toFixed(2) + "%", icon: "📈", lower: false },
        { label: "Min Price", key: "min", fmt: v => "₹" + v.toFixed(2), icon: "🔻", lower: false },
        { label: "Max Price", key: "max", fmt: v => "₹" + v.toFixed(2), icon: "🔺", lower: false },
        { label: "Avg Price", key: "avg", fmt: v => "₹" + v.toFixed(2), icon: "💰", lower: false },
        { label: "Sharpe Ratio", key: "sharpe", fmt: v => v.toFixed(4), icon: "🎯", lower: false }
    ];

    const allValues = {};
    metrics.forEach(m => {
        const vals = stocks.map(s => data[s][m.key]);
        allValues[m.key] = {
            best: m.lower ? Math.min(...vals) : Math.max(...vals),
            worst: m.lower ? Math.max(...vals) : Math.min(...vals)
        };
    });

    document.getElementById("kpi-container").innerHTML = stocks.map((s, i) => `
        <div class="kpi-card" style="border-top: 4px solid ${COLORS[i]}">
            <div class="kpi-stock-name" style="color:${COLORS[i]}">${s}</div>
            <div class="kpi-grid">
                ${metrics.map(m => {
                    const val = data[s][m.key];
                    const cls = val === allValues[m.key].best ? "kpi-best" : val === allValues[m.key].worst && stocks.length > 1 ? "kpi-worst" : "";
                    return `<div class="kpi-item ${cls}">
                        <span class="kpi-icon">${m.icon}</span>
                        <span class="kpi-label">${m.label}</span>
                        <span class="kpi-value">${m.fmt(val)}</span>
                    </div>`;
                }).join("")}
            </div>
        </div>
    `).join("");
}

function renderPriceChart(stocks, data) {
    if (priceChartInstance) priceChartInstance.destroy();
    priceChartInstance = new Chart(document.getElementById("priceChart"), {
        type: "line",
        data: {
            labels: data[stocks[0]].prices.map((_, i) => `Day ${i + 1}`),
            datasets: stocks.map((s, i) => ({
                label: s,
                data: data[s].prices,
                borderColor: COLORS[i],
                backgroundColor: "transparent",
                tension: 0.4,
                pointRadius: 3
            }))
        },
        options: CHART_OPTS
    });
}

function renderBarChart(id, instance, labels, values, label, colors, setInstance) {
    if (instance) instance.destroy();
    setInstance(new Chart(document.getElementById(id), {
        type: "bar",
        data: {
            labels,
            datasets: [{ label, data: values, backgroundColor: colors }]
        },
        options: CHART_OPTS
    }));
}
