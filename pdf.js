/* =============================================================================
  pdf.js — FIXED VERSION FOR FULL HTML CAPTURE (v1.9)
  * Uses html2canvas + jsPDF
  * Ensures ALL text is rendered (no missing text issue)
  * Keeps your original table layout
  * Adds required validations
============================================================================= */
document.addEventListener("DOMContentLoaded", () => {
   const pdfBtn = document.getElementById("generate_pdf_btn");
   if (!pdfBtn) return;
   pdfBtn.addEventListener("click", async () => {
       /* -----------------------------------------------
          1. RMC must be calculated
       ------------------------------------------------ */
       if (document.getElementById("rmc_result_container").style.display === "none") {
           alert("Please calculate the RMC before generating the PDF.");
           return;
       }
       /* -----------------------------------------------
          2. Project Score must be generated
       ------------------------------------------------ */
       const scoreCell = document.getElementById("project_score");
       if (!scoreCell || scoreCell.textContent.trim() === "") {
           alert("Please compute the Project Score before generating the PDF.");
           return;
       }
       let scoreVal = parseFloat(scoreCell.textContent.replace(/[^\d.]/g, ""));
       if (isNaN(scoreVal)) scoreVal = 0;
       if (scoreVal < 0.3) {
           alert("PDF cannot be generated because project score is below 0.3.");
           return;
       }
       if (scoreVal >= 0.3 && scoreVal <= 0.6) {
           const justification = document.getElementById("project_justification").value.trim();
           if (justification === "") {
               alert("Justification required for PDF generation (score 0.3 – 0.6).");
               return;
           }
       }
	   if (scoreVal >= 0.6) {
           const justification = "a";
           if (justification === "") {
               alert("Justification required for PDF generation (score 0.3 – 0.6).");
               return;
           }
       }
       /* -----------------------------------------------
          3. Validate all fields in the form
       ------------------------------------------------ */
       const inputs = document.querySelectorAll("input, select, textarea");
       let missing = [];
       inputs.forEach(el => {
           if (el.closest(".readonly")) return;
           if (el.value.trim() === "") {
               missing.push(el.id || "Unnamed field");
           }
       });
       if (missing.length > 0) {
           alert("Please fill all fields before generating PDF:\n\n" + missing.join("\n"));
           return;
       }
       /* -----------------------------------------------
          4. Confirm PDF Generation
       ------------------------------------------------ */
       if (!confirm("Have you reviewed all inputs? Generate PDF now?")) {
           return;
       }
       /* -----------------------------------------------
          5. FIX FOR MISSING TEXT IN PDFs
          Force last repaint + wait for fonts
       ------------------------------------------------ */
       await new Promise(resolve => setTimeout(resolve, 300)); // allow font finalization
       document.body.offsetHeight; // force repaint

       /* -----------------------------------------------
          6. CAPTURE THE WHOLE DOCUMENT
       ------------------------------------------------ */
       const element = document.body;
       const canvas = await html2canvas(element, {
           scale: window.devicePixelRatio * 2,   // HIGHER resolution prevents missing text
           useCORS: true,
           allowTaint: true,
           logging: false,
           letterRendering: true,
           backgroundColor: "#ffffff",
           windowWidth: document.body.scrollWidth,
           windowHeight: document.body.scrollHeight
       });
       /* -----------------------------------------------
          7. INSERT INTO jsPDF
       ------------------------------------------------ */
       const imgData = canvas.toDataURL("image/png");
       const pdf = new jsPDF("p", "mm", "a4");
       let pageWidth = pdf.internal.pageSize.getWidth();
       let pageHeight = pdf.internal.pageSize.getHeight();
       let imgWidth = pageWidth;
       let imgHeight = (canvas.height * imgWidth) / canvas.width;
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
