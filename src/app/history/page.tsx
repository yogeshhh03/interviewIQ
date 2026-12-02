"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card } from "reactstrap";
import { FaArrowLeft } from "react-icons/fa";
import { getMyInterviewsApi } from "@/api/interviewApi";
import type { IInterviewListItem } from "@/types/interview";
import styles from "./InterviewHistory.module.css";

export default function InterviewHistoryPage() {
  const [interviews, setInterviews] = useState<IInterviewListItem[]>([]);
  const router = useRouter();

  useEffect(() => {
    const getMyInterviews = async () => {
      try {
        const result = await getMyInterviewsApi();
        setInterviews(result.data);
      } catch (error) {
        console.log(error);
      }
    };

    getMyInterviews();
  }, []);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.header}>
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

        {interviews.length === 0 ? (
          <Card className={styles.emptyCard}>
            <p className={styles.emptyText}>
              No interviews found. Start your first interview.
            </p>
          </Card>
        ) : (
          <div className={styles.list}>
            {interviews.map((item) => (
              <Card
                key={item._id}
                onClick={() => router.push(`/report/${item._id}`)}
                className={styles.card}
              >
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
                        {item.finalScore || 0}/10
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
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
