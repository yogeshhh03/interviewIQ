"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Col,
  Container,
  Row,
  Spinner,
} from "reactstrap";
import { FaArrowLeft } from "react-icons/fa";
import { getMyInterviewsApi } from "@/api/interviewApi";
import type { IInterviewListItem } from "@/types/interview";
import styles from "./InterviewHistory.module.css";

export default function InterviewHistoryPage() {
  const [interviews, setInterviews] = useState<IInterviewListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const router = useRouter();

  useEffect(() => {
    const getMyInterviews = async () => {
      try {
        const result = await getMyInterviewsApi();
        setInterviews(result.data);
      } catch (err: unknown) {
        const maybeErr = err as { response?: { data?: { message?: string } } };
        setErrorMsg(
          maybeErr?.response?.data?.message ||
            "Unable to load interview history. Please sign in and try again."
        );
      } finally {
        setLoading(false);
      }
    };

    getMyInterviews();
  }, []);

  const completedCount = interviews.filter(
    (item) => item.status === "completed"
  ).length;
  const averageScore = interviews.length
    ? (
        interviews.reduce((sum, item) => sum + (item.finalScore || 0), 0) /
        interviews.length
      ).toFixed(1)
    : "0.0";

  return (
    <div className={styles.page}>
      <Container className={styles.container}>
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <Button
              color="light"
              onClick={() => router.push("/")}
              className={styles.backBtn}
            >
              <FaArrowLeft className={styles.backIcon} />
            </Button>

            <div>
              <h1 className={styles.title}>Interview History</h1>
              <p className={styles.subtitle}>
                Track your past interviews and performance reports
              </p>
            </div>
          </div>

          <Button
            onClick={() => router.push("/interview")}
            className={styles.newBtn}
          >
            + Start Interview
          </Button>
        </div>

        {!loading && !errorMsg && interviews.length > 0 && (
          <Row className={`g-3 ${styles.statsRow}`}>
            <Col sm={4}>
              <Card className={styles.statCard}>
                <CardBody className={styles.statCardBody}>
                  <div className={styles.statTitle}>Total Interviews</div>
                  <div className={styles.statValue}>{interviews.length}</div>
                </CardBody>
              </Card>
            </Col>
            <Col sm={4}>
              <Card className={styles.statCard}>
                <CardBody className={styles.statCardBody}>
                  <div className={styles.statTitle}>Completed</div>
                  <div className={styles.statValue}>{completedCount}</div>
                </CardBody>
              </Card>
            </Col>
            <Col sm={4}>
              <Card className={styles.statCard}>
                <CardBody className={styles.statCardBody}>
                  <div className={styles.statTitle}>Average Score</div>
                  <div className={styles.statValue}>{averageScore}/10</div>
                </CardBody>
              </Card>
            </Col>
          </Row>
        )}

        {loading ? (
          <div className={styles.loadingWrap}>
            <Spinner color="primary" />
            <span>Loading interview history...</span>
          </div>
        ) : errorMsg ? (
          <Alert color="danger" className={styles.errorAlert}>
            {errorMsg}
          </Alert>
        ) : interviews.length === 0 ? (
          <Card className={styles.emptyCard}>
            <CardBody className={styles.emptyCardBody}>
              <p className={styles.emptyText}>
                No interviews found. Start your first interview to see your
                reports here.
              </p>
              <Button
                onClick={() => router.push("/interview")}
                className={styles.newBtn}
              >
                Start Your First Interview
              </Button>
            </CardBody>
          </Card>
        ) : (
          <div className={styles.list}>
            {interviews.map((item) => (
              <Card
                key={item._id}
                onClick={() => router.push(`/report/${item._id}`)}
                className={styles.card}
              >
                <CardBody className={styles.cardBody}>
                  <div className={styles.cardRow}>
                    <div>
                      <h3 className={styles.role}>{item.role}</h3>

                      <p className={styles.meta}>
                        {item.experience} • {item.mode}
                      </p>

                      <p className={styles.date}>
                        {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className={styles.rightMeta}>
                      <div className={styles.scoreBox}>
                        <p className={styles.scoreValue}>
                          {Number(item.finalScore || 0).toFixed(1)}/10
                        </p>
                        <p className={styles.scoreLabel}>Overall Score</p>
                      </div>

                      <Badge
                        pill
                        className={`${styles.badge} ${
                          item.status === "completed"
                            ? styles.badgeCompleted
                            : styles.badgePending
                        }`}
                      >
                        {item.status}
                      </Badge>
                    </div>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}
