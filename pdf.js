/* =============================================================================
  pdf.js — FIXED VERSION FOR FULL HTML CAPTURE (v2.2)
  * Ensures ALL text is rendered
  * Retains your original webpage layout in PDF
  * Proper validation for RMC, Score, Justification
============================================================================= */
document.addEventListener("DOMContentLoaded", () => {
   const pdfBtn = document.getElementById("generate_pdf_btn");
   if (!pdfBtn) return;
   pdfBtn.addEventListener("click", async () => {
       /* ---------------------------------------------------
          1. RMC must be calculated
       --------------------------------------------------- */
       const rmcVisible = document.getElementById("rmc_result_container").style.display !== "none";
       if (!rmcVisible) {
           alert("Please calculate the RMC before generating the PDF.");
           return;
       }
       /* ---------------------------------------------------
          2. Project score must be calculated
       --------------------------------------------------- */
       const scoreCell = document.getElementById("project_score");
       if (!scoreCell || scoreCell.textContent.trim() === "") {
           alert("Please compute the Project Score before generating the PDF.");
           return;
       }
       // Extract numeric score (handles text like "0.25 — Project not viable")
       let rawScore = scoreCell.textContent.trim();
       let scoreVal = parseFloat(rawScore.replace(/[^\d.]/g, ""));
       if (isNaN(scoreVal)) scoreVal = 0;
       /* ------------ FIXED JUSTIFICATION LOGIC ----------- */
       // Score < 0.3 → PDF not allowed
       if (scoreVal < 0.3) {
           alert("PDF cannot be generated because the project score is below 0.3 (Not viable).");
           return;
       }
       // Score 0.3–0.6 → justification required
       if (scoreVal >= 0.3 && scoreVal <= 0.6) {
           const justification = document.getElementById("project_justification").value.trim();
           if (justification === "") {
               alert("Please enter justification as the project score is between 0.3 and 0.6.");
               return;
           }
       }
       // Score > 0.6 → NO justification required (the bug fix)
       // Do nothing — proceed normally

       /* ---------------------------------------------------
          3. Validate all editable form fields
       --------------------------------------------------- */
       const inputs = document.querySelectorAll("input, select, textarea");
       let missing = [];
       inputs.forEach(el => {
           if (el.closest(".readonly")) return;  // skip readonly cells
           if (el.type === "button") return;
           if (el.value.trim() === "") {
               missing.push(el.id || "Unnamed field");
           }
       });
       if (missing.length > 0) {
           alert("Please fill all fields before generating the PDF:\n\n" + missing.join("\n"));
           return;
       }
       /* ---------------------------------------------------
          4. Final confirmation popup
       --------------------------------------------------- */
       const proceed = confirm("Have you reviewed all fields?\nGenerate PDF now?");
       if (!proceed) return;

       /* ---------------------------------------------------
          5. FIX FOR MISSING TEXT IN HTML2CANVAS
          - Force repaint
          - Wait for fonts
       --------------------------------------------------- */
       await new Promise(res => setTimeout(res, 300));
       document.body.offsetHeight;

       /* ---------------------------------------------------
          6. Capture entire page using html2canvas
       --------------------------------------------------- */
       const element = document.body;
       const canvas = await html2canvas(element, {
           scale: window.devicePixelRatio * 2,
           useCORS: true,
           allowTaint: true,
           letterRendering: true,
           backgroundColor: "#ffffff",
           windowWidth: document.body.scrollWidth,
           windowHeight: document.body.scrollHeight
       });

       /* ---------------------------------------------------
          7. Convert screenshot to PDF (multi-page safe)
       --------------------------------------------------- */
       const imgData = canvas.toDataURL("image/png");
       const pdf = new jspdf.jsPDF("p", "mm", "a4");
       const pageWidth = pdf.internal.pageSize.getWidth();
       const pageHeight = pdf.internal.pageSize.getHeight();
       const imgWidth = pageWidth;
       const imgHeight = (canvas.height * imgWidth) / canvas.width;
       let heightLeft = imgHeight;
       let position = 0;
       pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
       heightLeft -= pageHeight;
       while (heightLeft > 0) {
           pdf.addPage();
           position = heightLeft - imgHeight;
           pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
           heightLeft -= pageHeight;
       }
       pdf.save("CSC_Project_Form.pdf");
   });
});

