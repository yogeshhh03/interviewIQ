"use client";

import React, { useState } from "react";
import Navbar from "@/components/common/Navbar";
import Step1SetUp from "@/components/interview/Step1SetUp";
import Step2Interview from "@/components/interview/Step2Interview";
import Step3Report from "@/components/interview/Step3Report";
import type {
  IInterviewReport,
  IStartInterviewResponse,
} from "@/types/interview";
import styles from "./InterviewPage.module.css";

export default function InterviewPage() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [interviewData, setInterviewData] =
    useState<IStartInterviewResponse | null>(null);
  const [reportData, setReportData] = useState<IInterviewReport | null>(null);

  return (
    <div className={styles.page}>
      <Navbar />
      {step === 1 && (
        <Step1SetUp
          onStart={(data) => {
            setInterviewData(data);
            setStep(2);
          }}
        />
      )}

      {step === 2 && interviewData && (
        <Step2Interview
          interviewData={interviewData}
          onFinish={(report) => {
            setReportData(report);
            setStep(3);
          }}
        />
      )}

      {step === 3 && <Step3Report report={reportData} />}
    </div>
  );
}
