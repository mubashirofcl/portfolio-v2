const { generateAnswer } = require("./llm.service");

const askDirect = async (question) => {
  const answer = await generateAnswer([
    {
      role: "user",
      content: question,
    },
  ]);

  return answer;
};

module.exports = {
  askDirect,
};
