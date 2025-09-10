const express = require("express")
const path = require("path")
const router = express.Router()
const Submission = require("../models/Submission")
const { authMiddleware, requireRole } = require("../middleware/auth")
const { generateReport } = require("../controllers/reportController")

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
      },
    })
  } catch {
    res.status(500).json({ message: "Server error" })
  }
})

router.get("/:id/download", authMiddleware, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
    if (!submission || !submission.reportUrl) return res.status(404).send("Report not found")

    if (req.user.role !== "admin" && req.user._id.toString() !== submission.patientId) {
      return res.status(403).json({ message: "Forbidden" })
    }

    const filePath = path.join(process.cwd(), submission.reportUrl)
    res.download(filePath)
  } catch {
    res.status(500).send("Error downloading report")
  }
})

router.post("/:submissionId/generate", authMiddleware, requireRole("admin"), generateReport)

module.exports = router