import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defineQuiz, createPracticeSheet, gradeAttempt } from '../index.js';

const sample = () => [
  {id: 'q1', topic: 'Arithmetic', prompt: '2 + 2?', options: [
    {id: 'a', text: '4'}, {id: 'b', text: '5'}], correctOptionId: 'a', explanation: 'Two plus two is four.'},
  {id: 'q2', topic: 'Arithmetic', prompt: '3 × 3?', options: [
    {id: 'a', text: '6'}, {id: 'b', text: '9'}], correctOptionId: 'b'},
  {id: 'q3', topic: 'Geography', prompt: 'Which is a continent?', options: [
    {id: 'a', text: 'Argentina'}, {id: 'b', text: 'Africa'}], correctOptionId: 'b'}
];

test('validates and copies question banks without mutating input', () => {
  const input = sample();
  const quiz = defineQuiz(input);
  input[0].options[0].text = 'changed';
  assert.equal(quiz[0].options[0].text, '4');
  assert.ok(Object.isFrozen(quiz[0].options[0]));
  assert.ok(Object.isFrozen(quiz));
});

test('rejects empty banks, duplicate question IDs and unknown correct options', () => {
  assert.throws(() => defineQuiz([]), TypeError);
  assert.throws(() => defineQuiz([sample()[0], sample()[0]]), RangeError);
  assert.throws(() => defineQuiz([{...sample()[0], correctOptionId: 'missing'}]), RangeError);
});

test('rejects invalid options and duplicate option IDs', () => {
  const q = sample()[0];
  assert.throws(() => defineQuiz([{...q, options: [q.options[0]]}]), TypeError);
  assert.throws(() => defineQuiz([{...q, options: [q.options[0], q.options[0]]}]), RangeError);
  assert.throws(() => defineQuiz([{...q, options: [null, q.options[0]]}]), TypeError);
});

test('practice sheet only exposes public question fields, not answers', () => {
  const quiz = defineQuiz(sample());
  const sheet = createPracticeSheet(quiz);
  assert.equal(sheet.length, 3);
  assert.deepEqual(Object.keys(sheet[0]), ['id', 'topic', 'prompt', 'options']);
  assert.equal(sheet[0].options[0].text, '4');
  sheet[0].options[0].text = 'changed';
  assert.equal(quiz[0].options[0].text, '4');
});

test('filters by topic and supports deterministic sampling without replacement', () => {
  const quiz = defineQuiz(sample());
  assert.deepEqual(createPracticeSheet(quiz, {topics: ['Arithmetic'], count: 1, random: () => 0}).map(q => q.id), ['q2']);
  const ids = createPracticeSheet(quiz, {random: () => 0}).map(q => q.id);
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(createPracticeSheet(quiz, {topics: ['Absent']}), []);
});

test('rejects invalid sampling settings', () => {
  const quiz = defineQuiz(sample());
  assert.throws(() => createPracticeSheet(quiz, {count: 4}), RangeError);
  assert.throws(() => createPracticeSheet(quiz, {count: -1}), RangeError);
  assert.throws(() => createPracticeSheet(quiz, {random: () => 1}), RangeError);
  assert.throws(() => createPracticeSheet(quiz, {topics: 'Arithmetic'}), TypeError);
});

test('grades correct, incorrect and unanswered items separately', () => {
  const result = gradeAttempt(defineQuiz(sample()), ['q1', 'q2', 'q3'], [
    {questionId: 'q1', optionId: 'a'}, {questionId: 'q2', optionId: 'a'}
  ]);
  assert.deepEqual([result.correct, result.incorrect, result.unanswered, result.total], [1, 1, 1, 3]);
  assert.equal(result.score, 1/3);
  assert.deepEqual(result.topics, [
    {topic: 'Arithmetic', total: 2, correct: 1, incorrect: 1, unanswered: 0, score: 0.5},
    {topic: 'Geography', total: 1, correct: 0, incorrect: 0, unanswered: 1, score: 0}
  ]);
  assert.equal(result.feedback[2].selectedOptionId, null);
  assert.equal(result.feedback[0].explanation, 'Two plus two is four.');
});

test('grades only selected questions and provides exact score', () => {
  const result = gradeAttempt(defineQuiz(sample()), ['q3'], [{questionId: 'q3', optionId: 'b'}]);
  assert.equal(result.total, 1);
  assert.equal(result.score, 1);
  assert.equal(result.feedback[0].status, 'correct');
});

test('rejects duplicate, invalid or out-of-scope submissions', () => {
  const quiz = defineQuiz(sample());
  const a = {questionId: 'q1', optionId: 'a'};
  assert.throws(() => gradeAttempt(quiz, [], []), RangeError);
  assert.throws(() => gradeAttempt(quiz, ['q1', 'q1'], []), RangeError);
  assert.throws(() => gradeAttempt(quiz, ['missing'], []), RangeError);
  assert.throws(() => gradeAttempt(quiz, ['q1'], [a, a]), RangeError);
  assert.throws(() => gradeAttempt(quiz, ['q2'], [a]), RangeError);
  assert.throws(() => gradeAttempt(quiz, ['q1'], [{...a, optionId: 'missing'}]), RangeError);
});

test('unusual topic and ID strings are handled safely', () => {
  const quiz = defineQuiz([{...sample()[0], id: '__proto__', topic: 'constructor'}]);
  const result = gradeAttempt(quiz, ['__proto__'], [{questionId: '__proto__', optionId: 'a'}]);
  assert.equal(result.topics[0].topic, 'constructor');
  assert.equal(result.score, 1);
});
