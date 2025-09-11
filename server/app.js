const express = require("express")
const cors = require("cors")
const path = require("path")
const cookieParser = require("cookie-parser")

const app = express()

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173"

app.use(cors({
  origin: FRONTEND_URL,
  credentials: true
}))

app.use(express.json({ limit: "10mb" }))
app.use(cookieParser())

const { authMiddleware, requireRole } = require("./middleware/auth")

const authRoutes = require("./routes/auth")
app.use("/auth", authRoutes)

const submissionRoutes = require("./routes/submissions")
app.use("/api/submissions", submissionRoutes)

const annotationRoutes = require("./routes/annotations")
app.use("/api/annotations", annotationRoutes)

const reportRoutes = require("./routes/report")
app.use("/api/reports", reportRoutes)

app.use("/uploads", (req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", FRONTEND_URL)
  res.setHeader("Access-Control-Allow-Credentials", "true")
  next()
})
app.use("/uploads", express.static(path.join(__dirname, "uploads")))

app.get("/", (req, res) => res.send("OralVis backend is working!"))
app.get("/me", authMiddleware, (req, res) => res.json({ user: req.user }))
app.get("/admin-only", authMiddleware, requireRole("admin"), (req, res) =>
  res.json({ message: "Welcome admin" })
)

module.exports = app