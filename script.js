/* ==========================================
  FINAL CONSOLIDATED script.js
  - Robust DOMContentLoaded wrapper
  - Ensures gc listeners are attached whether GC is input or span
  - Triggers all dependent calculations when any upstream value changes
  - Handles formatting / empty values safely
========================================== */
const FX_RATE = 88.5;
document.addEventListener("DOMContentLoaded", () => {
 /* ---------- helper: safe parse ---------- */
 function safeParseFloat(val) {
   if (val === undefined || val === null) return NaN;
   if (typeof val === "number") return val;
   return parseFloat(String(val).replace(/[^0-9.\-]/g, "")); // strip $ and non-numeric
 }
 /* ---------- DATE VALIDATION ---------- */
 const dateField = document.getElementById("date");
 if (dateField) {
   dateField.addEventListener("change", function () {
     const d = new Date(this.value);
     const t = new Date(); t.setHours(0,0,0,0);
     if (this.value && d < t) { alert("Date cannot be earlier than today."); this.value = ""; }
   });
 }
 const firstSample = document.getElementById("first_sample_date");
 if (firstSample) {
   firstSample.addEventListener("change", function () {
     const mainVal = document.getElementById("date").value;
     const main = mainVal ? new Date(mainVal) : null;
     const sample = this.value ? new Date(this.value) : null;
     if (main && sample && sample < main) { alert("First sample submission cannot be earlier than the project date."); this.value = ""; }
   });
 }
 const closureDate = document.getElementById("closure_date");
 if (closureDate) {
   closureDate.addEventListener("change", function () {
     const sampleVal = document.getElementById("first_sample_date").value;
     const sample = sampleVal ? new Date(sampleVal) : null;
     const clos = this.value ? new Date(this.value) : null;
     if (sample && clos && clos < sample) { alert("Expected closure date cannot be earlier than sample submission."); this.value = ""; }
   });
 }
 /* ---------- EMAIL + PHONE VALIDATION ---------- */
 const emailField = document.getElementById("customer_email");
 if (emailField) {
   emailField.addEventListener("blur", function () {
     if (this.value.trim() === "" || !this.checkValidity()) {
       alert("Enter a valid email address.");
       this.style.border = "2px solid red";
     } else { this.style.border = ""; }
   });
 }
 const phoneField = document.getElementById("customer_phone");
 if (phoneField) {
   phoneField.addEventListener("input", function () {
     this.value = this.value.replace(/\D/g, "");
   });
 }
 /* ---------- CALC HELPERS ---------- */
 function getTotalPotentialValueNumber() {
   const tp = document.getElementById("total_potential");
   if (!tp) return NaN;
   return safeParseFloat(tp.textContent); // already strips $ and M
 }
 function getGCValueNumber() {
   const gc = document.getElementById("gc_margin");
   if (!gc) return NaN;
   // gc may be <input> (value) or <span> (textContent)
   return safeParseFloat(gc.value !== undefined ? gc.value : gc.textContent);
 }
 /* ---------- CALCULATE TOTAL POTENTIAL ($M) ---------- */
 function calculateTotalPotential() {
   const price = safeParseFloat(document.getElementById("target_price").value);
   const demand = safeParseFloat(document.getElementById("project_total_demand").value);
   const out = document.getElementById("total_potential");
   if (!out) return;
   if (!price || !demand) {
     out.textContent = "";
     // still recalc dependents to clear them
     calculateTotalPotentialGC();
     calculateAnnualGC();
     calculateRevenueFirstOrder(); // may clear revenue if needed
     return;
   }
   const result = ((price / FX_RATE) * 1000 * demand) / 1_000_000;
   out.textContent = `$${result.toFixed(2)} M`;
   // trigger downstream
   calculateTotalPotentialGC();
   calculateAnnualGC();
   calculateRevenueFirstOrder();
 }
 /* ---------- CALCULATE REVENUE (Annual expected revenue $M) ---------- */
 function calculateRevenueFirstOrder() {
   const price = safeParseFloat(document.getElementById("target_price").value);
   const volume = safeParseFloat(document.getElementById("volume_first_order").value);
   const out = document.getElementById("revenue_first_order");
   if (!out) return;
   if (!price || !volume) { out.textContent = ""; return; }
   const result = ((price / FX_RATE) * 1000 * volume) / 1_000_000;
   out.textContent = `$${result.toFixed(2)} M`;
 }
 /* ---------- CALCULATE TOTAL POTENTIAL GC ($M) ---------- */
 function calculateTotalPotentialGC() {
   const totalPotential = getTotalPotentialValueNumber();
   const gc = getGCValueNumber();
   const out = document.getElementById("total_potential_gc");
   if (!out) return;
   if (!totalPotential || !gc) { out.textContent = ""; return; }
   const result = totalPotential * (gc / 100);
   out.textContent = `$${result.toFixed(2)} M`;
 }
 /* ---------- CALCULATE ANNUAL GC ($M) ---------- */
 function calculateAnnualGC() {
   // Annual GC uses Total Potential ($M) * GC% as per your spec
   const totalPotential = getTotalPotentialValueNumber();
   const gc = getGCValueNumber();
   const out = document.getElementById("annual_gc_usd");
   if (!out) return;
   if (!totalPotential || !gc) { out.textContent = ""; return; }
   const result = totalPotential * (gc / 100);
   out.textContent = `$${result.toFixed(2)} M`;
 }
 /* ---------- ATTACH LISTENERS TO FIELDS THAT DRIVE CALCULATIONS ---------- */
 // price, project demand
 const targetPriceEl = document.getElementById("target_price");
 if (targetPriceEl) {
   targetPriceEl.addEventListener("input", () => {
     calculateTotalPotential();
     calculateRevenueFirstOrder();
     // downstream functions are called inside calculateTotalPotential
   });
 }
 const projectDemandEl = document.getElementById("project_total_demand");
 if (projectDemandEl) {
   projectDemandEl.addEventListener("input", () => {
     // sync to commercial visible field
     const commercialSpan = document.getElementById("commercial_total_demand");
     if (commercialSpan) commercialSpan.textContent = projectDemandEl.value || "";
     calculateTotalPotential();
   });
 }
 // volume first order (annual expected volume)
 const volFirstEl = document.getElementById("volume_first_order");
 if (volFirstEl) volFirstEl.addEventListener("input", () => {
   calculateRevenueFirstOrder();
 });
 /* ---------- GC% handling: ensure listeners are attached whether GC is input or span ---------- */
 function attachGCInputListenerIfNeeded() {
   const gc = document.getElementById("gc_margin");
   if (!gc) return;
   // If gc is an input element, attach 'input' listener
   if (gc.tagName.toLowerCase() === "input") {
     // remove any previous handler by cloning (safe approach)
     const newGc = gc.cloneNode(true);
     gc.parentNode.replaceChild(newGc, gc);
     newGc.addEventListener("input", () => {
       calculateTotalPotentialGC();
       calculateAnnualGC();
     });
   } else {
     // if gc is a span, we don't need an input listener; but we still recalc
     calculateTotalPotentialGC();
     calculateAnnualGC();
   }
 }
 /* ---------- product category change: replaces GC cell accordingly ---------- */
 const productCategoryEl = document.getElementById("product_category");
 if (productCategoryEl) {
   productCategoryEl.addEventListener("change", function () {
     const cell = document.getElementById("gc_margin_cell");
     if (!cell) return;
     if (this.value === "Savoury & Culinary") {
       cell.className = "readonly";
       // set span with 20 and ID gc_margin for consistent access
       cell.innerHTML = `<span id="gc_margin">20</span>`;
     } else {
       cell.className = "editable";
       cell.innerHTML = `<input id="gc_margin" type="number">`;
     }
     // always attach listener if needed and recalc
     attachGCInputListenerIfNeeded();
     calculateTotalPotentialGC();
     calculateAnnualGC();
   });
 }
 /* ---------- INITIAL GC init (page load) ---------- */
 function initGCCell() {
   const cell = document.getElementById("gc_margin_cell");
   if (!cell) return;
   const cat = (productCategoryEl && productCategoryEl.value) || "";
   if (cat === "Savoury & Culinary") {
     cell.className = "readonly";
     cell.innerHTML = `<span id="gc_margin">20</span>`;
   } else {
     // If the HTML already has an input, keep it; otherwise create it
     if (!document.getElementById("gc_margin")) {
       cell.className = "editable";
       cell.innerHTML = `<input id="gc_margin" type="number">`;
     } else {
       cell.className = "editable";
     }
   }
   attachGCInputListenerIfNeeded();
 }
 initGCCell();
 /* ---------- ensure total_potential_gc and annual_gc recalc when GC cell changes via script ---------- */
 // If anywhere in future the GC span is changed programmatically we can call attachGCInputListenerIfNeeded() + recalc functions.
 /* ---------- Ensure revenue & totals are computed if form fields have prefilled values on load ---------- */
 // run initial computations if some fields are prefilled
 calculateTotalPotential();
 calculateRevenueFirstOrder();
 calculateTotalPotentialGC();
 calculateAnnualGC();
}); // DOMContentLoaded end