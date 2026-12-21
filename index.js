/** @typedef {{id: string, text: string}} Option */
/** @typedef {{id: string, topic: string, prompt: string, options: Option[], correctOptionId: string, explanation?: string}} Question */
/** @typedef {{questionId: string, optionId: string}} Answer */

function requireText(value, name) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new TypeError(name + ' must be a non-empty string');
  }
  return value;
}

/**
 * Validate and freeze an independent copy of a single-answer question bank.
 * @param {Question[]} questions
 * @returns {ReadonlyArray<Readonly<Question>>}
 */
export function defineQuiz(questions) {
  if (!Array.isArray(questions) || !questions.length) {
    throw new TypeError('A quiz needs at least one question');
  }
  const questionIds = new Set();
  return Object.freeze(questions.map((question) => {
    if (!question || typeof question !== 'object') throw new TypeError('Invalid question');
    const id = requireText(question.id, 'Question ID');
    const topic = requireText(question.topic, 'Topic');
    const prompt = requireText(question.prompt, 'Prompt');
    if (questionIds.has(id)) throw new RangeError('Duplicate question ID: ' + id);
    questionIds.add(id);
    if (!Array.isArray(question.options) || question.options.length < 2) {
      throw new TypeError('Each question needs at least two options: ' + id);
    }
    const optionIds = new Set();
    const options = question.options.map((option) => {
      if (!option || typeof option !== 'object') throw new TypeError('Invalid option');
      const optionId = requireText(option.id, 'Option ID');
      if (optionIds.has(optionId)) throw new RangeError('Duplicate option ID: ' + optionId);
      optionIds.add(optionId);
      return Object.freeze({id: optionId, text: requireText(option.text, 'Option text')});
    });
    if (!optionIds.has(question.correctOptionId)) {
      throw new RangeError('Correct option does not exist: ' + id);
    }
    if (question.explanation !== undefined && typeof question.explanation !== 'string') {
      throw new TypeError('Explanation must be a string');
    }
    return Object.freeze({
      id, topic, prompt, options: Object.freeze(options),
      correctOptionId: question.correctOptionId,
      explanation: question.explanation ?? ''
    });
  }));
}

/**
 * Select a practice sheet without exposing answers or explanations.
 * Topics are exact matches. The default keeps bank order; provide a random
 * function returning [0, 1) to shuffle. No topic balancing is implied.
 * @param {ReadonlyArray<Readonly<Question>>} quiz
 * @param {{topics?: string[], count?: number, random?: () => number}} [settings]
 */
export function createPracticeSheet(quiz, {topics, count, random} = {}) {
  if (topics !== undefined && (!Array.isArray(topics) || topics.some(t => typeof t !== 'string'))) {
    throw new TypeError('Topics must be an array of strings');
  }
  const candidates = quiz.filter(q => topics === undefined || topics.includes(q.topic));
  const size = count ?? candidates.length;
  if (!Number.isInteger(size) || size < 0 || size > candidates.length) {
    throw new RangeError('Count must be an integer between zero and available questions');
  }
  if (random !== undefined) {
    if (typeof random !== 'function') throw new TypeError('Random must be a function');
    for (let i = candidates.length - 1; i > 0; i--) {
      const r = random();
      if (!Number.isFinite(r) || r < 0 || r >= 1) throw new RangeError('Random must return [0, 1)');
      const j = Math.floor(r * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
  }
  return candidates.slice(0, size).map(({id, topic, prompt, options}) => ({
    id, topic, prompt, options: options.map(({id, text}) => ({id, text}))
  }));
}

/** 
 * Grade a specific sheet. Unanswered items count as missed, but remain distinct
 * from incorrect responses. Return feedback and per-topic performance.
 * Only call against a bank validated by defineQuiz.
 * @param {ReadonlyArray<Readonly<Question>>} quiz
 * @param {string[]} questionIds
 * @param {Answer[]} answers
 */
export function gradeAttempt(quiz, questionIds, answers) {
  if (!Array.isArray(questionIds) || !Array.isArray(answers)) {
    throw new TypeError('Question IDs and answers must be arrays');
  }
  if (questionIds.length === 0) throw new RangeError('Cannot grade an empty sheet');
  const bank = new Map(quiz.map(q => [q.id, q]));
  const selected = new Set(questionIds);
  if (selected.size !== questionIds.length) throw new RangeError('Duplicate question in sheet');
  for (const id of questionIds) {
    if (!bank.has(id)) throw new RangeError('Unknown question: ' + id);
  }
  const responses = new Map();
  for (const answer of answers) {
    if (!answer || typeof answer !== 'object') throw new TypeError('Invalid answer');
    const {questionId, optionId} = answer;
    if (!selected.has(questionId)) throw new RangeError('Answer is outside the sheet: ' + questionId);
    if (responses.has(questionId)) throw new RangeError('Duplicate answer: ' + questionId);
    if (!bank.get(questionId).options.some(option => option.id === optionId)) {
      throw new RangeError('Unknown option: ' + optionId);
    }
    responses.set(questionId, optionId);
  }

  const topics = new Map();
  let correct = 0;
  let incorrect = 0;
  let unanswered = 0;
  const feedback = questionIds.map(id => {
    const q = bank.get(id);
    const response = responses.get(id);
    const status = response === undefined ? 'unanswered' : response === q.correctOptionId ? 'correct' : 'incorrect';
    if (status === 'correct') correct++;
    else if (status === 'incorrect') incorrect++;
    else unanswered++;
    if (!topics.has(q.topic)) {
      topics.set(q.topic, {topic: q.topic, total: 0, correct: 0, incorrect: 0, unanswered: 0});
    }
    const row = topics.get(q.topic);
    row.total++;
    row[status]++;
    return {
      questionId: id, topic: q.topic, status,
      selectedOptionId: response ?? null,
      correctOptionId: q.correctOptionId, explanation: q.explanation
    };
  });

  return {
    total: questionIds.length, correct, incorrect, unanswered,
    score: correct / questionIds.length,
    topics: [...topics.values()].map(row => ({...row, score: row.correct / row.total})),
    feedback
  };
}
