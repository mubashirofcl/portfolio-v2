const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");

dotenv.config();

const chatRoutes = require("./routes/chat.routes");
const ingestionRoutes = require("./routes/ingestion.routes");
const retrievalRoutes = require("./routes/retrieval.routes");
const profileRoutes = require("./routes/profile.routes");

const app = express();

app.use(cors());
app.use(express.json());

// Lightweight liveness check for Render's health checks and uptime pings.
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/chat", chatRoutes);
app.use("/api/knowledge", ingestionRoutes);
app.use("/api/retrieval", retrievalRoutes);
app.use("/api/profile", profileRoutes);

app.get("/api/resume/file", (req, res) => {
  const pdfPath = path.join(__dirname, "knowledge", "resume.pdf");
  if (fs.existsSync(pdfPath)) {
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", "inline; filename=resume.pdf");
    return res.sendFile(pdfPath);
  }
  return res.status(404).json({ message: "Resume PDF file not found" });
});

module.exports = app;
