const express = require("express")
const multer = require("multer")
const aws = require("aws-sdk")
const multerS3 = require("multer-s3")
const Submission = require("../models/Submission")
const { authMiddleware, requireRole } = require("../middleware/auth")

const router = express.Router()

const s3 = new aws.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
})

const upload = multer({
  storage: multerS3({
    s3,
    bucket: process.env.AWS_BUCKET_NAME,
    key: (req, file, cb) => {
      const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2)}.png`
      cb(null, `submissions/${uniqueName}`)
    },
  }),
  limits: { fileSize: 50 * 1024 * 1024 },
})

router.post(
  "/",
  authMiddleware,
  requireRole("patient"),
  upload.array("images"),
  async (req, res) => {
    try {
      const fileUrls = req.files.map(f => f.location)
      const submission = new Submission({
        patientName: req.user.name,
        patientId: req.user._id.toString(),
        user: req.user._id,
        email: req.user.email,
        age: req.user.age,
        gender: req.user.gender,
        phone: req.user.phone,
        notes: req.body.notes || "",
        originalImageUrl: fileUrls,
      })
      await submission.save()
      res.status(201).json({ submission })
    } catch (err) {
      console.error("Upload failed:", err)
      res.status(500).json({ message: "Upload failed", error: err.message })
    }
  }
)

router.get("/", authMiddleware, requireRole("patient"), async (req, res) => {
  try {
    const submissions = await Submission.find({ user: req.user._id }).sort({ createdAt: -1 })
    res.json({ submissions })
  } catch (err) {
    console.error("Fetch submissions failed:", err)
    res.status(500).json({ message: "Failed to fetch submissions", error: err.message })
  }
})

router.get("/all", authMiddleware, requireRole("admin"), async (req, res) => {
  try {
    const submissions = await Submission.find().sort({ createdAt: -1 })
    res.json({ submissions })
  } catch (err) {
    console.error("Fetch all submissions failed:", err)
    res.status(500).json({ message: "Failed to fetch submissions", error: err.message })
  }
})

router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id).populate("user", "name email age gender phone")
    if (!submission) return res.status(404).json({ message: "Submission not found" })
    if (req.user.role !== "admin" && submission.user._id.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" })
    res.json({ submission })
  } catch (err) {
    console.error("Fetch single submission failed:", err)
    res.status(500).json({ message: "Server error", error: err.message })
  }
})

router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    console.log("DELETE request received for submission ID:", req.params.id)
    
    const submission = await Submission.findById(req.params.id)
    console.log("Fetched submission:", submission)

    if (!submission) return res.status(404).json({ message: "Submission not found" })
    if (req.user.role !== "admin" && submission.user.toString() !== req.user._id.toString())
      return res.status(403).json({ message: "Not authorized" })

    const s3Urls = [
      ...(submission.originalImageUrl || []),
      ...(submission.annotatedImageUrl || []),
      submission.reportUrl ? [submission.reportUrl] : []
    ].flat()
    console.log("S3 URLs to delete:", s3Urls)

    const keys = s3Urls
      .map(url => {
        if (!url) return null
        try {
          const u = new URL(url)
          return { Key: u.pathname.replace(/^\/+/, "") }
        } catch {
          return { Key: url.replace(/^\/+/, "") }
        }
      })
      .filter(Boolean)
    console.log("S3 keys to delete:", keys)

    if (keys.length > 0) {
      await s3.deleteObjects({ Bucket: process.env.AWS_BUCKET_NAME, Delete: { Objects: keys } }).promise()
      console.log("S3 objects deleted successfully")
    }

    await Submission.findByIdAndDelete(req.params.id)
    console.log("Submission deleted from MongoDB")

    res.json({ message: "Submission and S3 files deleted successfully" })
  } catch (err) {
    console.error("Delete failed:", err)
    res.status(500).json({ message: "Failed to delete submission", error: err.message })
  }
})

module.exports = router