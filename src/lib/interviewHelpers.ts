import type { IQuestionSubdoc } from "@/models/Interview";

export interface InterviewAverages {
  finalScore: number;
  confidence: number;
  communication: number;
  correctness: number;
}

export function calculateInterviewAverages(
  questions: IQuestionSubdoc[]
): InterviewAverages {
  const totalQuestions = questions.length;
  if (!totalQuestions) {
    return {
      finalScore: 0,
      confidence: 0,
      communication: 0,
      correctness: 0,
    };
  }

  let totalScore = 0;
  let totalConfidence = 0;
  let totalCommunication = 0;
  let totalCorrectness = 0;

  for (const q of questions) {
    totalScore += q.score || 0;
    totalConfidence += q.confidence || 0;
    totalCommunication += q.communication || 0;
    totalCorrectness += q.correctness || 0;
  }

  return {
    finalScore: totalScore / totalQuestions,
    confidence: Number((totalConfidence / totalQuestions).toFixed(1)),
    communication: Number((totalCommunication / totalQuestions).toFixed(1)),
    correctness: Number((totalCorrectness / totalQuestions).toFixed(1)),
  };
}
