const { generateEmbedding } = require("../services/embedding.service");
const { retrieveRelevantChunks } = require("../services/retrieval.service");

const testRetrieval = async (req, res) => {
  try {
    const { question } = req.body;

    if (!question?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question is required",
      });
    }

    const queryVector = await generateEmbedding(question.trim());
    const results = await retrieveRelevantChunks(queryVector);

    res.json({
      success: true,
      question,
      results,
    });
  } catch (error) {
    console.error("Retrieval error:", error);

    res.status(500).json({
      success: false,
      message: "Retrieval failed",
    });
  }
};

module.exports = {
  testRetrieval,
};
