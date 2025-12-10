/* =====================================================
  score.js – FINAL PROJECT SCORING ENGINE (v3.0 FINAL)
  Includes:
  - Fixed scoring models
  - Score breakdown population
  - Corrected boundary logic (0.3, 0.5)
  - Works with dynamic GC field
===================================================== */
/* =========================
  COMMON HELPERS
========================= */
function parseMValue(text) {
   if (!text) return 0;
   return parseFloat(text.replace("$", "").replace("M", "").trim()) || 0;
}
function safeFloat(val) {
   const f = parseFloat(val);
   return isNaN(f) ? 0 : f;
}
/* =========================
  DEMAND SCORE
========================= */
const demandBenchmarks = {
   "Bakery": 50,
   "Beverages": 48,
   "Chocolate & Confectionary": 80,
   "Dairy & Desserts": 60,
   "Savoury & Culinary": 36,
   "Snacking": 60
};
function getDemandScore(category, totalDemand) {
   if (!category || !totalDemand) return 0;
   const bm = demandBenchmarks[category];
   if (!bm) return 0;
   const ratio = totalDemand / bm;
   if (ratio < 0.33) return 20;
   if (ratio < 0.67) return 40;
   if (ratio < 1.00) return 60;
   if (ratio < 1.50) return 80;
   return 100;
}
/* =========================
  ADDRESSABLE DEMAND SCORE
========================= */
function getAddressableDemandScore(category, volume, demand) {
   if (!category || !volume || !demand) return 0;
   const ratio = volume / demand;
   if (ratio < 0.33) return 20;
   if (ratio < 0.67) return 40;
   if (ratio < 1.00) return 60;
   if (ratio < 1.50) return 80;
   return 100;
}
/* =========================
  TIMELINE SCORE
========================= */
const timelineScoreTable = {
   "Product benchmarking":    [60, 80, 50, 40, 30, 10],
   "New product development": [25, 50, 75, 50, 25, 10],
   "Process innovation":      [25, 50, 75, 50, 25, 25],
   "Defend existing sale":    [60, 80, 50, 45, 30, 10]
};
function computeTimelineDays() {
   const startVal = document.getElementById("date").value;
   const endVal = document.getElementById("closure_date").value;
   if (!startVal || !endVal) return 0;
   const s = new Date(startVal);
   const e = new Date(endVal);
   if (isNaN(s) || isNaN(e) || e <= s) return 0;
   return Math.ceil((e - s) / (1000 * 60 * 60 * 24));
}
function getTimelineScore(projectType, days) {
   const row = timelineScoreTable[projectType];
   if (!row) return 0;
   if (days < 30) return row[0];
   if (days < 45) return row[1];
   if (days < 60) return row[2];
   if (days < 90) return row[3];
   if (days < 120) return row[4];
   return row[5];
}
/* =========================
  MARGIN SCORE
========================= */
const marginScoreTable = {
   "Bakery":                    [25, 50, 60, 75, 80, 85],
   "Beverages":                 [25, 50, 60, 75, 80, 85],
   "Chocolate & Confectionary": [25, 50, 60, 75, 80, 85],
   "Dairy & Desserts":          [25, 50, 60, 75, 80, 85],
   "Savoury & Culinary":        [0, 0, 0, 100, 0, 0], // fixed score
   "Snacking":                  [25, 50, 60, 75, 80, 85]
};
function fetchGCMargin() {
   const el = document.getElementById("gc_margin");
   if (!el) return null;
   const raw = (el.value || el.textContent || "").trim();
   if (!raw) return null;
   const num = parseFloat(raw);
   return isNaN(num) ? null : num;
}
function getMarginScore(category, gc) {
   if (!category || gc === null) return 0;
   const row = marginScoreTable[category];
   if (!row) return 0;
   if (gc < 5) return row[0];
   if (gc < 10) return row[1];
   if (gc < 15) return row[2];
   if (gc < 20) return row[3];
   if (gc < 25) return row[4];
   return row[5];
}
/* =========================
  REVENUE SCORE
========================= */
const revenueCutoff = {
   "Bakery": 0.1,
   "Beverages": 0.2,
   "Chocolate & Confectionary": 0.2,
   "Dairy & Desserts": 0.15,
   "Savoury & Culinary": 0.1,
   "Snacking": 0.12
};
function getRevenueScore(category, annualRevenue) {
   if (!category || !annualRevenue) return 0;
   const cutoff = revenueCutoff[category];
   if (!cutoff) return 0;
   const ratio = annualRevenue / cutoff;
   if (ratio < 0.20) return 20;
   if (ratio < 0.40) return 40;
   if (ratio < 0.60) return 60;
   if (ratio < 0.80) return 80;
   return 100;
}
/* =========================
  MASTER SCORE CALCULATION
========================= */
function computeProjectScores() {
   const category = document.getElementById("product_category").value;
   const totalDemand = safeFloat(document.getElementById("project_total_demand").value);
   const annualVolume = safeFloat(document.getElementById("volume_first_order").value);
   const annualRevenue = parseMValue(document.getElementById("revenue_first_order").textContent);
   const projectType = document.getElementById("type_of_project").value;
   const days = computeTimelineDays();
   const gc = fetchGCMargin();
   let marginScore = 0;
   if (category === "Savoury & Culinary") {
       marginScore = 100;
   } else {
       marginScore = (gc !== null) ? getMarginScore(category, gc) : 0;
   }
   return {
       demandScore: getDemandScore(category, totalDemand),
       addrDemandScore: getAddressableDemandScore(category, annualVolume, totalDemand),
       timelineScore: getTimelineScore(projectType, days),
       marginScore,
       revenueScore: getRevenueScore(category, annualRevenue)
   };
}
/* =========================
  FINAL SCORE
========================= */
function computeFinalScore(scores) {
   // divide by 100 to convert to 0–1 scale
   return (
       scores.demandScore +
       scores.addrDemandScore +
       scores.timelineScore +
       scores.marginScore +
       scores.revenueScore
   ) / 5 / 100;
}
/* =========================
  DISPLAY FINAL SCORE + BREAKDOWN
========================= */
function updateProjectScoreDisplay() {
   const scores = computeProjectScores();
   const finalScore = computeFinalScore(scores);
   /* ---- breakdown values ---- */
   const setVal = (id, value) => {
       const el = document.getElementById(id);
       if (el) el.textContent = value.toFixed(2);
   };
   setVal("score_demand", scores.demandScore);
   setVal("score_addr_demand", scores.addrDemandScore);
   setVal("score_timeline", scores.timelineScore);
   setVal("score_margin", scores.marginScore);
   setVal("score_revenue", scores.revenueScore);
   /* ---- main score ---- */
   const cell = document.getElementById("project_score");
   const row = document.getElementById("justification_row");
   if (!cell) return;
   if (finalScore < 0.3) {
       cell.style.backgroundColor = "#ff4d4d";
       cell.style.color = "white";
       cell.textContent = finalScore.toFixed(2) + " — Project not viable (below 0.3)";
       row.style.display = "none";
       return;
   }
   if (finalScore >= 0.3 && finalScore <= 0.6) {
       cell.style.backgroundColor = "#ff9900";
       cell.style.color = "black";
       cell.textContent = finalScore.toFixed(2);
       row.style.display = "";
       return;
   }
   cell.style.backgroundColor = "#4CAF50";
   cell.style.color = "white";
   cell.textContent = finalScore.toFixed(2);
   row.style.display = "none";
}
/* =========================
  BUTTON HANDLER
========================= */
document.getElementById("compute_score_btn").addEventListener("click", () => {
   updateProjectScoreDisplay();
});