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

export interface TestSubmissionDetailDto {
  displayName: string;
  result: TestResultDto;
  questionResults:
    | {
        statement: string;
        choices: string[];
        selectedChoice: number | null;
        correctChoice: number;
      }[]
    | null;
}

export interface TestSessionSummaryDto {
  sessionId: string;
  userId: string;
  displayName: string;
  startedAt: string;
  submittedAt: string | null;
  isDone: boolean;
  score: number | null;
  correctCount: number | null;
  totalQuestions: number | null;
}
