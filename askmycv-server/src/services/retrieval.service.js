const Knowledge = require("../models/knowledge.model");

const retrieveRelevantChunks = async (queryVector) => {
  const results = await Knowledge.aggregate([
    {
      $vectorSearch: {
        index: "knowledge_vector_index",
        path: "embedding",
        queryVector,
        numCandidates: 50,
        limit: 5,
      },
    },
    {
      $project: {
        _id: 1,
        content: 1,
        type: 1,
        section: 1,
        project: 1,
        source: 1,
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]);

  return results;
};

module.exports = {
  retrieveRelevantChunks,
};
