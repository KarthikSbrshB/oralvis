const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const Submission = require('../models/Submission')
const { authMiddleware, requireRole } = require('../middleware/auth')

const router = express.Router()

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e9) + path.extname(file.originalname))
})

const upload = multer({ storage })

router.post('/', authMiddleware, requireRole('patient'), upload.array('images'), async (req, res) => {
  try {
    const fileUrls = req.files.map(f => `/uploads/${f.filename}`)
    const submission = new Submission({
      patientName: req.user.name,
      patientId: req.user._id.toString(),
      user: req.user._id,
      email: req.user.email,
      age: req.user.age,
      gender: req.user.gender,
      notes: req.body.notes || '',
      originalImageUrl: fileUrls
    })
    await submission.save()
    res.status(201).json({ submission })
  } catch {
    res.status(500).json({ message: 'Upload failed' })
  }
})

router.get('/', authMiddleware, requireRole('patient'), async (req, res) => {
  const submissions = await Submission.find({ email: req.user.email }).sort({ createdAt: -1 })
  res.json({ submissions })
})

router.get('/all', authMiddleware, requireRole('admin'), async (req, res) => {
  const submissions = await Submission.find().sort({ createdAt: -1 })
  res.json({ submissions })
})

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id).populate('user', 'name email age gender')
    if (!submission) return res.status(404).json({ message: 'Submission not found' })
    res.json({ submission })
  } catch {
    res.status(500).json({ message: 'Server error' })
  }
})

router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id)
    if (!submission) return res.status(404).json({ message: 'Submission not found' })
    if (req.user.role !== 'admin' && submission.email !== req.user.email) return res.status(403).json({ message: 'Not authorized' })

    ;[...(submission.originalImageUrl || []), ...(submission.annotatedImageUrl || [])].forEach(filePath => {
      const fullPath = path.join(__dirname, '..', filePath)
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath)
    })

    await Submission.findByIdAndDelete(req.params.id)
    res.json({ message: 'Submission deleted successfully' })
  } catch {
    res.status(500).json({ message: 'Failed to delete submission' })
  }
})

module.exports = router