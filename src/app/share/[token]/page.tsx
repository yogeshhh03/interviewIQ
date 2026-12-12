"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Button, Card, CardBody, Spinner } from "reactstrap";
import { getPublicSharedReportApi } from "@/api/interviewApi";
import Step3Report from "@/components/interview/Step3Report";
import type { IInterviewReport } from "@/types/interview";
import styles from "@/app/report/[id]/InterviewReport.module.css";

export default function PublicSharedReportPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token;
  const [report, setReport] = useState<IInterviewReport | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;

    getPublicSharedReportApi(token)
      .then((res) => {
        if (active) setReport(res.data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const maybeErr = err as { response?: { data?: { message?: string } } };
        setErrorMsg(
          maybeErr?.response?.data?.message ||
            "This shared report is unavailable."
        );
      });

    return () => {
      active = false;
    };
  }, [token]);

  if (errorMsg) {
    return (
      <div className={styles.loadingState}>
        <Card className={styles.errorCard}>
          <CardBody className={styles.errorCardBody}>
            <Alert color="danger" className={styles.errorAlert}>
              {errorMsg}
            </Alert>
            <Button
              onClick={() => router.push("/")}
              className={styles.backHistoryBtn}
            >
              Go to MockInterview AI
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
        <p className={styles.loadingText}>Loading Shared Report...</p>
      </div>
    );
  }

  return <Step3Report report={report} isPublicShare />;
}
