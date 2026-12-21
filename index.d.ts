export interface Option {
  id: string;
  text: string;
}

export interface Question {
  id: string;
  topic: string;
  prompt: string;
  options: readonly Readonly<Option>[];
  correctOptionId: string;
  explanation?: string;
}

export type ValidatedQuiz = readonly Readonly<Question>[];

export interface PublicQuestion {
  id: string;
  topic: string;
  prompt: string;
  options: Option[];
}

export interface PracticeSettings {
  topics?: string[];
  count?: number;
  random?: () => number;
}

export interface Answer {
  questionId: string;
  optionId: string;
}

export type ResponseStatus = 'correct' | 'incorrect' | 'unanswered';

export interface Counts {
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  score: number;
}

export interface TopicResult extends Counts {
  topic: string;
}

export interface Feedback {
  questionId: string;
  topic: string;
  status: ResponseStatus;
  selectedOptionId: string | null;
  correctOptionId: string;
  explanation: string;
}

export interface AttemptResult extends Counts {
  topics: TopicResult[];
  feedback: Feedback[];
}

export function defineQuiz(questions: readonly Question[]): ValidatedQuiz;
export function createPracticeSheet(quiz: ValidatedQuiz, settings?: PracticeSettings): PublicQuestion[];
export function gradeAttempt(quiz: ValidatedQuiz, questionIds: string[], answers: Answer[]): AttemptResult;
