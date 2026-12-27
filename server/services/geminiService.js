const { GoogleGenerativeAI } = require("@google/generative-ai");
const crypto = require("crypto");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
  model: "gemini-3.5-flash-lite",
});

// ===============================
// Generate Interview Questions
// ===============================

const generateInterviewQuestions = async ({
  role,
  difficulty,
  questions,
  type,
  mode = "subjective",
}) => {
  try {

    // Har request ko unique banane ke liye random seed/token
    // isse Gemini same-ish prompt pe same-ish answers nahi degi
    const sessionSeed = crypto.randomUUID();
    const randomAngle = Math.floor(Math.random() * 1000);

    const prompt = mode === "mcq" ? `
You are an expert interview practice question writer.
Generate ${questions} unique multiple-choice questions for this role.
Role: ${role}
Difficulty: ${difficulty}
Interview type: ${type}

Rules:
- Each question must have exactly four plausible options.
- There must be exactly one correct answer.
- correctAnswer must be an integer from 0 to 3 matching the options array.
- Include a brief explanation of why the correct option is right.
- Avoid duplicate questions and ambiguous options.
- Return only valid JSON, no markdown or extra text.

Format:
[
  {
    "question": "...",
    "type": "technical",
    "options": ["...", "...", "...", "..."],
    "correctAnswer": 0,
    "explanation": "..."
  }
]
` : `
You are an expert interviewer conducting a fresh, one-of-a-kind interview session.

Session ID: ${sessionSeed}
Variation Seed: ${randomAngle}

Generate ${questions} UNIQUE interview questions.

Role: ${role}
Difficulty: ${difficulty}
Type: ${type}

Rules:
- This is a NEW session — do not reuse questions from any previous session.
- Never repeat common/generic textbook interview questions.
- Generate a fresh set every time, even for the same role and difficulty.
- Include a mix of:
  - Conceptual
  - Practical
  - Scenario-based
  - Debugging
  - Coding (if applicable)
- No two questions in this list should be similar in meaning.
- Make the interview realistic like Google, Microsoft or Amazon.
- Return only JSON, no markdown, no explanation.

Format:
[
  {
    "question": "...",
    "type": "technical"
  }
]
`;

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 1.0,   // zyada randomness/variety ke liye
        topP: 0.95,
        topK: 40,
      },
    });

    const response = await result.response;

    const text = response.text();

    const cleanedText = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    let parsedQuestions = JSON.parse(cleanedText);

    if (mode === "mcq") {
      parsedQuestions = parsedQuestions.filter((q) =>
        typeof q.question === "string" &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        Number.isInteger(q.correctAnswer) &&
        q.correctAnswer >= 0 &&
        q.correctAnswer < 4
      );
      if (parsedQuestions.length === 0) {
        throw new Error("The model did not return valid multiple-choice questions.");
      }
    }

    // Safety net: agar Gemini khud hi ek list ke andar
    // duplicate/similar question de de to filter karo
    const seen = new Set();
    parsedQuestions = parsedQuestions.filter((q) => {
      const key = q.question.trim().toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    return parsedQuestions;

  } catch (error) {

    console.error("Question Generation Error:", error);

    throw error;
  }
};

// =====================================
// Evaluate Interview Answers
// =====================================

const evaluateInterview = async ({
  role,
  questions,
  answers,
  mode = "subjective",
}) => {
  try {

    if (mode === "mcq") {
      const answered = questions.reduce((total, question, index) =>
        total + (answers[index]?.answer !== "" && answers[index]?.answer != null ? 1 : 0), 0);
      const correct = questions.reduce((total, question, index) =>
        total + (Number(answers[index]?.answer) === question.correctAnswer ? 1 : 0), 0);
      const score = questions.length ? Math.round((correct / questions.length) * 100) : 0;
      const skipped = questions.length - answered;
      return {
        score,
        technical_score: score,
        communication_score: score,
        problem_solving: score,
        confidence_score: score,
        strengths: [`You answered ${correct} of ${questions.length} questions correctly.`],
        improvements: skipped
          ? [`Try all questions next time; ${skipped} were left unanswered.`]
          : score === 100
            ? ["Keep practising with a harder difficulty."]
            : ["Review the explanations and retry the questions you missed."],
        feedback: `MCQ practice complete: ${correct}/${questions.length} correct (${score}%).`,
      };
    }

    // "answers" ab {question, answer, skipped} objects ka array hai,
    // isliye .answer nikaalna hoga, plain string nahi hai
    const interviewData = questions.map((q, index) => ({
      question: q.question,
      answer: answers[index]?.answer || "",
      skipped: answers[index]?.skipped || false,
    }));

    const prompt = `
You are a Senior FAANG Interviewer.

Evaluate the following interview.

Role:
${role}

Interview:

${JSON.stringify(interviewData, null, 2)}

Return ONLY valid JSON.

Do NOT return markdown.

Do NOT use \`\`\`.

JSON Format:

{
  "score":90,
  "technical_score":90,
  "communication_score":90,
  "problem_solving":90,
  "confidence_score":90,

  "strengths":[
    "Point 1",
    "Point 2",
    "Point 3"
  ],

  "improvements":[
    "Point 1",
    "Point 2",
    "Point 3"
  ],

  "feedback":"Overall detailed feedback in around 150 words."
}
`;

    const result = await model.generateContent(prompt);

    const response = await result.response;

    const text = response.text();

    console.log(text);

    const cleanedText = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    return JSON.parse(cleanedText);

  } catch (error) {

    console.error("Evaluation Error:", error);

    throw error;

  }
};

module.exports = {
  generateInterviewQuestions,
  evaluateInterview,
};
