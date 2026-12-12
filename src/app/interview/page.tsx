"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, Button, Card, CardBody, Container, Spinner } from "reactstrap";
import { getInterviewSessionApi } from "@/api/interviewApi";
import Navbar from "@/components/common/Navbar";
import Step1SetUp from "@/components/interview/Step1SetUp";
import Step2Interview from "@/components/interview/Step2Interview";
import Step3Report from "@/components/interview/Step3Report";
import type {
  IInterviewReport,
  IStartInterviewResponse,
} from "@/types/interview";
import styles from "./InterviewPage.module.css";

function InterviewContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const resumeId = searchParams.get("resume");
  const initialRole = searchParams.get("role") || "";
  const initialExperience = searchParams.get("experience") || "";
  const initialMode = searchParams.get("mode") || undefined;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [interviewData, setInterviewData] =
    useState<IStartInterviewResponse | null>(null);
  const [reportData, setReportData] = useState<IInterviewReport | null>(null);
  const [loadingResume, setLoadingResume] = useState(Boolean(resumeId));
  const [resumeError, setResumeError] = useState("");

  useEffect(() => {
    if (!resumeId) return;

    let active = true;
    const loadSession = async () => {
      try {
        const res = await getInterviewSessionApi(resumeId);
        if (!active) return;
        setInterviewData(res.data);
        setStep(2);
      } catch (err: unknown) {
        if (!active) return;
        const maybeErr = err as { response?: { data?: { message?: string } } };
        setResumeError(
          maybeErr?.response?.data?.message ||
            "Unable to resume this interview session."
        );
      } finally {
        if (active) setLoadingResume(false);
      }
    };

    loadSession();
    return () => {
      active = false;
    };
  }, [resumeId]);

  if (loadingResume) {
    return (
      <Container className="py-5 text-center">
        <Spinner color="primary" />
        <p className="mt-3 text-muted">Resuming your interview session...</p>
      </Container>
    );
  }

  if (resumeError) {
    return (
      <Container className="py-5" style={{ maxWidth: "36rem" }}>
        <Card>
          <CardBody className="text-center p-4">
            <Alert color="danger">{resumeError}</Alert>
            <Button color="dark" onClick={() => router.push("/history")}>
              Back to History
            </Button>
          </CardBody>
        </Card>
      </Container>
    );
  }

  return (
    <>
      {step === 1 && (
        <Step1SetUp
          initialRole={initialRole}
          initialExperience={initialExperience}
          initialMode={initialMode}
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
    </>
  );
}

export default function InterviewPage() {
  return (
    <div className={styles.page}>
      <Navbar />
      <Suspense
        fallback={
          <Container className="py-5 text-center">
            <Spinner color="primary" />
          </Container>
        }
      >
        <InterviewContent />
      </Suspense>
    </div>
  );
}
