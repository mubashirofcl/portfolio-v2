const filterRelevantChunks = (chunks, threshold = 0.6) => {
  return chunks.filter((chunk) => chunk.score >= threshold);
};

module.exports = {
  filterRelevantChunks,
};
