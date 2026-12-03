export type Role = 'student' | 'teacher' | 'admin';
export type PublicRole = 'student' | 'teacher';
export type Page<T> = { items: T[]; page: number; pageSize: number; total: number };

export type User = {
  id: string; name: string; email: string; role: Role;
  status: 'active' | 'suspended' | 'closed';
  studentNumber: string | null; institutionDomain: string | null;
  emailVerified: boolean; createdAt: string;
};
export type SessionResponse = { user: User; csrfToken: string; expiresAt: string };

export type LegalDocument = { id: string; type: 'privacy' | 'terms'; version: string; title: string; body: string; isCurrent: boolean; createdAt: string };
export type Preferences = { notifications: boolean; anonymousStatistics: boolean };
export type PrivacyRequestType = 'access' | 'rectification' | 'cancellation' | 'opposition' | 'revocation' | 'portability';
export type PrivacyRequest = {
  id: string; userId: string; type: PrivacyRequestType; description: string;
  status: 'received' | 'in_review' | 'resolved' | 'rejected'; response: string | null; closedAt: string | null; createdAt: string;
};

export type Class = {
  id: string; name: string; description: string; status: 'active' | 'archived';
  teacher: { id: string; name: string }; createdAt: string;
  invitationExpiresAt?: string | null; activeStudents?: number;
};
export type Member = {
  student: { id: string; name: string; email: string; studentNumber: string | null };
  status: 'active' | 'removed'; joinedAt: string; removedAt: string | null;
};
export type Module = { id: string; classId: string; title: string; description: string; position: number; status: 'active' | 'archived' };

export type ContentType = 'lesson' | 'quiz' | 'exercise';
export type Source = { label: string; url: string };
export type Question =
  | { id: string; type: 'single_choice'; prompt: string; points: number; options: { id: string; text: string }[] }
  | { id: string; type: 'privacy_analysis'; prompt: string; points: number; language: 'code' | 'pseudocode'; snippet: string; requireLines: boolean }
  | { id: string; type: 'short_text'; prompt: string; points: number; maxLength: number };
export type AnswerKey =
  | { questionId: string; type: 'single_choice'; correctOptionId: string; explanation: string; source: Source }
  | { questionId: string; type: 'privacy_analysis'; violatesPrivacy: boolean; vulnerableLines: number[]; explanation: string; source: Source }
  | { questionId: string; type: 'short_text'; modelAnswer?: string; explanation: string; source: Source };
export type ContentInput = { type: ContentType; title: string; body: string; sources: Source[]; questions: Question[]; answerKeys: AnswerKey[] };
export type Content = {
  id: string; owner: { id: string; name: string }; type: ContentType; title: string;
  status: 'draft' | 'published' | 'archived'; latestVersionId: string; latestVersion: number; createdAt: string;
};
export type ContentVersion = {
  id: string; contentId: string; type: ContentType; version: number; title: string; body: string;
  sources: Source[]; questions: Question[]; answerKeys: AnswerKey[]; createdAt: string;
};

export type Policy = {
  passingScore: number; maxAttempts: number | null; gradeStrategy: 'best' | 'latest';
  gradingMode: 'automatic' | 'manual'; feedbackRelease: 'after_grading' | 'after_close'; required: boolean;
};
export type Assignment = {
  id: string; classId: string; moduleId: string; contentVersionId: string;
  content: { id: string; type: ContentType; title: string; version: number };
  position: number; status: 'draft' | 'published' | 'archived';
  opensAt: string | null; dueAt: string | null; policy: Policy; createdAt: string;
  window?: 'not_open' | 'open' | 'closed';
  body?: string; sources?: Source[]; questions?: Question[];
  completedAt?: string | null; attemptsUsed?: number; openAttemptId?: string | null;
};

export type Answer =
  | { questionId: string; optionId: string }
  | { questionId: string; violatesPrivacy: boolean; lines?: number[]; justification?: string }
  | { questionId: string; text: string };
export type Feedback = { questionId: string; correct: boolean | null; pointsEarned: number; pointsPossible: number; explanation: string; source: Source };
export type Attempt = {
  id: string; assignmentId: string; classId: string; student: { id: string; name: string };
  number: number; status: 'in_progress' | 'submitted' | 'graded'; revision: number;
  answers?: Answer[]; feedbackReleased: boolean; score: number | null; passed: boolean | null;
  teacherComment: string | null; feedback?: Feedback[]; openReviewRequest: boolean;
  startedAt: string; submittedAt: string | null; gradedAt: string | null;
  gradeHistory?: { id: string; graderId: string | null; score: number; comment: string; createdAt: string }[];
};

export type RoadmapStatus = 'pending' | 'in_progress' | 'submitted' | 'graded' | 'accredited' | 'completed';
export type RoadmapItem = {
  assignmentId: string; moduleId: string; position: number; title: string; type: ContentType;
  required: boolean; archived: boolean; countsTowardProgress: boolean; status: RoadmapStatus;
  score: number | null; passingScore: number | null; attemptsUsed: number; dueAt: string | null; lastActivityAt: string | null;
};
export type Roadmap = {
  classId: string;
  student: { id: string; name: string; studentNumber: string | null; enrollmentStatus: 'active' | 'removed' };
  generatedAt: string; completionPercent: number; accreditationPercent: number; requiredTotal: number;
  modules: { id: string; title: string; position: number; status: 'active' | 'archived'; items: RoadmapItem[] }[];
};

export type IconKey = 'book' | 'shield' | 'star' | 'code' | 'trophy';
export type Badge = { id: string; classId: string; name: string; description: string; iconKey: IconKey; status: 'active' | 'archived'; createdAt: string };
export type Award = {
  id: string; badge: { id: string; name: string; iconKey: IconKey }; classId: string;
  student: { id: string; name: string }; awardedBy: string; reason: string; awardedAt: string; revokedAt: string | null;
};

export type TechnicalRole = 'backend' | 'data_ai' | 'architecture';
export type ProjectType = 'cloud_microservices' | 'monolith';
export type Norm = {
  id: string; title: string; summary: string; officialUrl: string; reviewedAt: string; status: 'active' | 'archived';
  scopes: { technicalRole: TechnicalRole; projectType: ProjectType }[];
};

export type Dashboard = {
  role: Role; activeClasses: number;
  upcoming: { assignmentId: string; classId: string; className: string; title: string; type: ContentType; opensAt: string | null; dueAt: string | null }[];
  recentAwards: { awardId: string; classId: string; badgeName: string; iconKey: IconKey; awardedAt: string }[];
  pendingReviews: { attemptId: string; assignmentId: string; classId: string; title: string; studentName: string; status: string; reviewRequested: boolean; submittedAt: string | null }[];
};

export type ActivityKind = 'quiz' | 'announcement';
export type ActivityLink = { label: string; url: string };

export type QuizQuestion =
  | {
      id: string;
      type: 'single_choice';
      prompt: string;
      points?: number;
      options: { id: string; text: string }[];
      hint?: string;
      correctOptionId?: string;
      explanation?: string;
    }
  | {
      id: string;
      type: 'code_choice';
      language: 'code' | 'pseudocode';
      snippet: string;
      prompt: string;
      points?: number;
      options: { id: string; text: string }[];
      hint?: string;
      correctOptionId?: string;
      explanation?: string;
    };

export type ActivityInput =
  | {
      type: 'announcement';
      title: string;
      body: string;
      links?: ActivityLink[];
      status?: 'published' | 'draft';
    }
  | {
      type: 'quiz';
      title: string;
      description?: string;
      dueAt?: string | null;
      maxAttempts?: number | null;
      passingScore?: number;
      status?: 'published' | 'draft';
      questions: QuizQuestion[];
    };

export type ActivitySummary = {
  id: string;
  classId: string;
  type: ActivityKind;
  title: string;
  description?: string;
  status: 'published' | 'draft' | 'archived';
  dueAt?: string | null;
  questionCount?: number;
  readAt?: string | null;
  score?: number | null;
  passed?: boolean | null;
  createdAt: string;
};

export type ActivityDetail = ActivitySummary & {
  body?: string;
  links?: ActivityLink[];
  passingScore?: number;
  maxAttempts?: number | null;
  questions?: QuizQuestion[];
};

export type CheckAnswerResult = {
  questionId: string;
  correct: boolean;
  correctOptionId: string;
  explanation?: string;
};

export type AttemptResult = {
  id: string;
  activityId: string;
  student: { id: string; name: string };
  score: number;
  passed: boolean;
  submittedAt: string;
  feedback: {
    questionId: string;
    selectedOptionId: string;
    correctOptionId: string;
    correct: boolean;
    pointsEarned: number;
    pointsPossible: number;
    explanation?: string;
  }[];
};

export type StudentResultSummary = {
  student: { id: string; name: string; email: string; studentNumber: string | null };
  score: number | null;
  passed: boolean | null;
  submittedAt: string | null;
};
