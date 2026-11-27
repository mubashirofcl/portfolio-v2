const { ingestResume } = require("../services/ingestion.service");

const ingest = async (req, res) => {
  try {
    const result = await ingestResume();

    res.json({
      success: true,
      message: "Resume indexed successfully",
      chunks: result.chunks,
    });
  } catch (error) {
    console.error("Resume ingestion error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to index resume",
    });
  }
};

module.exports = {
  ingest,
};
