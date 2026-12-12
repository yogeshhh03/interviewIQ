"use client";

import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Badge, Button, Card, CardBody, Col, Container, Row } from "reactstrap";
import {
  BsRobot,
  BsMic,
  BsClock,
  BsBarChart,
  BsFileEarmarkText,
} from "react-icons/bs";
import { HiSparkles } from "react-icons/hi";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import AuthModel from "@/components/auth/AuthModel";
import type { RootState } from "@/redux/store";
import styles from "./Home.module.css";

export default function HomePage() {
  const { userData } = useSelector((state: RootState) => state.user);
  const [showAuth, setShowAuth] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (userData && pendingPath) {
      router.push(pendingPath);
    }
  }, [userData, pendingPath, router]);

  const getStepRotationClass = (index: number) => {
    if (index === 0) return styles.stepRotateLeft;
    if (index === 1) return styles.stepRotateCenter;
    return styles.stepRotateRight;
  };

  return (
    <div className={styles.page}>
      <Navbar />

      <div className={styles.main}>
        <Container className={styles.container}>
          <div className={styles.badgeRow}>
            <Badge pill className={styles.badge}>
              <HiSparkles size={16} className={styles.badgeIcon} />
              AI Powered Smart Interview Platform
            </Badge>
          </div>

          <div className={styles.hero}>
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className={styles.heroTitle}
            >
              Practice Interviews with
              <span className={styles.heroHighlightWrap}>
                <span className={styles.heroHighlight}>AI Intelligence</span>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
              className={styles.heroSubtitle}
            >
              Role-based mock interviews with smart follow-ups, adaptive
              difficulty and real-time performance evaluation.
            </motion.p>

            <div className={styles.heroActions}>
              <Button
                color="dark"
                onClick={() => {
                  if (!userData) {
                    setPendingPath("/interview");
                    setShowAuth(true);
                    return;
                  }
                  router.push("/interview");
                }}
                className={styles.primaryBtn}
              >
                Start Interview
              </Button>

              <Button
                outline
                onClick={() => {
                  if (!userData) {
                    setPendingPath("/history");
                    setShowAuth(true);
                    return;
                  }
                  router.push("/history");
                }}
                className={styles.secondaryBtn}
              >
                View History
              </Button>
            </div>
          </div>

          <div className={styles.stepsRow}>
            {[
              {
                icon: <BsRobot size={24} />,
                step: "STEP 1",
                title: "Role & Experience Selection",
                desc: "AI adjusts difficulty based on selected job role.",
              },
              {
                icon: <BsMic size={24} />,
                step: "STEP 2",
                title: "Smart Voice Interview",
                desc: "Dynamic follow-up questions based on your answers.",
              },
              {
                icon: <BsClock size={24} />,
                step: "STEP 3",
                title: "Timer Based Simulation",
                desc: "Real interview pressure with time tracking.",
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 60 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 + index * 0.2 }}
                whileHover={{ rotate: 0, scale: 1.06 }}
              >
                <Card
                  className={`${styles.stepCard} ${getStepRotationClass(index)}`}
                >
                  <div className={styles.stepIconBox}>{item.icon}</div>
                  <CardBody className={styles.stepCardBody}>
                    <div className={styles.stepBody}>
                      <div className={styles.stepTag}>{item.step}</div>
                      <h3 className={styles.stepTitle}>{item.title}</h3>
                      <p className={styles.stepDesc}>{item.desc}</p>
                    </div>
                  </CardBody>
                </Card>
              </motion.div>
            ))}
          </div>

          <div className={styles.section}>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className={styles.sectionHeading}
            >
              Advanced AI <span className={styles.accentText}>Capabilities</span>
            </motion.h2>

            <Row className="g-4">
              {[
                {
                  image: "/images/ai-ans.png",
                  icon: <BsBarChart size={20} />,
                  title: "AI Answer Evaluation",
                  desc: "Scores communication, technical accuracy and confidence.",
                },
                {
                  image: "/images/resume.png",
                  icon: <BsFileEarmarkText size={20} />,
                  title: "Resume Based Interview",
                  desc: "Project-specific questions based on uploaded resume.",
                },
                {
                  image: "/images/pdf.png",
                  icon: <BsFileEarmarkText size={20} />,
                  title: "Downloadable PDF Report",
                  desc: "Detailed strengths, weaknesses and improvement insights.",
                },
                {
                  image: "/images/history.png",
                  icon: <BsBarChart size={20} />,
                  title: "History & Analytics",
                  desc: "Track progress with performance graphs and topic analysis.",
                },
              ].map((item, index) => (
                <Col md={6} key={index}>
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                    className={styles.motionCardWrap}
                  >
                    <Card className={styles.capabilityCard}>
                      <CardBody className={styles.cardBodyPadding}>
                        <div className={styles.capabilityContent}>
                          <div className={styles.capabilityImgWrap}>
                            <img
                              src={item.image}
                              alt={item.title}
                              className={styles.capabilityImg}
                            />
                          </div>

                          <div className={styles.capabilityTextWrap}>
                            <div className={styles.capabilityIconBox}>
                              {item.icon}
                            </div>
                            <h3 className={styles.capabilityTitle}>
                              {item.title}
                            </h3>
                            <p className={styles.capabilityDesc}>{item.desc}</p>
                          </div>
                        </div>
                      </CardBody>
                    </Card>
                  </motion.div>
                </Col>
              ))}
            </Row>
          </div>

          <div className={styles.section}>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className={styles.sectionHeading}
            >
              Multiple Interview <span className={styles.accentText}>Modes</span>
            </motion.h2>

            <Row className="g-4">
              {[
                {
                  img: "/images/HR.png",
                  title: "HR Interview Mode",
                  desc: "Behavioral and communication based evaluation.",
                },
                {
                  img: "/images/tech.png",
                  title: "Technical Mode",
                  desc: "Deep technical questioning based on selected role.",
                },
                {
                  img: "/images/confi.png",
                  title: "Confidence Detection",
                  desc: "Basic tone and voice analysis insights.",
                },
                {
                  img: "/images/credit.png",
                  title: "Credits System",
                  desc: "Unlock premium interview sessions easily.",
                },
              ].map((mode, index) => (
                <Col md={6} key={index}>
                  <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: index * 0.1 }}
                    whileHover={{ y: -6 }}
                    className={styles.motionCardWrap}
                  >
                    <Card className={styles.modeCard}>
                      <CardBody className={styles.cardBodyPadding}>
                        <div className={styles.modeContent}>
                          <div className={styles.modeTextWrap}>
                            <h3 className={styles.modeTitle}>{mode.title}</h3>
                            <p className={styles.modeDesc}>{mode.desc}</p>
                          </div>

                          <div className={styles.modeImgWrap}>
                            <img
                              src={mode.img}
                              alt={mode.title}
                              className={styles.modeImg}
                            />
                          </div>
                        </div>
                      </CardBody>
                    </Card>
                  </motion.div>
                </Col>
              ))}
            </Row>
          </div>
        </Container>
      </div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}

      <Footer />
    </div>
  );
}
