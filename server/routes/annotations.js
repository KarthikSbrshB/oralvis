const express = require('express')
const Submission = require('../models/Submission')
const { authMiddleware, requireRole } = require('../middleware/auth')
const aws = require('aws-sdk')

const router = express.Router()

const s3 = new aws.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
})

// Upload a single annotation image
router.post("/:id/upload", authMiddleware, requireRole("admin"), async (req, res) => {
  const { dataUrl, index } = req.body;
  if (!dataUrl) return res.status(400).json({ message: "No dataUrl provided" });

  const buffer = Buffer.from(dataUrl.split(",")[1], "base64");
  const key = `annotations/${Date.now()}-${index}.png`;

  try {
    const result = await s3.upload({
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: key,
      Body: buffer,
      ContentType: "image/png",
    }).promise();

    // Return full S3 URL
    res.json({ url: result.Location });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Upload failed" });
  }
});

// Annotate multiple images + JSON
router.post('/:id/annotate', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const { annotationJson = [], annotatedImages = [] } = req.body;
    const submission = await Submission.findById(req.params.id);
    if (!submission) return res.status(404).json({ message: 'Submission not found' });

    const total = submission.originalImageUrl.length;
    const existingAnnotated = Array.isArray(submission.annotatedImageUrl)
      ? submission.annotatedImageUrl.slice()
      : new Array(total).fill(null);
    const existingJson = Array.isArray(submission.annotationJson)
      ? submission.annotationJson.slice()
      : new Array(total).fill(null);

    for (let i = 0; i < total; i++) {
      if (annotatedImages[i]) {
        const dataUrl = annotatedImages[i];
        const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
        const key = `annotations/${Date.now()}-${i}.png`;

        const result = await s3.upload({
          Bucket: process.env.AWS_BUCKET_NAME,
          Key: key,
          Body: buffer,
          ContentType: 'image/png',
        }).promise();

        existingAnnotated[i] = result.Location; // full S3 URL
      }

      if (annotationJson[i]) existingJson[i] = annotationJson[i];
    }

    submission.annotatedImageUrl = existingAnnotated;
    submission.annotationJson = existingJson;
    submission.status = 'annotated';
    await submission.save();

    res.json({ submission });
  } catch (err) {
    console.error('Annotation save failed:', err);
    res.status(500).json({ message: 'Annotation save failed' });
  }
});

module.exports = router