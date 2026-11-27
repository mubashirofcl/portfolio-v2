const groq = require("../config/groq");

const generateAnswerWithUsage = async (
  messages,
  {
    promptVersion = "v1",
    maxCompletionTokens = 1000,
  } = {}
) => {
  const completion = await groq.chat.completions.create({
    model: "openai/gpt-oss-120b",
    messages,
    reasoning_effort: "low",
    max_completion_tokens: maxCompletionTokens,
  });

  const answer = completion.choices?.[0]?.message?.content || "";

  const usage = completion.usage || {};

  return {
    answer,
    usage: {
      inputTokens: usage.prompt_tokens || 0,
      outputTokens: usage.completion_tokens || 0,
      totalTokens: usage.total_tokens || 0,
    },
    promptVersion,
  };
};

const generateAnswer = async (messages, options = {}) => {
  const result = await generateAnswerWithUsage(messages, options);

  return result.answer;
};

module.exports = {
  generateAnswer,
  generateAnswerWithUsage,
};