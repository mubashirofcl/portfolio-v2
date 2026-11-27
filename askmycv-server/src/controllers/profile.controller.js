const profileService = require("../services/profile.service");

const getProfile = async (req, res) => {
  try {
    const profile = await profileService.getProfile();
    return res.status(200).json(profile);
  } catch (error) {
    console.error("Error fetching profile:", error);
    return res.status(500).json({ message: "Failed to fetch user profile" });
  }
};

const updateProfile = async (req, res) => {
  try {
    const updatedProfile = await profileService.updateProfile(req.body);
    return res.status(200).json(updatedProfile);
  } catch (error) {
    console.error("Error updating profile:", error);
    return res.status(500).json({ message: "Failed to update user profile" });
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
