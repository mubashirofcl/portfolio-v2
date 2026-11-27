const mongoose = require("mongoose");

const knowledgeSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
    source: {
      type: String,
      default: "resume.pdf",
    },
    type: {
      type: String,
      default: "resume",
    },
    section: {
      type: String,
    },
    project: {
      type: String,
    },
    page: {
      type: Number,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Knowledge", knowledgeSchema);
