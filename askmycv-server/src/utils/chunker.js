const chunkText = (text, chunkSize = 400, overlap = 60) => {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  let start = 0;

  while (start < words.length) {
    const end = Math.min(start + chunkSize, words.length);
    const chunk = words.slice(start, end).join(" ").trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end === words.length) {
      break;
    }

    start = end - overlap;
  }

  return chunks;
};

const parseResumeSections = (text) => {
  const cleanedText = text.replace(/-- \d+ of \d+ --/g, "").trim();

  const sectionHeadings = [
    "PROFESSIONAL SUMMARY",
    "TECHNICAL SKILLS",
    "CERTIFICATIONS",
    "PROJECTS",
    "EXPERIENCE",
    "EDUCATION",
  ];

  const sectionRegex = new RegExp(`(${sectionHeadings.join("|")})`, "g");
  const parts = cleanedText.split(sectionRegex);
  const sections = [];

  if (parts[0] && parts[0].trim()) {
    sections.push({
      section: "Header & Contact Info",
      type: "contact",
      project: "",
      content: parts[0].trim(),
    });
  }

  for (let i = 1; i < parts.length; i += 2) {
    const heading = parts[i].trim();
    const content = (parts[i + 1] || "").trim();

    if (heading === "PROJECTS") {
      const projBlocks = content
        .split(/\n\s*\n/)
        .filter((b) => b.trim().length > 0);

      if (projBlocks.length === 0) {
        sections.push({
          section: "PROJECTS",
          type: "project",
          project: "Projects",
          content: `PROJECTS\n${content}`,
        });
      } else {
        projBlocks.forEach((block, idx) => {
          const lines = block
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean);
          const firstLine = lines[0] || `Project ${idx + 1}`;
          const projName =
            firstLine
              .replace(/^project[:\s]*/i, "")
              .trim()
              .substring(0, 40) || `Project ${idx + 1}`;
          sections.push({
            section: `Project: ${projName}`,
            type: "project",
            project: projName,
            content: `PROJECTS\n${block.trim()}`,
          });
        });
      }
    } else if (heading === "EXPERIENCE") {
      const expBlocks = content
        .split(/\n\s*\n/)
        .filter((b) => b.trim().length > 0);

      if (expBlocks.length === 0) {
        sections.push({
          section: "EXPERIENCE",
          type: "experience",
          project: "Experience",
          content: `EXPERIENCE\n${content}`,
        });
      } else {
        expBlocks.forEach((block, idx) => {
          const lines = block
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean);
          const firstLine = lines[0] || `Experience ${idx + 1}`;
          const expTitle =
            firstLine.substring(0, 40) || `Experience ${idx + 1}`;
          sections.push({
            section: `Experience: ${expTitle}`,
            type: "experience",
            project: expTitle,
            content: `EXPERIENCE\n${block.trim()}`,
          });
        });
      }
    } else {
      let type = "general";
      if (heading === "PROFESSIONAL SUMMARY") type = "summary";
      else if (heading === "TECHNICAL SKILLS") type = "skills";
      else if (heading === "CERTIFICATIONS") type = "certifications";
      else if (heading === "EDUCATION") type = "education";

      sections.push({
        section: heading,
        type,
        project: "",
        content: `${heading}\n${content}`,
      });
    }
  }

  if (sections.length <= 1) {
    const rawChunks = chunkText(cleanedText, 400, 60);
    return rawChunks.map((chunk, idx) => ({
      section: `Chunk ${idx + 1}`,
      type: "resume",
      project: "",
      content: chunk,
    }));
  }

  return sections;
};

module.exports = {
  chunkText,
  parseResumeSections,
};
