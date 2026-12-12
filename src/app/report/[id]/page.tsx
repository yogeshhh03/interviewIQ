"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Button, Card, CardBody, Spinner } from "reactstrap";
import { getInterviewReportApi } from "@/api/interviewApi";
import Step3Report from "@/components/interview/Step3Report";
import type { IInterviewReport } from "@/types/interview";
import styles from "./InterviewReport.module.css";

export default function InterviewReportPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id;
  const [report, setReport] = useState<IInterviewReport | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!id) return;

    const fetchReport = async () => {
      try {
        const result = await getInterviewReportApi(id);
        setReport(result.data);
      } catch (err: unknown) {
        const maybeErr = err as { response?: { data?: { message?: string } } };
        setErrorMsg(
          maybeErr?.response?.data?.message ||
            "Could not load this interview report."
        );
      }
    };

    fetchReport();
  }, [id]);

  if (errorMsg) {
    return (
      <div className={styles.loadingState}>
        <Card className={styles.errorCard}>
          <CardBody className={styles.errorCardBody}>
            <Alert color="danger" className={styles.errorAlert}>
              {errorMsg}
            </Alert>
            <Button
              onClick={() => router.push("/history")}
              className={styles.backHistoryBtn}
            >
              Back to Interview History
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (!report) {
    return (
      <div className={styles.loadingState}>
        <Spinner color="primary" />
        <p className={styles.loadingText}>Loading Report...</p>
      </div>
    );
  }

  return <Step3Report report={report} />;
}
