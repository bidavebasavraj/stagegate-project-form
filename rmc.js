/* ============================================================
  rmc.js — Target RMC Calculator (Standalone Module, v2.1)
============================================================== */
/* Conversion Cost Mapping */
const conversionCostTable = {
   "In N Out": 17,
   "Delish Foods": 17,
   "Rajhans Nutriments": 17,
   "3F": 25,
   "Sai Pro": 15,
   "Parsons": 25,
   "ofi Kochi": 30,
   "FbS Unjha": 20,
   "Agrostarc": 29
};
/* Safe Numeric Parser */
function rmcParse(val) {
   const num = parseFloat(val);
   return isNaN(num) ? 0 : num;
}
/* Return conversion cost */
function getConversionCostRMC() {
   const site = document.getElementById("manufacturing_site").value;
   return conversionCostTable[site] || 0;
}
/* ============================================================
  VALIDATION BEFORE RMC CALCULATION
============================================================== */
function validateRMCInputs() {
   const targetPrice = document.getElementById("target_price").value.trim();
   const delivery = document.getElementById("delivery_terms").value.trim();
   const site = document.getElementById("manufacturing_site").value.trim();
   const category = document.getElementById("product_category").value.trim();
   const gcEl = document.getElementById("gc_margin");
   let gcValue = "";
   // GC can be input or span
   if (gcEl) {
       gcValue = gcEl.tagName.toLowerCase() === "input"
           ? gcEl.value.trim()
           : gcEl.textContent.trim();
   }
   let missing = [];
   if (targetPrice === "") missing.push("Target Selling Price (INR/kg)");
   if (delivery === "") missing.push("Delivery Terms");
   if (site === "") missing.push("Manufacturing Site");
   // GC margin validation — only required if not Savoury & Culinary
   if (category !== "Savoury & Culinary" && gcValue === "") {
       missing.push("Expected GC% Margin");
   }
   if (missing.length > 0) {
       alert("Please fill all required fields before calculating RMC:\n\n" + missing.join("\n"));
       return false;
   }
   return true;
}
/* ============================================================
  RMC CALCULATION ENGINE
============================================================== */
function calculateRMC() {
   const targetPrice = rmcParse(document.getElementById("target_price").value);
   // GC margin (input OR span)
   const gcEl = document.getElementById("gc_margin");
   const gc = rmcParse(
       gcEl.tagName.toLowerCase() === "input"
           ? gcEl.value
           : gcEl.textContent
   );
   const delivery = document.getElementById("delivery_terms").value;
   const freight = (delivery === "DEL") ? 7 : 0;
   const freightComment = (delivery === "DEL") ? "DEL selected" : "EXW selected";
   const exWorksPrice = targetPrice - freight;
   const marginValue = (gc / 100) * exWorksPrice;
   const packingCost = 8; // Fixed
   const conversionCost = getConversionCostRMC();
   const rmcWithoutLoss = exWorksPrice - marginValue - packingCost - conversionCost;
   const rmcWithLoss = rmcWithoutLoss * 0.98;
   return {
       targetPrice,
       freight,
       freightComment,
       exWorksPrice,
       marginValue,
       packingCost,
       conversionCost,
       rmcWithLoss,
       rmcWithoutLoss
   };
}
/* ============================================================
  DISPLAY RMC TABLE
============================================================== */
function displayRMC() {
   // ---- VALIDATION FIRST ----
   if (!validateRMCInputs()) return;
   const r = calculateRMC();
   document.getElementById("rmc_target_price").textContent = r.targetPrice.toFixed(2);
   document.getElementById("rmc_freight").textContent = r.freight.toFixed(2);
   document.getElementById("rmc_freight_comment").textContent = r.freightComment;
   document.getElementById("rmc_exworks").textContent = r.exWorksPrice.toFixed(2);
   document.getElementById("rmc_margin").textContent = r.marginValue.toFixed(2);
   document.getElementById("rmc_packing").textContent = r.packingCost.toFixed(2);
   document.getElementById("rmc_conversion").textContent = r.conversionCost.toFixed(2);
   document.getElementById("rmc_loss").textContent = r.rmcWithLoss.toFixed(2);
   document.getElementById("rmc_without_loss").textContent = r.rmcWithoutLoss.toFixed(2);
   document.getElementById("rmc_result_container").style.display = "";
}
/* ============================================================
  BUTTON EVENT
============================================================== */
document.addEventListener("DOMContentLoaded", () => {
   const btn = document.getElementById("show_rmc_btn");
   if (btn) btn.addEventListener("click", displayRMC);
});