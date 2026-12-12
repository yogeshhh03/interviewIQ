import mongoose, { type Document, type Model, Schema, type Types } from "mongoose";
import type {
  CompanyTrack,
  DifficultyLevel,
  InterviewMode,
  InterviewStatus,
} from "@/types/interview";

export interface IQuestionSubdoc {
  question: string;
  difficulty: string;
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

export interface IInterviewDocument extends Document {
  userId: Types.ObjectId;
  role: string;
  experience: string;
  mode: InterviewMode;
  difficulty: DifficultyLevel;
  companyTrack: CompanyTrack;
  domain?: string;
  adaptiveFollowUp: boolean;
  pastWeakAreasUsed?: number;
  jobDescription?: string;
  resumeMatchScore?: number;
  resumeText?: string;
  shareToken?: string;
  isPublic?: boolean;
  questions: IQuestionSubdoc[];
  finalScore: number;
  status: InterviewStatus;
  createdAt: Date;
  updatedAt: Date;
}

const questionsSchema = new Schema<IQuestionSubdoc>({
  question: String,
  difficulty: String,
  topicTag: String,
  resumeAnchor: String,
  timeLimit: Number,
  isFollowUp: { type: Boolean, default: false },
  answer: String,
  codeSnippet: String,
  codeLanguage: String,
  feedback: String,
  idealAnswer: String,
  timeTaken: { type: Number, default: 0 },
  wpm: { type: Number, default: 0 },
  fillerCount: { type: Number, default: 0 },
  score: { type: Number, default: 0 },
  confidence: { type: Number, default: 0 },
  communication: { type: Number, default: 0 },
  correctness: { type: Number, default: 0 },
});

const interviewSchema = new Schema<IInterviewDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      required: true,
    },
    experience: {
      type: String,
      required: true,
    },
    mode: {
      type: String,
      enum: ["HR", "Technical", "System Design", "DSA", "Behavioral"],
      required: true,
    },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Senior"],
      default: "Intermediate",
    },
    companyTrack: {
      type: String,
      enum: ["General", "FAANG / Big Tech", "Startup", "Service MNC"],
      default: "General",
    },
    domain: {
      type: String,
    },
    adaptiveFollowUp: {
      type: Boolean,
      default: true,
    },
    pastWeakAreasUsed: {
      type: Number,
      default: 0,
    },
    jobDescription: {
      type: String,
    },
    resumeMatchScore: {
      type: Number,
    },
    resumeText: {
      type: String,
    },
    shareToken: {
      type: String,
      index: true,
      sparse: true,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    questions: [questionsSchema],
    finalScore: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["Incompleted", "completed"],
      default: "Incompleted",
    },
  },
  { timestamps: true }
);

const Interview: Model<IInterviewDocument> =
  mongoose.models.Interview ||
  mongoose.model<IInterviewDocument>("Interview", interviewSchema);

export default Interview;
