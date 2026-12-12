"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Col,
  Progress,
  Row,
  Spinner,
} from "reactstrap";
import {
  FaArrowLeft,
  FaCheck,
  FaCopy,
  FaDownload,
  FaRedo,
  FaShareAlt,
} from "react-icons/fa";
import { CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { shareInterviewApi } from "@/api/interviewApi";
import type { IInterviewReport } from "@/types/interview";
import styles from "./Step3Report.module.css";

interface Step3ReportProps {
  report: IInterviewReport | null;
  isPublicShare?: boolean;
}

function getPerformanceSummary(finalScore: number) {
  if (finalScore >= 8) {
    return {
      performanceText: "Ready for job opportunities.",
      shortTagline: "Excellent clarity and structured responses.",
      advice:
        "Excellent performance. Maintain confidence and structure. Continue refining clarity and supporting answers with strong real-world examples.",
    };
  }

  if (finalScore >= 5) {
    return {
      performanceText: "Needs minor improvement before interviews.",
      shortTagline: "Good foundation, refine articulation.",
      advice:
        "Good foundation shown. Improve clarity and structure. Practice delivering concise, confident answers with stronger supporting examples.",
    };
  }

  return {
    performanceText: "Significant improvement required.",
    shortTagline: "Work on clarity and confidence.",
    advice:
      "Significant improvement required. Focus on structured thinking, clarity, and confident delivery. Practice answering aloud regularly.",
  };
}

export default function Step3Report({
  report,
  isPublicShare = false,
}: Step3ReportProps) {
  const router = useRouter();
  const [shareToken, setShareToken] = useState(report?.shareToken || "");
  const [isPublic, setIsPublic] = useState(Boolean(report?.isPublic));
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareError, setShareError] = useState("");

  if (!report) {
    return (
      <div className={styles.loadingState}>
        <Spinner color="primary" />
        <p className={styles.loadingText}>Loading Report...</p>
      </div>
    );
  }

  const {
    interviewId,
    role,
    experience,
    mode,
    difficulty,
    companyTrack,
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    avgWpm = 0,
    totalFillers = 0,
    questionWiseScore = [],
  } = report;

  const activeToken = shareToken || report.shareToken || "";
  const activePublic = isPublic || (!shareToken && Boolean(report.isPublic));
  const shareUrl =
    typeof window !== "undefined" && activeToken
      ? `${window.location.origin}/share/${activeToken}`
      : "";

  const questionScoreData = questionWiseScore.map((item, index) => ({
    name: `Q${index + 1}`,
    score: item.score || 0,
  }));

  const radarData = [
    { metric: "Confidence", score: confidence, fullMark: 10 },
    { metric: "Communication", score: communication, fullMark: 10 },
    { metric: "Correctness", score: correctness, fullMark: 10 },
  ];

  const skills = [
    { label: "Confidence", value: confidence },
    { label: "Communication", value: communication },
    { label: "Correctness", value: correctness },
  ];

  const { performanceText, shortTagline, advice } =
    getPerformanceSummary(finalScore);
  const percentage = (finalScore / 10) * 100;

  const handleToggleShare = async (enable: boolean) => {
    if (!interviewId || sharing) return;
    setSharing(true);
    setShareError("");
    try {
      const res = await shareInterviewApi({ interviewId, enable });
      setIsPublic(res.data.isPublic);
      setShareToken(res.data.shareToken);
      if (res.data.isPublic && res.data.shareToken && typeof window !== "undefined") {
        const link = `${window.location.origin}/share/${res.data.shareToken}`;
        try {
          await navigator.clipboard.writeText(link);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        } catch {
          // Clipboard permission optional
        }
      }
    } catch {
      setShareError("Could not update share settings right now.");
    } finally {
      setSharing(false);
    }
  };

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setShareError("Copy failed — please select and copy the link manually.");
    }
  };

  const handleRetake = () => {
    if (!role) {
      router.push("/interview");
      return;
    }
    const query = new URLSearchParams();
    query.set("role", role);
    if (experience) query.set("experience", experience);
    if (mode) query.set("mode", mode);
    router.push(`/interview?${query.toString()}`);
  };

  const downloadPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    let currentY = 22;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(124, 58, 237);
    doc.text("MockInterview AI - Performance Report", pageWidth / 2, currentY, {
      align: "center",
    });

    if (role || mode) {
      currentY += 7;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(
        [role, mode, difficulty, companyTrack, experience]
          .filter(Boolean)
          .join(" • "),
        pageWidth / 2,
        currentY,
        { align: "center" }
      );
    }

    currentY += 5;
    doc.setDrawColor(124, 58, 237);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 10;

    doc.setFillColor(245, 243, 255);
    doc.roundedRect(margin, currentY, contentWidth, 24, 4, 4, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(17, 24, 39);
    doc.text(`Final Score: ${finalScore}/10`, margin + 8, currentY + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(
      `Confidence: ${confidence}/10   |   Communication: ${communication}/10   |   Correctness: ${correctness}/10`,
      margin + 8,
      currentY + 18
    );

    currentY += 32;
    doc.setFillColor(249, 250, 251);
    doc.setDrawColor(229, 231, 235);
    doc.roundedRect(margin, currentY, contentWidth, 28, 4, 4, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Professional Advice", margin + 8, currentY + 9);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const splitAdvice = doc.splitTextToSize(advice, contentWidth - 16);
    doc.text(splitAdvice, margin + 8, currentY + 16);

    currentY += 36;

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [["#", "Question", "Score", "Feedback & Ideal Answer"]],
      body: questionWiseScore.map((q, i) => [
        `${i + 1}`,
        q.question,
        `${q.score}/10`,
        [
          q.feedback ? `Feedback: ${q.feedback}` : "",
          q.idealAnswer ? `Ideal Answer: ${q.idealAnswer}` : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
      ]),
      styles: {
        fontSize: 8.5,
        cellPadding: 4,
        valign: "top",
      },
      headStyles: {
        fillColor: [124, 58, 237],
        textColor: 255,
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 50 },
        2: { cellWidth: 18, halign: "center" },
        3: { cellWidth: "auto" },
      },
      alternateRowStyles: {
        fillColor: [249, 250, 251],
      },
    });

    doc.save("MockInterview_AI_Report.pdf");
  };

  return (
    <div className={styles.page}>
      {isPublicShare && (
        <div className={styles.publicBanner}>
          <span>Verified MockInterview AI Report</span>
          <Button
            size="sm"
            onClick={() => router.push("/")}
            className={styles.publicCtaBtn}
          >
            Try Your Own Interview
          </Button>
        </div>
      )}

      <div className={styles.header}>
        <div className={styles.headerLeft}>
          {!isPublicShare && (
            <Button
              color="light"
              onClick={() => router.push("/history")}
              className={styles.backBtn}
            >
              <FaArrowLeft className={styles.backIcon} />
            </Button>
          )}

          <div>
            <h1 className={styles.title}>Interview Analytics Dashboard</h1>
            <p className={styles.subtitle}>
              {[role, mode, difficulty, companyTrack]
                .filter(Boolean)
                .join(" • ") || "AI-powered performance insights & ideal answers"}
            </p>
          </div>
        </div>

        <div className={styles.headerActions}>
          {!isPublicShare && interviewId && (
            <Button
              outline
              disabled={sharing}
              onClick={() => handleToggleShare(!activePublic)}
              className={styles.newInterviewBtn}
            >
              <FaShareAlt size={13} />
              {activePublic ? "Sharing On" : "Share Report"}
            </Button>
          )}

          {!isPublicShare && (
            <Button
              outline
              onClick={handleRetake}
              className={styles.newInterviewBtn}
            >
              <FaRedo size={13} />
              Retake Interview
            </Button>
          )}

          <Button onClick={downloadPDF} className={styles.downloadBtn}>
            <FaDownload size={14} />
            Download PDF
          </Button>
        </div>
      </div>

      {!isPublicShare && activePublic && shareUrl && (
        <div className={styles.shareBar}>
          <div className={styles.shareBarLeft}>
            <Badge pill className={styles.publicPill}>
              Public Link Active
            </Badge>
            <span className={styles.shareLinkText}>{shareUrl}</span>
          </div>
          <div className={styles.shareBarActions}>
            <Button
              size="sm"
              onClick={handleCopyShareLink}
              className={styles.copyLinkBtn}
            >
              {copied ? <FaCheck size={12} /> : <FaCopy size={12} />}
              {copied ? "Copied!" : "Copy Link"}
            </Button>
            <Button
              size="sm"
              outline
              onClick={() => handleToggleShare(false)}
              className={styles.disableShareBtn}
            >
              Disable
            </Button>
          </div>
        </div>
      )}

      {shareError && (
        <Alert color="danger" className={styles.shareAlert}>
          {shareError}
        </Alert>
      )}

      <Row className={`g-4 ${styles.contentRow}`}>
        <Col lg={4}>
          <div className={styles.leftCol}>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className={styles.summaryCard}>
                <CardBody className={styles.cardBodyPad}>
                  <h3 className={styles.summaryTitle}>Overall Performance</h3>
                  <div className={styles.progressWrap}>
                    <CircularProgressbar
                      value={percentage}
                      text={`${finalScore}/10`}
                    />
                  </div>

                  <p className={styles.outOfText}>Out of 10</p>

                  <div className={styles.performanceWrap}>
                    <p className={styles.performanceText}>{performanceText}</p>
                    <p className={styles.shortTagline}>{shortTagline}</p>
                  </div>
                </CardBody>
              </Card>
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className={styles.skillsCard}>
                <CardBody className={styles.cardBodyPad}>
                  <h3 className={styles.sectionTitle}>Skill Evaluation</h3>

                  <div className={styles.skillsList}>
                    {skills.map((s, i) => (
                      <div key={i}>
                        <div className={styles.skillRow}>
                          <span>{s.label}</span>
                          <span className={styles.skillValue}>{s.value}/10</span>
                        </div>

                        <Progress
                          value={s.value * 10}
                          className={styles.progressBar}
                        />
                      </div>
                    ))}
                  </div>
                </CardBody>
              </Card>
            </motion.div>

            {(avgWpm > 0 || totalFillers > 0) && (
              <Card className={styles.skillsCard}>
                <CardBody className={styles.cardBodyPad}>
                  <h3 className={styles.sectionTitle}>Speech & Delivery</h3>
                  <div className={styles.deliveryGrid}>
                    <div className={styles.deliveryStatBox}>
                      <span className={styles.deliveryStatVal}>{avgWpm}</span>
                      <span className={styles.deliveryStatLabel}>Avg WPM</span>
                    </div>
                    <div className={styles.deliveryStatBox}>
                      <span className={styles.deliveryStatVal}>
                        {totalFillers}
                      </span>
                      <span className={styles.deliveryStatLabel}>
                        Filler Words
                      </span>
                    </div>
                  </div>
                </CardBody>
              </Card>
            )}

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className={styles.adviceCard}>
                <CardBody className={styles.cardBodyPad}>
                  <h3 className={styles.sectionTitle}>Professional Advice</h3>
                  <p className={styles.adviceText}>{advice}</p>
                </CardBody>
              </Card>
            </motion.div>
          </div>
        </Col>

        <Col lg={8}>
          <div className={styles.rightCol}>
            <Row className="g-4">
              <Col md={7}>
                <Card className={styles.chartCard}>
                  <CardBody className={styles.cardBodyPad}>
                    <h3 className={styles.chartTitle}>Question Trend</h3>
                    <div className={styles.chartContainer}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={questionScoreData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis domain={[0, 10]} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="score"
                            stroke="var(--accent-secondary)"
                            fill="var(--accent-chart-fill)"
                            strokeWidth={3}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardBody>
                </Card>
              </Col>

              <Col md={5}>
                <Card className={styles.chartCard}>
                  <CardBody className={styles.cardBodyPad}>
                    <h3 className={styles.chartTitle}>Skill Balance</h3>
                    <div className={styles.chartContainer}>
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart data={radarData}>
                          <PolarGrid />
                          <PolarAngleAxis dataKey="metric" fontSize={11} />
                          <PolarRadiusAxis domain={[0, 10]} tick={false} />
                          <Radar
                            name="Score"
                            dataKey="score"
                            stroke="var(--accent-primary)"
                            fill="var(--accent-chart-fill)"
                            fillOpacity={0.7}
                          />
                          <Tooltip />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardBody>
                </Card>
              </Col>
            </Row>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className={styles.breakdownCard}>
                <CardBody className={styles.cardBodyPad}>
                  <h3 className={styles.sectionTitle}>
                    Question Breakdown & Ideal Answers
                  </h3>
                  <div className={styles.breakdownList}>
                    {questionWiseScore.map((q, i) => (
                      <Card key={i} className={styles.questionItem}>
                        <CardBody className={styles.questionItemBody}>
                          <div className={styles.questionTop}>
                            <div>
                              <div className={styles.questionLabelRow}>
                                <p className={styles.questionLabel}>
                                  Question {i + 1}
                                </p>
                                {q.resumeAnchor && (
                                  <Badge pill className={styles.metaPill}>
                                    {q.resumeAnchor}
                                  </Badge>
                                )}
                                {q.topicTag && (
                                  <Badge pill className={styles.metaPill}>
                                    {q.topicTag}
                                  </Badge>
                                )}
                                {q.isFollowUp && (
                                  <Badge pill className={styles.followUpPill}>
                                    Adaptive Follow-Up
                                  </Badge>
                                )}
                                {typeof q.wpm === "number" && q.wpm > 0 && (
                                  <Badge pill className={styles.metaPill}>
                                    {q.wpm} WPM
                                  </Badge>
                                )}
                              </div>
                              <p className={styles.questionPrompt}>
                                {q.question || "Question not available"}
                              </p>
                            </div>

                            <Badge pill className={styles.scoreBadge}>
                              {q.score ?? 0}/10
                            </Badge>
                          </div>

                          {q.answer && q.answer.trim() !== "" && (
                            <div className={styles.answerBox}>
                              <p className={styles.answerLabel}>Your Answer</p>
                              <p className={styles.answerBody}>{q.answer}</p>
                            </div>
                          )}

                          {q.codeSnippet && q.codeSnippet.trim() !== "" && (
                            <div className={styles.codeBox}>
                              <p className={styles.codeBoxLabel}>
                                Submitted Code ({q.codeLanguage || "code"})
                              </p>
                              <pre className={styles.codePre}>
                                <code>{q.codeSnippet}</code>
                              </pre>
                            </div>
                          )}

                          <div className={styles.feedbackBox}>
                            <p className={styles.feedbackLabel}>AI Feedback</p>
                            <p className={styles.feedbackBody}>
                              {q.feedback && q.feedback.trim() !== ""
                                ? q.feedback
                                : "No feedback available for this question."}
                            </p>
                          </div>

                          {q.idealAnswer && q.idealAnswer.trim() !== "" && (
                            <div className={styles.idealBox}>
                              <p className={styles.idealLabel}>
                                Ideal 10/10 Model Answer
                              </p>
                              <p className={styles.idealBody}>{q.idealAnswer}</p>
                            </div>
                          )}
                        </CardBody>
                      </Card>
                    ))}
                  </div>
                </CardBody>
              </Card>
            </motion.div>
          </div>
        </Col>
      </Row>
    </div>
  );
}
