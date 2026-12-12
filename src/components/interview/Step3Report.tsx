"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  Col,
  Progress,
  Row,
  Spinner,
} from "reactstrap";
import { FaArrowLeft, FaDownload } from "react-icons/fa";
import { CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { IInterviewReport } from "@/types/interview";
import styles from "./Step3Report.module.css";

interface Step3ReportProps {
  report: IInterviewReport | null;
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

export default function Step3Report({ report }: Step3ReportProps) {
  const router = useRouter();

  if (!report) {
    return (
      <div className={styles.loadingState}>
        <Spinner color="primary" />
        <p className={styles.loadingText}>Loading Report...</p>
      </div>
    );
  }

  const {
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    questionWiseScore = [],
  } = report;

  const questionScoreData = questionWiseScore.map((item, index) => ({
    name: `Q${index + 1}`,
    score: item.score || 0,
  }));

  const skills = [
    { label: "Confidence", value: confidence },
    { label: "Communication", value: communication },
    { label: "Correctness", value: correctness },
  ];

  const { performanceText, shortTagline, advice } =
    getPerformanceSummary(finalScore);
  const percentage = (finalScore / 10) * 100;

  const downloadPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const contentWidth = pageWidth - margin * 2;
    let currentY = 25;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(34, 197, 94);
    doc.text("AI Interview Performance Report", pageWidth / 2, currentY, {
      align: "center",
    });

    currentY += 5;
    doc.setDrawColor(34, 197, 94);
    doc.line(margin, currentY + 2, pageWidth - margin, currentY + 2);
    currentY += 15;

    doc.setFillColor(240, 253, 244);
    doc.roundedRect(margin, currentY, contentWidth, 20, 4, 4, "F");

    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(
      `Final Score: ${finalScore}/10`,
      pageWidth / 2,
      currentY + 12,
      { align: "center" }
    );

    currentY += 30;
    doc.setFillColor(249, 250, 251);
    doc.roundedRect(margin, currentY, contentWidth, 30, 4, 4, "F");

    doc.setFontSize(12);
    doc.text(`Confidence: ${confidence}`, margin + 10, currentY + 10);
    doc.text(`Communication: ${communication}`, margin + 10, currentY + 18);
    doc.text(`Correctness: ${correctness}`, margin + 10, currentY + 26);

    currentY += 45;

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(220);
    doc.roundedRect(margin, currentY, contentWidth, 35, 4, 4);

    doc.setFont("helvetica", "bold");
    doc.text("Professional Advice", margin + 10, currentY + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);

    const splitAdvice = doc.splitTextToSize(advice, contentWidth - 20);
    doc.text(splitAdvice, margin + 10, currentY + 20);

    currentY += 50;

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [["#", "Question", "Score", "Feedback"]],
      body: questionWiseScore.map((q, i) => [
        `${i + 1}`,
        q.question,
        `${q.score}/10`,
        q.feedback || "",
      ]),
      styles: {
        fontSize: 9,
        cellPadding: 5,
        valign: "top",
      },
      headStyles: {
        fillColor: [34, 197, 94],
        textColor: 255,
        halign: "center",
      },
      columnStyles: {
        0: { cellWidth: 10, halign: "center" },
        1: { cellWidth: 55 },
        2: { cellWidth: 20, halign: "center" },
        3: { cellWidth: "auto" },
      },
      alternateRowStyles: {
        fillColor: [249, 250, 251],
      },
    });

    doc.save("AI_Interview_Report.pdf");
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <Button
            color="light"
            onClick={() => router.push("/history")}
            className={styles.backBtn}
          >
            <FaArrowLeft className={styles.backIcon} />
          </Button>

          <div>
            <h1 className={styles.title}>Interview Analytics Dashboard</h1>
            <p className={styles.subtitle}>AI-powered performance insights</p>
          </div>
        </div>

        <div className={styles.headerActions}>
          <Button
            outline
            onClick={() => router.push("/interview")}
            className={styles.newInterviewBtn}
          >
            New Interview
          </Button>
          <Button onClick={downloadPDF} className={styles.downloadBtn}>
            <FaDownload size={14} />
            Download PDF
          </Button>
        </div>
      </div>

      <Row className="g-4">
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
                          <span className={styles.skillValue}>{s.value}</span>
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
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className={styles.chartCard}>
                <CardBody className={styles.cardBodyPad}>
                  <h3 className={styles.chartTitle}>Performance Trend</h3>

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
            </motion.div>

            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className={styles.breakdownCard}>
                <CardBody className={styles.cardBodyPad}>
                  <h3 className={styles.sectionTitle}>Question Breakdown</h3>
                  <div className={styles.breakdownList}>
                    {questionWiseScore.map((q, i) => (
                      <Card key={i} className={styles.questionItem}>
                        <CardBody className={styles.questionItemBody}>
                          <div className={styles.questionTop}>
                            <div>
                              <p className={styles.questionLabel}>
                                Question {i + 1}
                              </p>
                              <p className={styles.questionPrompt}>
                                {q.question || "Question not available"}
                              </p>
                            </div>

                            <Badge pill className={styles.scoreBadge}>
                              {q.score ?? 0}/10
                            </Badge>
                          </div>

                          <div className={styles.feedbackBox}>
                            <p className={styles.feedbackLabel}>AI Feedback</p>
                            <p className={styles.feedbackBody}>
                              {q.feedback && q.feedback.trim() !== ""
                                ? q.feedback
                                : "No feedback available for this question."}
                            </p>
                          </div>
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
