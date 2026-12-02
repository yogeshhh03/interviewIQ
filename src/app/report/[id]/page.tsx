"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getInterviewReportApi } from "@/api/interviewApi";
import Step3Report from "@/components/interview/Step3Report";
import type { IInterviewReport } from "@/types/interview";
import styles from "./InterviewReport.module.css";

export default function InterviewReportPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [report, setReport] = useState<IInterviewReport | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchReport = async () => {
      try {
        const result = await getInterviewReportApi(id);
        setReport(result.data);
      } catch (error) {
        console.log(error);
      }
    };

    fetchReport();
  }, [id]);

  if (!report) {
    return (
      <div className={styles.loadingState}>
        <p className={styles.loadingText}>Loading Report...</p>
      </div>
    );
  }

  return <Step3Report report={report} />;
}
