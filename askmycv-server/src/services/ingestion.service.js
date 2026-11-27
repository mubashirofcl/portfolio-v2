const Knowledge = require("../models/knowledge.model");
const { extractResumeText } = require("./pdf.service");
const { generateEmbedding } = require("./embedding.service");
const { parseResumeSections } = require("../utils/chunker");
const { syncProfileFromResumeText } = require("./profile.service");

const ingestResume = async () => {
  const resumeText = await extractResumeText();

  if (!resumeText) {
    throw new Error("No text extracted from resume.pdf");
  }

  await syncProfileFromResumeText(resumeText);

  const sectionChunks = parseResumeSections(resumeText);

  await Knowledge.deleteMany({
    source: "resume.pdf",
  });

  for (let i = 0; i < sectionChunks.length; i++) {
    const item = sectionChunks[i];
    const embedding = await generateEmbedding(item.content);

    await Knowledge.create({
      content: item.content,
      embedding,
      source: "resume.pdf",
      type: item.type || "resume",
      section: item.section || `Chunk ${i + 1}`,
      project: item.project || "",
    });
  }

  return {
    chunks: sectionChunks.length,
    sections: sectionChunks.map((c) => c.section),
  };
};

module.exports = {
  ingestResume,
};
