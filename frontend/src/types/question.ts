export interface QuestionStudentDto {
  id: string;
  statement: string;
  choices: string[];
  order: number;
}

export interface TestQuestionDto extends QuestionStudentDto {
  correctChoice: number;
}

export type CreateQuestionRequest = Pick<
  TestQuestionDto,
  'statement' | 'choices' | 'correctChoice'
>;

export interface TestSessionDto {
  id: string;
  userId: string;
  testId: string;
  startedAt: string;
  submittedAt: string | null;
}

export interface TestResultDto {
  sessionId: string;
  testId: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  startedAt: string;
  submittedAt: string;
}

export interface MyTestSessionDto {
  sessionId: string;
  testId: string;
  testTitle: string;
  courseTitle: string;
  courseId: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  submittedAt: string;
}

export interface TestSessionSummaryDto {
  sessionId: string;
  userId: string;
  displayName: string;
  submittedAt: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
}
