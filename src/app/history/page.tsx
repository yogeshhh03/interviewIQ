"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Col,
  Container,
  Input,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Row,
  Spinner,
} from "reactstrap";
import { FaArrowLeft, FaPlay, FaSearch, FaTrash } from "react-icons/fa";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { deleteInterviewApi, getMyInterviewsApi } from "@/api/interviewApi";
import Navbar from "@/components/common/Navbar";
import { INTERVIEW_MODES } from "@/lib/interviewHelpers";
import type { IInterviewListItem } from "@/types/interview";
import styles from "./InterviewHistory.module.css";

export default function InterviewHistoryPage() {
  const [interviews, setInterviews] = useState<IInterviewListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [deleteTarget, setDeleteTarget] = useState<IInterviewListItem | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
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

  const filteredInterviews = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return interviews.filter((item) => {
      const matchesRole =
        !query ||
        item.role.toLowerCase().includes(query) ||
        item.mode.toLowerCase().includes(query);
      const matchesMode = modeFilter === "All" || item.mode === modeFilter;
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      return matchesRole && matchesMode && matchesStatus;
    });
  }, [interviews, searchQuery, modeFilter, statusFilter]);

  const completedCount = interviews.filter(
    (item) => item.status === "completed"
  ).length;

  const averageScore = interviews.length
    ? (
        interviews.reduce((sum, item) => sum + (item.finalScore || 0), 0) /
        interviews.length
      ).toFixed(1)
    : "0.0";

  const trendData = useMemo(() => {
    return [...interviews]
      .filter((item) => item.status === "completed")
      .reverse()
      .map((item, idx) => ({
        session: `#${idx + 1}`,
        score: Number((item.finalScore || 0).toFixed(1)),
        role: item.role,
      }));
  }, [interviews]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteInterviewApi(deleteTarget._id);
      setInterviews((prev) => prev.filter((i) => i._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch {
      setErrorMsg("Failed to delete interview. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <Navbar />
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
                  Track progress, resume incomplete rounds, or inspect full reports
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
            <>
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

              {trendData.length >= 2 && (
                <Card className={styles.trendCard}>
                  <CardBody className={styles.trendCardBody}>
                    <h2 className={styles.trendTitle}>
                      Score Progression Over Time
                    </h2>
                    <div className={styles.trendChart}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="session" />
                          <YAxis domain={[0, 10]} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="score"
                            stroke="var(--accent-primary)"
                            fill="var(--accent-chart-fill)"
                            strokeWidth={2.5}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardBody>
                </Card>
              )}

              <Card className={styles.filterCard}>
                <CardBody className={styles.filterCardBody}>
                  <Row className="g-2 align-items-center">
                    <Col md={6}>
                      <div className={styles.searchWrap}>
                        <FaSearch className={styles.searchIcon} />
                        <Input
                          type="text"
                          placeholder="Search by role or mode..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className={styles.searchInput}
                        />
                      </div>
                    </Col>
                    <Col sm={6} md={3}>
                      <Input
                        type="select"
                        value={modeFilter}
                        onChange={(e) => setModeFilter(e.target.value)}
                        className={styles.filterSelect}
                      >
                        <option value="All">All Modes</option>
                        {INTERVIEW_MODES.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.value}
                          </option>
                        ))}
                      </Input>
                    </Col>
                    <Col sm={6} md={3}>
                      <Input
                        type="select"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className={styles.filterSelect}
                      >
                        <option value="All">All Status</option>
                        <option value="completed">Completed</option>
                        <option value="Incompleted">Incomplete</option>
                      </Input>
                    </Col>
                  </Row>
                </CardBody>
              </Card>
            </>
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
          ) : filteredInterviews.length === 0 ? (
            <Card className={styles.emptyCard}>
              <CardBody className={styles.emptyCardBody}>
                <p className={styles.emptyText}>
                  No sessions match your current search/filter.
                </p>
              </CardBody>
            </Card>
          ) : (
            <div className={styles.list}>
              {filteredInterviews.map((item) => (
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
                          {[
                            item.experience,
                            item.mode,
                            item.difficulty || "Intermediate",
                            item.companyTrack,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </p>

                        <p className={styles.date}>
                          {new Date(item.createdAt).toLocaleDateString()}
                          {typeof item.questionCount === "number" &&
                            ` • ${item.answeredCount ?? 0}/${item.questionCount} answered`}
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
                          {item.status === "completed"
                            ? "Completed"
                            : "Incomplete"}
                        </Badge>

                        {item.status === "Incompleted" && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/interview?resume=${item._id}`);
                            }}
                            className={styles.resumeBtn}
                          >
                            <FaPlay size={10} /> Resume
                          </Button>
                        )}

                        <Button
                          type="button"
                          size="sm"
                          aria-label={`Delete ${item.role}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget(item);
                          }}
                          className={styles.deleteBtn}
                        >
                          <FaTrash size={12} />
                        </Button>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </Container>
      </div>

      <Modal
        isOpen={Boolean(deleteTarget)}
        toggle={() => setDeleteTarget(null)}
        centered
      >
        <ModalHeader toggle={() => setDeleteTarget(null)}>
          Delete Interview?
        </ModalHeader>
        <ModalBody>
          Are you sure you want to delete{" "}
          <strong>{deleteTarget?.role}</strong>? This action cannot be undone.
        </ModalBody>
        <ModalFooter>
          <Button
            color="secondary"
            outline
            onClick={() => setDeleteTarget(null)}
          >
            Cancel
          </Button>
          <Button
            color="danger"
            disabled={deleting}
            onClick={handleConfirmDelete}
          >
            {deleting ? "Deleting..." : "Delete"}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
