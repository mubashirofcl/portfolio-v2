const fs = require("fs/promises");
const path = require("path");
const { PDFParse } = require("pdf-parse");

const cleanText = (text) => {
  return text
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
};

const extractResumeText = async () => {
  const candidatePaths = [
    path.join(__dirname, "../knowledge/resume.pdf"),
    path.join(__dirname, "../../knowledge/resume.pdf"),
    path.join(process.cwd(), "src/knowledge/resume.pdf"),
    path.join(process.cwd(), "knowledge/resume.pdf"),
  ];

  let pdfPath;
  for (const p of candidatePaths) {
    try {
      await fs.access(p);
      pdfPath = p;
      break;
    } catch {}
  }

  if (!pdfPath) {
    throw new Error(
      `resume.pdf not found in any of the expected locations: ${candidatePaths.join(", ")}`,
    );
  }

  const pdfBuffer = await fs.readFile(pdfPath);

  const parser = new PDFParse({
    data: pdfBuffer,
  });

  try {
    const result = await parser.getText();
    return cleanText(result.text);
  } finally {
    await parser.destroy();
  }
};

module.exports = {
  extractResumeText,
};
