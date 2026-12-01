// Resume chunker.
//
// pdf-parse output has no blank lines between entries, so entries are detected
// from line shapes (uppercase "TITLE | ..." project lines, "Month YYYY – Present"
// date lines) instead of paragraph breaks.
//
// Every chunk carries its section heading and entry header so it is
// self-contained, and long entries are split by bullet groups so nothing falls
// past the embedding model's input limit (all-MiniLM-L6-v2 ≈ 256 tokens).

const MAX_CHUNK_WORDS = 170;

const SECTION_HEADINGS = {
  "PROFESSIONAL SUMMARY": "summary",
  SUMMARY: "summary",
  PROFILE: "summary",
  "TECHNICAL SKILLS": "skills",
  SKILLS: "skills",
  EXPERIENCE: "experience",
  "WORK EXPERIENCE": "experience",
  "PROFESSIONAL EXPERIENCE": "experience",
  PROJECTS: "project",
  CERTIFICATIONS: "certifications",
  EDUCATION: "education",
  ACHIEVEMENTS: "achievements",
  LANGUAGES: "languages",
};

const MONTH = "(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\\.?";
const DATE_RANGE_RE = new RegExp(
  `${MONTH}\\s+\\d{4}\\s*[–—-]\\s*(?:Present|Current|Now|${MONTH}\\s+\\d{4})`,
  "i",
);
const BULLET_RE = /^[•●▪◦\-*]\s*/;
// "BIG4 TILES & SANITARY | ...", "NEXTZEN — ..."
const PROJECT_TITLE_RE = /^[A-Z0-9][A-Z0-9 &.'+/-]{1,60}\s*(?:\||—|–)\s*\S/;
// "Frontend: React.js, ..."
const SKILL_CATEGORY_RE = /^[A-Z][A-Za-z0-9 /&().+-]{1,50}:\s+\S/;

const wordCount = (s) => s.split(/\s+/).filter(Boolean).length;
const isBullet = (line) => BULLET_RE.test(line);

const chunkText = (text, chunkSize = 400, overlap = 60) => {
  const words = text.split(/\s+/).filter(Boolean);
  const chunks = [];
  let start = 0;

  while (start < words.length) {
    const end = Math.min(start + chunkSize, words.length);
    const chunk = words.slice(start, end).join(" ").trim();
    if (chunk) chunks.push(chunk);
    if (end === words.length) break;
    start = end - overlap;
  }

  return chunks;
};

// Re-join PDF-wrapped lines: a line that is not a bullet / entry start /
// skill category continues the previous logical line.
const joinWrappedLines = (lines, isEntryStart) => {
  const out = [];
  lines.forEach((line, i) => {
    const next = lines[i + 1] || "";
    const startsNew =
      out.length === 0 ||
      isBullet(line) ||
      isEntryStart(line, next) ||
      DATE_RANGE_RE.test(line) ||
      /^(Tech|Stack|Technologies)\s*:/i.test(line);

    if (startsNew) {
      out.push(line);
    } else {
      out[out.length - 1] += ` ${line}`;
    }
  });
  return out;
};

const splitIntoSections = (lines) => {
  const header = [];
  const sections = [];
  let current = null;

  for (const line of lines) {
    const key = line.toUpperCase().replace(/[:\s]+$/, "");
    if (SECTION_HEADINGS[key] && line === line.toUpperCase()) {
      current = { heading: key, type: SECTION_HEADINGS[key], lines: [] };
      sections.push(current);
    } else if (current) {
      current.lines.push(line);
    } else {
      header.push(line);
    }
  }

  return { header, sections };
};

// Split an entry's body into chunks of <= MAX_CHUNK_WORDS, repeating the
// entry header on each part so every chunk stays self-explanatory.
const packEntry = ({ heading, type, title, headerLines, bodyLines }) => {
  const prefix = [heading, ...headerLines].join("\n");
  const prefixWords = wordCount(prefix);
  const groups = [];
  let group = [];
  let words = prefixWords;

  for (const line of bodyLines) {
    const w = wordCount(line);
    if (group.length > 0 && words + w > MAX_CHUNK_WORDS) {
      groups.push(group);
      group = [];
      words = prefixWords;
    }
    group.push(line);
    words += w;
  }
  if (group.length > 0 || groups.length === 0) groups.push(group);

  const label =
    type === "project" ? "Project" : type === "experience" ? "Experience" : heading;

  return groups.map((g, i) => ({
    section:
      groups.length > 1 ? `${label}: ${title} (part ${i + 1})` : `${label}: ${title}`,
    type,
    project: title,
    content: [prefix, ...g].join("\n").trim(),
  }));
};

const parseProjects = (heading, rawLines) => {
  const lines = joinWrappedLines(rawLines, (l) => PROJECT_TITLE_RE.test(l));
  const entries = [];

  for (const line of lines) {
    if (PROJECT_TITLE_RE.test(line) || entries.length === 0) {
      entries.push({ headerLines: [line], bodyLines: [] });
    } else if (
      entries[entries.length - 1].bodyLines.length === 0 &&
      !isBullet(line)
    ) {
      // Tech-stack line directly under the title belongs to the header.
      entries[entries.length - 1].headerLines.push(line);
    } else {
      entries[entries.length - 1].bodyLines.push(line);
    }
  }

  return entries.flatMap((e) => {
    const title = e.headerLines[0].split(/\s*(?:\||—|–)\s*/)[0].trim().substring(0, 60);
    return packEntry({ heading, type: "project", title, ...e });
  });
};

// Experience entries: a title line followed by a "Company | Month YYYY – Present" line.
const parseExperience = (heading, rawLines) => {
  const lines = joinWrappedLines(
    rawLines,
    // A title line is the line right before a date line.
    (l, next) => !isBullet(l) && (DATE_RANGE_RE.test(l) || DATE_RANGE_RE.test(next)),
  );
  const entries = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const next = lines[i + 1] || "";
    const startsEntry =
      !isBullet(line) && (DATE_RANGE_RE.test(next) || DATE_RANGE_RE.test(line));

    if (startsEntry || entries.length === 0) {
      const headerLines = [line];
      if (!DATE_RANGE_RE.test(line) && DATE_RANGE_RE.test(next)) {
        headerLines.push(next);
        i++;
      }
      entries.push({ headerLines, bodyLines: [] });
    } else {
      entries[entries.length - 1].bodyLines.push(line);
    }
  }

  return entries.flatMap((e) => {
    const title = e.headerLines[0].substring(0, 60);
    return packEntry({ heading, type: "experience", title, ...e });
  });
};

// One chunk per skill category, so "does he know Docker?" matches the
// DevOps line directly instead of a diluted all-skills embedding.
const parseSkills = (heading, rawLines) => {
  const lines = joinWrappedLines(rawLines, (l) => SKILL_CATEGORY_RE.test(l));
  return lines.map((line) => {
    const category = line.includes(":") ? line.split(":")[0].trim() : "Skills";
    return {
      section: `${heading}: ${category}`,
      type: "skills",
      project: "",
      content: `${heading}\n${line}`,
    };
  });
};

const parseGeneric = (heading, type, rawLines) => {
  const lines = joinWrappedLines(rawLines, () => false);
  return packEntry({
    heading,
    type,
    title: heading,
    headerLines: [],
    bodyLines: lines,
  }).map((c) => ({ ...c, section: c.section.replace(`${heading}: ${heading}`, heading), project: "" }));
};

// A compact map of the whole resume for broad questions
// ("what projects has he built?", "where does he work?").
const buildOverview = (headerLines, chunks) => {
  const unique = (arr) => [...new Set(arr.filter(Boolean))];
  // "Title — Company | Dates" taken from each experience chunk's header lines.
  const roles = unique(
    chunks
      .filter((c) => c.type === "experience")
      .map((c) => {
        const [, title, org] = c.content.split("\n");
        return org && !isBullet(org) ? `${title} — ${org}` : title;
      }),
  );
  const projects = unique(chunks.filter((c) => c.type === "project").map((c) => c.project));
  const skillCats = unique(
    chunks.filter((c) => c.type === "skills").map((c) => c.section.split(": ")[1]),
  );

  const parts = ["RESUME OVERVIEW", ...headerLines.slice(0, 2)];
  if (roles.length) parts.push(`Work experience (current and past roles): ${roles.join("; ")}`);
  if (projects.length) parts.push(`Projects he has built: ${projects.join(", ")}`);
  if (skillCats.length) parts.push(`Skill areas: ${skillCats.join(", ")}`);

  return {
    section: "Resume Overview",
    type: "overview",
    project: "",
    content: parts.join("\n"),
  };
};

const parseResumeSections = (text) => {
  const lines = text
    .replace(/-- \d+ of \d+ --/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const { header, sections } = splitIntoSections(lines);
  const chunks = [];

  if (header.length) {
    chunks.push({
      section: "Header & Contact Info",
      type: "contact",
      project: "",
      content: header.join("\n"),
    });
  }

  for (const { heading, type, lines: body } of sections) {
    if (body.length === 0) continue;
    if (type === "project") chunks.push(...parseProjects(heading, body));
    else if (type === "experience") chunks.push(...parseExperience(heading, body));
    else if (type === "skills") chunks.push(...parseSkills(heading, body));
    else chunks.push(...parseGeneric(heading, type, body));
  }

  if (sections.length === 0) {
    return chunkText(lines.join("\n"), 150, 30).map((chunk, idx) => ({
      section: `Chunk ${idx + 1}`,
      type: "resume",
      project: "",
      content: chunk,
    }));
  }

  chunks.push(buildOverview(header, chunks));
  return chunks;
};

module.exports = {
  chunkText,
  parseResumeSections,
};
