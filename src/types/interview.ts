export type InterviewMode =
  | "HR"
  | "Technical"
  | "System Design"
  | "DSA"
  | "Behavioral";

export type DifficultyLevel = "Beginner" | "Intermediate" | "Senior";
export type CompanyTrack =
  | "General"
  | "FAANG / Big Tech"
  | "Startup"
  | "Service MNC";
export type SessionQuestionCount = 3 | 5 | 7;
export type InterviewStatus = "Incompleted" | "completed";

export interface IProjectDetail {
  name: string;
  techStack: string[];
  highlight: string;
}

export interface IInterviewQuestion {
  _id?: string;
  question: string;
  difficulty?: string;
  topicTag?: string;
  resumeAnchor?: string;
  timeLimit: number;
  isFollowUp?: boolean;
  answer?: string;
  codeSnippet?: string;
  codeLanguage?: string;
  feedback?: string;
  idealAnswer?: string;
  timeTaken?: number;
  wpm?: number;
  fillerCount?: number;
  score: number;
  confidence: number;
  communication: number;
  correctness: number;
}

export interface IInterviewListItem {
  _id: string;
  role: string;
  experience: string;
  mode: InterviewMode;
  difficulty?: DifficultyLevel;
  companyTrack?: CompanyTrack;
  finalScore: number;
  status: InterviewStatus;
  questionCount?: number;
  answeredCount?: number;
  createdAt: string;
}

export interface IStartInterviewResponse {
  interviewId: string;
  creditsLeft: number;
  userName: string;
  mode?: InterviewMode;
  difficulty?: DifficultyLevel;
  companyTrack?: CompanyTrack;
  domain?: string;
  adaptiveFollowUp?: boolean;
  pastWeakAreasUsed?: number;
  currentQuestionIndex?: number;
  questions: IInterviewQuestion[];
}

export interface IInterviewReport {
  interviewId?: string;
  role?: string;
  experience?: string;
  mode?: InterviewMode;
  difficulty?: DifficultyLevel;
  companyTrack?: CompanyTrack;
  domain?: string;
  shareToken?: string;
  isPublic?: boolean;
  finalScore: number;
  confidence: number;
  communication: number;
  correctness: number;
  avgWpm?: number;
  totalFillers?: number;
  questionWiseScore: IInterviewQuestion[];
}

export interface IJdMatchResult {
  jdMatchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export interface IResumeAnalysis extends Partial<IJdMatchResult> {
  role: string;
  experience: string;
  domain?: string;
  projects: string[];
  projectDetails?: IProjectDetail[];
  workHighlights?: string[];
  claims?: string[];
  skills: string[];
  resumeText: string;
}
