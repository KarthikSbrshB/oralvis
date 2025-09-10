const express = require('express')
const cors = require('cors')
const path = require('path')
const cookieParser = require('cookie-parser')

const app = express()

app.use(cors({ origin: 'http://localhost:5173', credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(cookieParser())

const { authMiddleware, requireRole } = require('./middleware/auth')

// Auth routes
const authRoutes = require('./routes/auth')
app.use('/auth', authRoutes)

// Submission routes
const submissionRoutes = require('./routes/submissions')
app.use('/api/submissions', submissionRoutes)

// Annotation routes
const annotationRoutes = require('./routes/annotations')
app.use('/api/annotations', annotationRoutes)

// Report routes
const reportRoutes = require('./routes/report')
app.use('/api/reports', reportRoutes)

// Static uploads
app.use('/uploads', (req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
  next()
})
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// Utility routes
app.get('/', (req, res) => res.send('OralVis backend is working!'))
app.get('/me', authMiddleware, (req, res) => res.json({ user: req.user }))
app.get('/admin-only', authMiddleware, requireRole('admin'), (req, res) => res.json({ message: 'Welcome admin' }))

module.exports = app