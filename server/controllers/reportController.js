const puppeteer = require("puppeteer");
const Submission = require("../models/Submission");
const path = require("path");
const fs = require("fs");

const LEGEND = {
  purple: "Inflamed/Red Gums",
  yellow: "Malaligned",
  lightpink: "Receded Gums",
  red: "Stains",
  skyblue: "Attrition",
  deeppink: "Crowns",
};

const generateReport = async (req, res) => {
  try {
    const { submissionId } = req.params;
    const { suggestedTreatments } = req.body;

    const submission = await Submission.findById(submissionId).populate("user");
    if (!submission) return res.status(404).json({ message: "Submission not found" });

    const patient = submission.user || {};
    const createdAt = submission.createdAt?.toLocaleString() || "Unknown";

    const doctorName = req.user?.name || "Unknown";
    const doctorEmail = req.user?.email || "Not provided";

    const html = `
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; padding: 0; text-align: center; }
            .top-bar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; padding: 0 10px; }
            .logo-text { font-size: 28px; font-weight: 800; background: linear-gradient(135deg, #0071e3, #00c6ff); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
            .date-time { font-size: 12px; color: #555; }
            .report-title { font-size: 24px; font-weight: 700; color: #0071e3; margin-bottom: 20px; }
            .patient-info { display: flex; flex-direction: column; gap: 8px; margin-bottom: 15px; align-items: center; }
            .patient-info .row { display: flex; gap: 40px; justify-content: center; }
            .section { margin-bottom: 20px; text-align: center; }
            .images { display: flex; justify-content: center; gap: 12px; flex-wrap: wrap; margin-top: 10px; }
            .images.annotated img { width: 234px; border-radius: 6px; border: 1px solid #ccc; }
            .notes-box { background: #f9f9f9; padding: 12px; border-radius: 6px; border: 1px solid #ddd; line-height: 1.4; max-width: 600px; margin: 10px auto 0 auto; text-align: left; }
            .legend-inline { display: flex; justify-content: center; gap: 12px; margin-top: 10px; flex-wrap: wrap; }
            .legend-item { font-weight: 600; display: flex; align-items: center; gap: 4px; font-size: 12px; }
            .legend-color-box { width: 14px; height: 14px; display: inline-block; border-radius: 2px; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background: #f5f5f7; }
            .doctor-info { display: flex; justify-content: space-between; margin-top: 30px; font-size: 14px; color: #555; }
          </style>
        </head>
        <body>
          <div class="top-bar">
            <div class="logo-text">OralVis</div>
            <div class="date-time">${createdAt}</div>
          </div>

          <div class="report-title">Dental Report</div>

          <div class="patient-info">
            <div class="row">
              <div><b>Name:</b> ${submission.patientName || patient.name || "Unknown"}</div>
              <div><b>Email:</b> ${submission.email || patient.email || "Not provided"}</div>
            </div>
            <div class="row">
              <div><b>Age:</b> ${patient.age || "N/A"}</div>
              <div><b>Gender:</b> ${patient.gender || "N/A"}</div>
            </div>
          </div>

          <div class="section">
            <div class="images annotated">
              ${(submission.annotatedImageUrl || []).map(url => url ? `<img src="http://localhost:8000${url}" />` : "").join("")}
            </div>
            <div class="legend-inline">
              ${Object.entries(LEGEND).map(([color, label]) => `
                <div class="legend-item">
                  <span class="legend-color-box" style="background:${color}"></span>${label}
                </div>
              `).join("")}
            </div>
          </div>

          <div class="section">
            <h2>Patient Notes</h2>
            <div class="notes-box">${submission.notes || "No notes provided."}</div>
          </div>

          <div class="section">
            <h2>Suggested Treatments</h2>
            <table>
              <tr><th>Color</th><th>Meaning</th><th>Suggested Treatment</th></tr>
              ${Object.entries(LEGEND)
                .filter(([color]) => submission.annotationJson?.some(json => {
                  if (!json) return false;
                  const parsed = typeof json === "string" ? JSON.parse(json) : json;
                  return parsed.objects?.some(obj => obj.stroke === color);
                }))
                .map(([color, label]) => `
                  <tr>
                    <td style="color:${color}; font-weight:bold;">${color}</td>
                    <td>${label}</td>
                    <td>${suggestedTreatments?.[color] || "-"}</td>
                  </tr>
                `).join("")}
            </table>
          </div>

          <div class="doctor-info">
            <div>Doctor Name: ${doctorName}</div>
            <div>Doctor Email: ${doctorEmail}</div>
          </div>
        </body>
      </html>
      `;

    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const reportsDir = path.join(process.cwd(), "uploads", "reports");
    if (!fs.existsSync(reportsDir)) fs.mkdirSync(reportsDir, { recursive: true });

    const filePath = path.join(reportsDir, `report-${submissionId}.pdf`);
    await page.pdf({
      path: filePath,
      format: "A4",
      printBackground: true,
      margin: { top: 20, bottom: 20, left: 20, right: 20 },
    });

    await browser.close();

    submission.reportUrl = `/uploads/reports/report-${submissionId}.pdf`;
    await submission.save();

    res.json({ reportUrl: submission.reportUrl });
  } catch (err) {
    console.error("Report generation failed:", err);
    res.status(500).json({ message: "Failed to generate report" });
  }
};

module.exports = { generateReport };