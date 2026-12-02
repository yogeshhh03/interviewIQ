export type InterviewMode = "HR" | "Technical";
export type InterviewStatus = "Incompleted" | "completed";

export interface IInterviewQuestion {
  _id?: string;
  question: string;
  difficulty?: string;
  timeLimit: number;
  answer?: string;
  feedback?: string;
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
  finalScore: number;
  status: InterviewStatus;
  createdAt: string;
}

export interface IStartInterviewResponse {
  interviewId: string;
  creditsLeft: number;
  userName: string;
  questions: IInterviewQuestion[];
}

export interface IInterviewReport {
  finalScore: number;
  confidence: number;
  communication: number;
  correctness: number;
  questionWiseScore: IInterviewQuestion[];
}

export interface IResumeAnalysis {
  role: string;
  experience: string;
  projects: string[];
  skills: string[];
  resumeText: string;
}
