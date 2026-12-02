import apiClient from "./axiosInstance";
import type {
  IInterviewListItem,
  IInterviewReport,
  InterviewMode,
  IResumeAnalysis,
  IStartInterviewResponse,
} from "@/types/interview";

export const analyzeResumeApi = (formData: FormData) =>
  apiClient.post<IResumeAnalysis>("/api/interview/resume", formData);

export const generateQuestionsApi = (payload: {
  role: string;
  experience: string;
  mode: InterviewMode;
  resumeText: string;
  projects: string[];
  skills: string[];
}) =>
  apiClient.post<IStartInterviewResponse>(
    "/api/interview/generate-questions",
    payload
  );

export const submitAnswerApi = (payload: {
  interviewId: string;
  questionIndex: number;
  answer: string;
  timeTaken: number;
}) =>
  apiClient.post<{ feedback: string }>("/api/interview/submit-answer", payload);

export const finishInterviewApi = (payload: { interviewId: string }) =>
  apiClient.post<IInterviewReport>("/api/interview/finish", payload);

export const getMyInterviewsApi = () =>
  apiClient.get<IInterviewListItem[]>("/api/interview/get-interview");

export const getInterviewReportApi = (id: string) =>
  apiClient.get<IInterviewReport>(`/api/interview/report/${id}`);
