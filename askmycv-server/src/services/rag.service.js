const { generateEmbedding } = require("./embedding.service");
const { retrieveRelevantChunks } = require("./retrieval.service");
const { filterRelevantChunks } = require("../utils/relevance");
const { generateAnswerWithUsage } = require("./llm.service");
const { buildRagPrompt } = require("../prompts/rag.prompt");

const FALLBACK_ANSWER =
  "I couldn't find that information in the provided CV.";

const askRag = async (
  question,
  {
    debug = false,
    promptVersion = "v1",
    maxCompletionTokens = 1000,
  } = {}
) => {
  const startTime = Date.now();

  const queryVector = await generateEmbedding(question);

  const retrievedChunks = await retrieveRelevantChunks(queryVector);

  const relevantChunks = filterRelevantChunks(retrievedChunks);

  if (relevantChunks.length === 0) {
    return {
      answer: FALLBACK_ANSWER,
      sources: [],
      ...(debug && {
        debug: {
          retrievedChunks,
          filteredChunks: [],
          promptVersion,
          latencyMs: Date.now() - startTime,
          usage: {
            inputTokens: 0,
            outputTokens: 0,
            totalTokens: 0,
          },
        },
      }),
    };
  }

  const context = relevantChunks
    .map((chunk, index) => {
      return `
SOURCE ${index + 1}

Type: ${chunk.type}

Section: ${chunk.section || "General"}

Project: ${chunk.project || "General"}

Content:

${chunk.content}
`;
    })
    .join("\n");

  const prompt = buildRagPrompt({
    context,
    question,
    version: promptVersion,
  });

  const llmResult = await generateAnswerWithUsage(
    [
      {
        role: "system",
        content: "You are a professional portfolio assistant.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    {
      promptVersion,
      maxCompletionTokens,
    }
  );

  const sources = relevantChunks.map((chunk) => ({
    type: chunk.type,
    section: chunk.section,
    project: chunk.project,
    score: chunk.score,
    content: chunk.content,
  }));

  const latencyMs = Date.now() - startTime;

  const result = {
    answer: llmResult.answer,
    sources,
  };

  if (debug) {
    result.debug = {
      retrievedChunks,
      filteredChunks: relevantChunks,
      promptVersion,
      latencyMs,
      usage: llmResult.usage,
      context,
    };
  }

  return result;
};

module.exports = {
  askRag,
};