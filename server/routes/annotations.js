const express = require('express')
const path = require('path')
const fs = require('fs')
const Submission = require('../models/Submission')
const { authMiddleware, requireRole } = require('../middleware/auth')

const router = express.Router()

router.post('/:id/annotate', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const { annotationJson = [], annotatedImages = [] } = req.body
    const submission = await Submission.findById(req.params.id)
    if (!submission) return res.status(404).json({ message: 'Submission not found' })

    const total = submission.originalImageUrl.length
    const existingAnnotated = Array.isArray(submission.annotatedImageUrl) 
      ? submission.annotatedImageUrl.slice() 
      : new Array(total).fill(null)

    const existingJson = Array.isArray(submission.annotationJson) 
      ? submission.annotationJson.slice() 
      : new Array(total).fill(null)

    for (let i = 0; i < Math.max(annotatedImages.length, annotationJson.length); i++) {
      if (annotatedImages[i]) {
        const filename = `annotated-${submission._id}-${i}.png`
        const filepath = path.join(__dirname, '../uploads', filename)
        const base64Data = annotatedImages[i].replace(/^data:image\/\w+;base64,/, '')
        fs.writeFileSync(filepath, base64Data, 'base64')
        existingAnnotated[i] = `/uploads/${filename}`
      }
      if (annotationJson[i]) existingJson[i] = annotationJson[i]
    }

    submission.annotationJson = existingJson
    submission.annotatedImageUrl = existingAnnotated
    submission.status = 'annotated'
    await submission.save()

    res.json({ submission })
  } catch (err) {
    console.error('Annotation save failed:', err)
    res.status(500).json({ message: 'Annotation save failed' })
  }
})

module.exports = router