import mongoose, { type Document, type Model, Schema, type Types } from "mongoose";
import type { InterviewMode, InterviewStatus } from "@/types/interview";

export interface IQuestionSubdoc {
  question: string;
  difficulty: string;
  timeLimit: number;
  answer?: string;
  feedback?: string;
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
  resumeText?: string;
  questions: IQuestionSubdoc[];
  finalScore: number;
  status: InterviewStatus;
  createdAt: Date;
  updatedAt: Date;
}

const questionsSchema = new Schema<IQuestionSubdoc>({
  question: String,
  difficulty: String,
  timeLimit: Number,
  answer: String,
  feedback: String,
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
      enum: ["HR", "Technical"],
      required: true,
    },
    resumeText: {
      type: String,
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
