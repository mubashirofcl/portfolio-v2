const Profile = require("../models/profile.model");
const { extractResumeText } = require("./pdf.service");

const getInitials = (name) => {
  if (!name) return "CV";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const emptyProfileData = {
  name: "",
  role: "",
  experience: "",
  location: "",
  education: "",
  bio: "",
  email: "",
  githubUrl: "",
  linkedinUrl: "",
  resumeFileName: "resume.pdf",
};

const extractProfileFromResumeText = (resumeText) => {
  if (!resumeText) return emptyProfileData;

  const lines = resumeText
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return emptyProfileData;

  const rawName = lines[0] || "";
  const name = rawName
    .split(/\s+/)
    .map((w) =>
      w.length <= 2
        ? w.toUpperCase()
        : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
    )
    .join(" ");

  const role = lines[1] || "";

  const emailMatch = resumeText.match(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/,
  );
  const email = emailMatch ? emailMatch[0] : "";

  let location = "";
  // Prefer the line with the email; the role line may also contain "|".
  const contactLine =
    lines.find((l) => l.includes("@")) ||
    lines.slice(2).find((l) => l.includes("|"));
  if (contactLine) {
    const parts = contactLine.split("|").map((p) => p.trim());
    const locPart = parts.find(
      (p) => !p.includes("@") && !p.includes("+") && p.length > 2,
    );
    if (locPart) location = locPart;
  }

  const githubMatch = resumeText.match(
    /(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i,
  );
  const githubUrl = githubMatch
    ? githubMatch[0].startsWith("http")
      ? githubMatch[0]
      : `https://${githubMatch[0]}`
    : "";

  const linkedinMatch = resumeText.match(
    /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i,
  );
  const linkedinUrl = linkedinMatch
    ? linkedinMatch[0].startsWith("http")
      ? linkedinMatch[0]
      : `https://${linkedinMatch[0]}`
    : "";

  let education = "";
  const eduLine = lines.find((l) =>
    /bachelor|master|bca|mca|b\.tech|m\.tech|degree|university|college/i.test(
      l,
    ),
  );
  if (eduLine) {
    education = eduLine;
  }

  const experience = role;

  let bio = "";
  if (resumeText.includes("PROFESSIONAL SUMMARY")) {
    const summaryIdx = resumeText.indexOf("PROFESSIONAL SUMMARY");
    const summaryText = resumeText
      .slice(summaryIdx + 20, summaryIdx + 250)
      .split("\n")
      .filter(Boolean)
      .join(" ");
    if (summaryText) {
      bio = summaryText.substring(0, 110) + "...";
    }
  }

  return {
    name,
    role,
    experience,
    location,
    education,
    bio,
    email,
    githubUrl,
    linkedinUrl,
    resumeFileName: "resume.pdf",
  };
};

const syncProfileFromResumeText = async (text) => {
  try {
    const resumeText = text || (await extractResumeText());
    const extractedData = extractProfileFromResumeText(resumeText);

    let profile = await Profile.findOne();
    if (!profile) {
      profile = await Profile.create(extractedData);
    } else {
      Object.assign(profile, extractedData);
      await profile.save();
    }

    const profileObj = profile.toObject ? profile.toObject() : profile;
    return {
      ...profileObj,
      initials: getInitials(profileObj.name),
    };
  } catch (error) {
    console.error("Error syncing profile from resume text:", error);
    return getProfile();
  }
};

const getProfile = async () => {
  let profile = await Profile.findOne();

  if (!profile) {
    try {
      const resumeText = await extractResumeText();
      const extractedData = extractProfileFromResumeText(resumeText);
      profile = await Profile.create(extractedData);
    } catch (err) {
      console.warn("Could not parse resume for profile creation:", err.message);
      profile = await Profile.create(emptyProfileData);
    }
  }

  const profileObj = profile.toObject ? profile.toObject() : profile;
  return {
    ...profileObj,
    initials: getInitials(profileObj.name),
  };
};

const updateProfile = async (updateData) => {
  let profile = await Profile.findOne();

  if (!profile) {
    profile = await Profile.create({
      ...emptyProfileData,
      ...updateData,
    });
  } else {
    Object.assign(profile, updateData);
    await profile.save();
  }

  const profileObj = profile.toObject ? profile.toObject() : profile;
  return {
    ...profileObj,
    initials: getInitials(profileObj.name),
  };
};

module.exports = {
  getProfile,
  updateProfile,
  syncProfileFromResumeText,
  extractProfileFromResumeText,
};
