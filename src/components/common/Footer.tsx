"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardBody, Col, Row } from "reactstrap";
import { BsRobot } from "react-icons/bs";
import styles from "./Footer.module.css";

export default function Footer() {
  const router = useRouter();

  return (
    <div className={styles.wrapper}>
      <Card className={styles.card}>
        <CardBody className={styles.cardBody}>
          <Row className="g-4 align-items-start text-start">
            <Col md={5}>
              <div className={styles.brand}>
                <div className={styles.logoIcon}>
                  <BsRobot size={16} />
                </div>
                <h2 className={styles.brandTitle}>MockInterview AI</h2>
              </div>
              <p className={styles.description}>
                AI-powered voice interview platform with JD match scoring,
                multi-mode practice, ideal model answers, and PDF reports.
              </p>
            </Col>

            <Col sm={6} md={3}>
              <h3 className={styles.colHeading}>Platform</h3>
              <div className={styles.linkGroup}>
                <Button
                  color="link"
                  onClick={() => router.push("/interview")}
                  className={styles.footerLink}
                >
                  Start Interview
                </Button>
                <Button
                  color="link"
                  onClick={() => router.push("/history")}
                  className={styles.footerLink}
                >
                  Interview History
                </Button>
                <Button
                  color="link"
                  onClick={() => router.push("/pricing")}
                  className={styles.footerLink}
                >
                  Pricing & Credits
                </Button>
              </div>
            </Col>

            <Col sm={6} md={4}>
              <h3 className={styles.colHeading}>Highlights</h3>
              <ul className={styles.featureList}>
                <li>Resume & JD ATS Match</li>
                <li>Technical, System Design, DSA & HR</li>
                <li>Voice Input + Hints + Ideal Answers</li>
              </ul>
            </Col>
          </Row>

          <div className={styles.bottomBar}>
            <span>© {new Date().getFullYear()} MockInterview AI</span>
            <span>Practice Smarter. Interview Confidently.</span>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
