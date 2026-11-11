import fs from "fs";
import path from "path";
import puppeteer from "puppeteer-core";

const rootDir = path.resolve(import.meta.dirname, "..", "..");
const mdPath = path.join(rootDir, "docs", "TRADINGLEKHA_CLIENT_MASTER_DOCUMENT.md");
const templateHtmlPath = path.join(import.meta.dirname, "template.html");

const outPdfWorkspace = path.join(rootDir, "docs", "TRADINGLEKHA_CLIENT_MASTER_DOCUMENT.pdf");
const outPdfRoot = path.join(rootDir, "Tradinglekha_Final_Project_Specification_Document.pdf");
const outPdfArtifact = "C:\\Users\\Vivek\\.gemini\\antigravity\\brain\\d3e901bb-6d1d-4d08-ae31-321cf15a8020\\Tradinglekha_Final_Project_Specification_Document.pdf";
const outPdfPrevArtifact = "C:\\Users\\Vivek\\.gemini\\antigravity\\brain\\851114e4-2cfd-46b2-9f4a-5f9810749379\\Tradinglekha_Final_Project_Specification_Document.pdf";

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

console.log("Reading Markdown from:", mdPath);
const markdownRaw = fs.readFileSync(mdPath, "utf-8");

async function generatePdf() {
  console.log("Launching Puppeteer with Chrome at:", chromePath);
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: "new",
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--allow-file-access-from-files",
      "--enable-local-file-accesses"
    ]
  });

  try {
    const page = await browser.newPage();
    page.on("console", (msg) => console.log("BROWSER LOG:", msg.text()));
    page.on("pageerror", (err) => console.error("BROWSER ERROR:", err.message));

    await page.setViewport({ width: 1200, height: 1600, deviceScaleFactor: 2 });

    const fileUrl = "file:///" + templateHtmlPath.replace(/\\/g, "/");
    console.log("Navigating to template:", fileUrl);
    await page.goto(fileUrl, { waitUntil: "networkidle0" });

    console.log("Injecting markdown and rendering document + Mermaid vector charts...");
    await page.evaluate(async (rawMd) => {
      await window.renderDocument(rawMd);
    }, markdownRaw);

    console.log("Waiting for rendering completion...");
    await page.waitForFunction(() => window.__PDF_READY__ === true, { timeout: 30000 });

    // Allow vector SVGs and typography to finish painting
    await new Promise((resolve) => setTimeout(resolve, 2500));

    console.log("Generating high-resolution A4 PDF document...");
    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "16mm",
        bottom: "16mm",
        left: "14mm",
        right: "14mm"
      },
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-family: 'Inter', sans-serif; font-size: 7pt; width: 100%; padding: 0 14mm; display: flex; justify-content: space-between; color: #94a3b8; border-bottom: 1px solid #f1f5f9; padding-bottom: 4px;">
          <span style="font-weight: 700; color: #0284c7;">TRADINGLEKHA (tradle-web)</span>
          <span>Master Architecture & Engineering Specification • TL-SPEC-2026-V1.4</span>
        </div>
      `,
      footerTemplate: `
        <div style="font-family: 'Inter', sans-serif; font-size: 7pt; width: 100%; padding: 0 14mm; display: flex; justify-content: space-between; color: #94a3b8; border-top: 1px solid #f1f5f9; padding-top: 4px;">
          <span>CONFIDENTIAL • PREPARED FOR CLIENT REVIEW</span>
          <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
        </div>
      `
    });

    console.log(`PDF successfully generated (${pdfBuffer.length} bytes). Writing to output paths...`);

    fs.writeFileSync(outPdfWorkspace, pdfBuffer);
    console.log("✓ Workspace PDF written:", outPdfWorkspace);

    fs.writeFileSync(outPdfRoot, pdfBuffer);
    console.log("✓ Root PDF written:", outPdfRoot);

    try {
      fs.writeFileSync(outPdfArtifact, pdfBuffer);
      console.log("✓ Brain Artifact PDF written:", outPdfArtifact);
    } catch (e) {
      console.warn("Artifact copy warning:", e.message);
    }

    try {
      fs.writeFileSync(outPdfPrevArtifact, pdfBuffer);
      console.log("✓ Previous Brain Artifact PDF written:", outPdfPrevArtifact);
    } catch (e) {
      console.warn("Previous Artifact copy warning:", e.message);
    }

    console.log("\n========================================================");
    console.log("PDF BUILD COMPLETE: All vector graphs and layouts intact!");
    console.log("========================================================\n");
  } finally {
    await browser.close();
  }
}

generatePdf().catch((err) => {
  console.error("FATAL ERROR generating PDF:", err);
  process.exit(1);
});
