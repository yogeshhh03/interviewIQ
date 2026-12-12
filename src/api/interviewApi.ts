import apiClient from "./axiosInstance";
import type { SpeechDeliveryMetrics } from "@/lib/speechAnalytics";
import type {
  CompanyTrack,
  DifficultyLevel,
  IInterviewListItem,
  IInterviewReport,
  IJdMatchResult,
  InterviewMode,
  IProjectDetail,
  IResumeAnalysis,
  IStartInterviewResponse,
  SessionQuestionCount,
} from "@/types/interview";

export const analyzeResumeApi = (formData: FormData) =>
  apiClient.post<IResumeAnalysis>("/api/interview/resume", formData);

export const checkJdMatchApi = (payload: {
  role: string;
  skills: string[];
  resumeText: string;
  jobDescription: string;
}) => apiClient.post<IJdMatchResult>("/api/interview/jd-match", payload);

export const generateQuestionsApi = (payload: {
  role: string;
  experience: string;
  domain?: string;
  mode: InterviewMode;
  difficulty: DifficultyLevel;
  companyTrack: CompanyTrack;
  adaptiveFollowUp: boolean;
  questionCount: SessionQuestionCount;
  jobDescription?: string;
  resumeMatchScore?: number;
  resumeText: string;
  projects: string[];
  projectDetails?: IProjectDetail[];
  workHighlights?: string[];
  claims?: string[];
  skills: string[];
}) =>
  apiClient.post<IStartInterviewResponse>(
    "/api/interview/generate-questions",
    payload
  );

export const getQuestionHintApi = (payload: {
  interviewId: string;
  questionIndex: number;
}) => apiClient.post<{ hint: string }>("/api/interview/hint", payload);

export const submitAnswerApi = (payload: {
  interviewId: string;
  questionIndex: number;
  answer: string;
  codeSnippet?: string;
  codeLanguage?: string;
  timeTaken: number;
}) =>
  apiClient.post<{
    feedback: string;
    idealAnswer?: string;
    delivery?: SpeechDeliveryMetrics;
    updatedNextQuestion?: {
      index: number;
      question: string;
      resumeAnchor?: string;
      topicTag?: string;
    };
  }>("/api/interview/submit-answer", payload);

export const finishInterviewApi = (payload: { interviewId: string }) =>
  apiClient.post<IInterviewReport>("/api/interview/finish", payload);

export const getMyInterviewsApi = () =>
  apiClient.get<IInterviewListItem[]>("/api/interview/get-interview");

export const getInterviewSessionApi = (id: string) =>
  apiClient.get<IStartInterviewResponse>(`/api/interview/${id}`);

export const deleteInterviewApi = (id: string) =>
  apiClient.delete<{ deleted: boolean }>(`/api/interview/${id}`);

export const getInterviewReportApi = (id: string) =>
  apiClient.get<IInterviewReport>(`/api/interview/report/${id}`);

export const shareInterviewApi = (payload: {
  interviewId: string;
  enable: boolean;
}) =>
  apiClient.post<{ isPublic: boolean; shareToken: string }>(
    "/api/interview/share",
    payload
  );

export const getPublicSharedReportApi = (token: string) =>
  apiClient.get<IInterviewReport>(`/api/share/${token}`);
