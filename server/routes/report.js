const express = require("express")
const router = express.Router()
const Submission = require("../models/Submission")
const { authMiddleware, requireRole } = require("../middleware/auth")
const { generateReport } = require("../controllers/reportController")

// Get structured submission data (for admins)
router.get("/:id/data", authMiddleware, requireRole("admin"), async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id).populate("user")
    if (!submission) return res.status(404).json({ message: "Submission not found" })

    res.json({
      submission: {
        _id: submission._id,
        patientName: submission.patientName || submission.user?.name || "Unknown",
        email: submission.email || submission.user?.email || "Not provided",
        notes: submission.notes,
        createdAt: submission.createdAt,
        originalImageUrl: submission.originalImageUrl,
        annotatedImageUrl: submission.annotatedImageUrl,
        annotationJson: submission.annotationJson,
        status: submission.status,
        reportUrl: submission.reportUrl || null, // include S3 URL
      },
    })
  } catch (err) {
    console.error("❌ Error fetching submission data:", err)
    res.status(500).json({ message: "Server error" })
  }
})

// Download generated report (production-safe)
router.get("/:id/download", authMiddleware, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
    if (!submission || !submission.reportUrl) {
      return res.status(404).json({ message: "Report not found" })
    }

    // Access control: admin OR owner
    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== submission.user?.toString()
    ) {
      return res.status(403).json({ message: "Forbidden" })
    }

    // Production-safe: redirect to S3 URL instead of local path
    return res.redirect(submission.reportUrl)
  } catch (err) {
    console.error("❌ Error downloading report:", err)
    res.status(500).json({ message: "Error downloading report" })
  }
})

// Generate report (admin only)
router.post("/:submissionId/generate", authMiddleware, requireRole("admin"), generateReport)

module.exports = router