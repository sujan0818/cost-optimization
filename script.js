// ====== SMART COST TRACKER DASHBOARD SCRIPT ======

// Field IDs and Chart Labels (Updated)
const fields = ["cloud", "development", "data", "automation", "licenses", "operations", "misc"];
const labels = [
  "Cloud Services",
  "Development Team",
  "Data Management",
  "Automation Tools",
  "Software Licenses",
  "IT Operations",
  "Miscellaneous"
];

let records = JSON.parse(localStorage.getItem("costRecords")) || [];
let pieChart, dailyChart, monthlyChart, combinedChart;

// ====== UPDATE SUMMARY CARDS ======
function updateSummary() {
  const entryCount = records.length;
  document.getElementById("entryCount").innerText = entryCount;

  const totalOriginal = records.reduce((sum, r) => sum + r.original, 0);
  const totalOptimized = records.reduce((sum, r) => sum + r.optimized, 0);
  const totalSavings = totalOriginal - totalOptimized;

  document.getElementById("sumOriginal").innerText = `₹${totalOriginal}`;
  document.getElementById("sumOptimized").innerText = `₹${totalOptimized}`;
  document.getElementById("sumSavings").innerText = `₹${totalSavings}`;
}

// ====== ADD A NEW RECORD ======
function addRecord() {
  const date = document.getElementById("dateInput").value;
  if (!date) return alert("Please select a date.");

  const costs = fields.map(f => Number(document.getElementById(f).value || 0));
  const strategy = Number(document.getElementById("strategy").value);

  const totalBefore = costs.reduce((a, b) => a + b, 0);
  const totalAfter = totalBefore * (1 - strategy / 100);
  const savings = totalBefore - totalAfter;

  records.push({ date, costs, strategy, original: totalBefore, optimized: totalAfter });
  localStorage.setItem("costRecords", JSON.stringify(records));

  updateSummary();
  updateCharts();

  document.getElementById("totalBefore").innerText = `Original Cost: ₹${totalBefore}`;
  document.getElementById("totalAfter").innerText = `Optimized Cost: ₹${totalAfter}`;
  document.getElementById("totalSavings").innerText = `Savings: ₹${savings}`;

  const percent = ((savings / totalBefore) * 100).toFixed(1);
  document.getElementById("progressFill").style.width = `${percent}%`;
  document.getElementById("progressFill").innerText = `${percent}%`;
}

// ====== UPDATE CHARTS ======
function updateCharts() {
  if (!records.length) return;

  const latest = records[records.length - 1];

  // PIE CHART
  const ctx1 = document.getElementById("pieChart").getContext("2d");
  if (pieChart) pieChart.destroy();
  pieChart = new Chart(ctx1, {
    type: "pie",
    data: {
      labels,
      datasets: [
        {
          data: latest.costs,
          backgroundColor: ["#00c6ff", "#ff7b00", "#00ff99", "#ff4d4d", "#ffcc00", "#8a2be2", "#00e5ff"]
        }
      ]
    }
  });

  // DAILY COST TREND
  const dates = records.map(r => r.date);
  const daily = records.map(r => r.original);
  const ctx2 = document.getElementById("dailyChart").getContext("2d");
  if (dailyChart) dailyChart.destroy();
  dailyChart = new Chart(ctx2, {
    type: "line",
    data: {
      labels: dates,
      datasets: [
        { label: "Daily Total Cost", data: daily, borderColor: "#00c6ff", fill: false }
      ]
    }
  });

  // MONTHLY AVERAGE COST TREND
  const monthly = calcMonthlyAverage();
  const ctx3 = document.getElementById("monthlyChart").getContext("2d");
  if (monthlyChart) monthlyChart.destroy();
  monthlyChart = new Chart(ctx3, {
    type: "bar",
    data: {
      labels: Object.keys(monthly),
      datasets: [
        { label: "Monthly Average", data: Object.values(monthly), backgroundColor: "#ff7b00" }
      ]
    }
  });

  // COMBINED CHART
  const ctx4 = document.getElementById("combinedChart").getContext("2d");
  if (combinedChart) combinedChart.destroy();
  combinedChart = new Chart(ctx4, {
    type: "line",
    data: {
      labels: dates,
      datasets: [
        { label: "Daily", data: daily, borderColor: "#00c6ff", fill: false },
        { label: "Optimized", data: records.map(r => r.optimized), borderColor: "#00ff99", fill: false }
      ]
    }
  });
}

// ====== MONTHLY AVERAGE CALCULATION ======
function calcMonthlyAverage() {
  const months = {};
  records.forEach(r => {
    const month = r.date.slice(0, 7);
    if (!months[month]) months[month] = [];
    months[month].push(r.original);
  });
  const avg = {};
  for (const m in months)
    avg[m] = months[m].reduce((a, b) => a + b, 0) / months[m].length;
  return avg;
}

// ====== PREDICTION ======
function predictNextMonth() {
  const monthly = calcMonthlyAverage();
  const vals = Object.values(monthly);
  if (vals.length < 2) return alert("Not enough data to predict.");
  const avgChange = vals[vals.length - 1] - vals[vals.length - 2];
  const prediction = vals[vals.length - 1] + avgChange;
  document.getElementById("predictionResult").innerText = `Predicted next month cost: ₹${prediction.toFixed(2)}`;
}

// ====== EXPORT TO CSV ======
function downloadCSV() {
  let csv = "Date,Original,Optimized,Savings\n";
  records.forEach(r => {
    csv += `${r.date},${r.original},${r.optimized},${r.original - r.optimized}\n`;
  });
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "cost_data.csv";
  a.click();
}

// ====== EXPORT TO PDF ======
async function downloadPDF() {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF();
  pdf.text("Smart Cost Tracker Report", 10, 10);
  const canvas = await html2canvas(document.body);
  const imgData = canvas.toDataURL("image/png");
  pdf.addImage(imgData, "PNG", 10, 20, 180, 160);
  pdf.save("SmartCostTracker_Report.pdf");
}

// ====== CLEAR ALL DATA ======
function clearData() {
  if (confirm("Are you sure you want to clear all records?")) {
    records = [];
    localStorage.removeItem("costRecords");
    updateSummary();
    if (pieChart) pieChart.destroy();
    if (dailyChart) dailyChart.destroy();
    if (monthlyChart) monthlyChart.destroy();
    if (combinedChart) combinedChart.destroy();
    alert("All data cleared successfully!");
  }
}

// ====== FILTER DATA ======
function filterData() {
  const from = document.getElementById("fromDate").value;
  const to = document.getElementById("toDate").value;
  const filtered = records.filter(r => (!from || r.date >= from) && (!to || r.date <= to));
  if (!filtered.length) return alert("No data found for the selected range.");
  alert(`Filtered ${filtered.length} record(s) found.`);
}

// ====== FEEDBACK ======
function toggleFeedback() {
  document.querySelector(".feedback").classList.toggle("show");
}
function submitFeedback() {
  const text = document.getElementById("feedbackText").value.trim();
  if (!text) return alert("Please enter your feedback!");
  alert("Thank you for your feedback!");
  document.getElementById("feedbackText").value = "";
}

// ====== SCREENSHOT DOWNLOAD ======
function downloadScreenshot() {
  html2canvas(document.body).then(canvas => {
    const link = document.createElement("a");
    link.download = "SmartCostTracker_Dashboard.png";
    link.href = canvas.toDataURL();
    link.click();
  });
}

// ====== LOGOUT ======
function logout() {
  alert("Logged out successfully!");
  localStorage.removeItem("loggedInUser");
  window.location.href = "login.html";
}

// ====== INITIALIZE ======
updateSummary();
updateCharts();
