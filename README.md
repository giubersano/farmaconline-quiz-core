# farmaconline quiz core

A small, dependency-free JavaScript library for formative assessment in educational applications.

The core is inspired by the learning workflows of farmaconline, an independent Spanish-language pharmacology education project for medical students in Argentina. It is a newly developed standalone library, not a copy of the private farmaconline platform. It contains no proprietary teaching materials, learner data, payment logic or credentials.

## What it does

- Checks the structure and integrity of single-answer multiple-choice question banks.
- Generates practice sheets with optional topic filtering and random sampling.
- Separates question delivery from answer keys.
- Grades responses and distinguishes incorrect from unanswered items.
- Returns per-question feedback and topic-level scores for formative assessment.

Question text, option text and explanations are plain data, so the core can be used with any language, framework or curriculum.

## Getting started

Requires Node.js 20 or newer for the test suite. The core uses standard JavaScript and has no runtime dependencies.

```sh
git clone https://github.com/giubersano/farmaconline-quiz-core.git
cd farmaconline-quiz-core
npm test
```

Import the module from your own project (copy or vendor the file under its MIT license, or install the repository directly as a Git dependency). The project includes TypeScript declarations but is not yet published to npm.

```js
import { defineQuiz, createPracticeSheet, gradeAttempt } from './index.js';

const bank = defineQuiz([
  {
    id: 'q1',
    topic: 'Arithmetic',
    prompt: 'What is 2 + 2?',
    options: [
      { id: 'a', text: '4' },
      { id: 'b', text: '5' }
    ],
    correctOptionId: 'a',
    explanation: 'Two plus two is four.'
  }
]);

const sheet = createPracticeSheet(bank);
const results = gradeAttempt(bank, sheet.map(q => q.id), [
  { questionId: 'q1', optionId: 'a' }
]);

console.log(results.score); // 1 (100%)
```

## API

| Function | Purpose |
| --- | --- |
| `defineQuiz(questions)` | Validates required fields, unique IDs, two or more options and a valid answer key. Returns an independent frozen bank. |
| `createPracticeSheet(quiz, settings?)` | Returns public question objects. Optional settings: `topics` (exact matches), `count` and `random` (a function yielding values from 0 inclusive to 1 exclusive). |
| `gradeAttempt(quiz, questionIds, answers)` | Grades the exact submitted sheet. Rejects invalid or duplicate responses. Returns counts, a normalized score (0–1), topic results and feedback. |

The scoring denominator is the full sheet, including unanswered questions. Every question carries the same weight. Empty sheets cannot be graded. The optional random function shuffles eligible questions; it does not enforce balanced topic representation.

## Integration and privacy

For assessments where answers must remain hidden, call `defineQuiz` and `gradeAttempt` on the server. Send only the result of `createPracticeSheet` to learners. Store the actual sheet IDs on the server rather than trusting client-provided IDs, authenticate requests, and decide when to release answer keys and explanations. No server, persistence, authentication, UI, or access control is included.

Use a separate UI with semantic radio groups, labels, keyboard navigation, accessible status messages and readable feedback. The library itself is UI-agnostic and does not claim to implement accessibility compliance.

## Status and contributions

Version 0.1.0 is an initial development release. The public repository does not yet have established adoption metrics. Contributions, bug reports and realistic integration examples are welcome. Please do not share real student data or copyrighted assessment questions in issues.

Potential future work includes Question order preservation for saved sessions, additional scoring strategies and framework integration examples.

## License

MIT. See [LICENSE](LICENSE).
