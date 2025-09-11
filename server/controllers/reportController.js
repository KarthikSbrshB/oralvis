const puppeteer = require("puppeteer");
const Submission = require("../models/Submission");
const aws = require("aws-sdk");

const LEGEND = {
  purple: "Inflamed/Red Gums",
  yellow: "Malaligned",
  lightpink: "Receded Gums",
  red: "Stains",
  skyblue: "Attrition",
  deeppink: "Crowns",
};

const s3 = new aws.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
});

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

    const annotatedCount = submission.annotatedImageUrl?.length || 1;
    const imgMaxWidth = Math.min(220, Math.floor(700 / Math.max(annotatedCount, 1)));

    // Pre-generate report URL so it shows up even in first report
    const key = `reports/report-${submissionId}.pdf`;
    const reportUrl = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;

    const html = `
      <html>
        <head>
          <style>
            @page { size: A4; margin: 20px; }
            body { font-family: Arial, sans-serif; margin:0; color:#333; }
            main { position: relative; }
            .top-left { position: absolute; left: 0; top: 0; font-size:24px; font-weight:700; color:#0071e3; }
            .top-right { position: absolute; right: 0; top: 0; font-size:12px; color:#555; }
            footer { position: fixed; bottom: 0; left:0; right:0; display:flex; justify-content: space-between; padding:0 20px; font-size:12px; color:#555; border-top:1px solid #ccc; }
            .report-title { text-align:center; font-size:26px; font-weight:700; color:#0071e3; margin:40px 0 15px 0; }
            .patient-info { text-align:center; font-size:14px; margin-bottom:15px; }
            .patient-info div { margin:4px 0; }
            .report-box { background:#f0f8ff; padding:15px; border-radius:8px; margin-bottom:20px; }
            .images { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; margin-top:10px; }
            .images img { width:${imgMaxWidth}px; height:auto; border-radius:6px; border:1px solid #ccc; }
            .legend { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; margin-top:10px; }
            .legend-item { display:flex; align-items:center; gap:6px; font-size:12px; font-weight:600; }
            .legend-color-box { width:14px; height:14px; border-radius:2px; display:inline-block; }
            .notes, .treatments, .links { margin-bottom:15px; max-width:700px; margin-left:auto; margin-right:auto; }
            .notes h3, .treatments h3, .links h3 { font-size:16px; margin-bottom:6px; }
            .notes-box { background:#fafafa; padding:10px; border-radius:6px; border:1px solid #ddd; line-height:1.4; font-size:13px; }
            table { width:100%; border-collapse:collapse; margin-top:10px; font-size:12px; }
            th, td { border:1px solid #ddd; padding:5px; text-align:left; }
            th { background:#f5f5f7; font-weight:600; }
          </style>
        </head>
        <body>
          <main>
            <div class="top-left" style="position:absolute; left:20px; top:-25px; font-size:24px; font-weight:700; color:#0071e3;">
              OralVis
            </div>
            <div class="top-right" style="position:absolute; right:20px; top:-25px; font-size:12px; color:#555;">
              ${createdAt}
            </div>

            <div class="report-title">Oral Health Screening Report</div>

            <div class="patient-info">
              <div><b>Name:</b> ${submission.patientName || patient.name || "Unknown"} | <b>Email:</b> ${submission.email || patient.email || "Not provided"} | <b>Phone:</b> ${submission.phone || patient.phone || "N/A"}</div>
              <div><b>Age:</b> ${patient.age || "N/A"} | <b>Gender:</b> ${patient.gender || "N/A"}</div>
            </div>

            <div class="report-box">
              <h2>Screening Report</h2>
              <div class="images">
                ${(submission.annotatedImageUrl || []).map(url => url ? `<a href="${url}" target="_blank"><img src="${url}" /></a>` : "").join("")}
              </div>
              <div class="legend">
                ${Object.entries(LEGEND).map(([color,label])=>`<div class="legend-item"><span class="legend-color-box" style="background:${color}"></span>${label}</div>`).join("")}
              </div>
            </div>

            <div class="notes">
              <h3>Patient Notes</h3>
              <div class="notes-box">${submission.notes || "No notes provided."}</div>
            </div>

            <div class="treatments">
              <h3>Suggested Treatments</h3>
              <table>
                <tr><th>Color</th><th>Meaning</th><th>Suggested Treatment</th></tr>
                ${Object.entries(LEGEND).filter(([color]) => submission.annotationJson?.some(json => { if(!json)return false; const parsed = typeof json==="string"?JSON.parse(json):json; return parsed.objects?.some(obj=>obj.stroke===color); })).map(([color,label]) => `
                  <tr>
                    <td style="color:${color}; font-weight:bold;">${color}</td>
                    <td>${label}</td>
                    <td>${suggestedTreatments?.[color] || "-"}</td>
                  </tr>
                `).join("")}
              </table>
            </div>

            <div class="notes">
              <h3>Doctor Notes</h3>
              <div class="notes-box">${req.body.adminNotes || "No notes provided."}</div>
            </div>

            <div class="links">
              <h3>Links</h3>
              <div class="notes-box" style="background:#f0f8ff; border-color:#0071e3;">
                <ul style="list-style:none; padding-left:0; line-height:1.4;">
                  ${(submission.originalImageUrl?.length? submission.originalImageUrl.map((url,i)=>`<li>Original Image ${i+1}: <a href="${url}" target="_blank">${url}</a></li>`).join("") : "<li>No original images.</li>")}
                  ${(submission.annotatedImageUrl?.length? submission.annotatedImageUrl.map((url,i)=>`<li>Annotated Image ${i+1}: <a href="${url}" target="_blank">${url}</a></li>`).join("") : "<li>No annotated images.</li>")}
                  <li>Report PDF: <a href="${reportUrl}" target="_blank">${reportUrl}</a></li>
                </ul>
              </div>
            </div>
          </main>

          <footer>
            <div>${doctorName}</div>
            <div>${doctorEmail}</div>
          </footer>
        </body>
      </html>
    `;

    const browser = await puppeteer.launch({ headless: true });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: { top: 20, bottom: 60, left: 15, right: 15 },
      pageRanges: "1",
    });

    await browser.close();

    // Upload to S3
    await s3.upload({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
      Body: pdfBuffer,
      ContentType: "application/pdf",
    }).promise();

    // Save to DB
    submission.reportUrl = reportUrl;
    await submission.save();

    res.json({ reportUrl });
  } catch (err) {
    console.error("Report generation failed:", err);
    res.status(500).json({ message: "Failed to generate report" });
  }
};

module.exports = { generateReport };