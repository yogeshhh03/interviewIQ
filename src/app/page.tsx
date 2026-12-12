"use client";

import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Badge,
  Button,
  Card,
  CardBody,
  Col,
  Collapse,
  Container,
  Progress,
  Row,
} from "reactstrap";
import {
  BsArrowRight,
  BsBarChart,
  BsCheckCircleFill,
  BsChevronDown,
  BsClock,
  BsCodeSlash,
  BsFileEarmarkText,
  BsMic,
  BsRobot,
  BsShieldCheck,
} from "react-icons/bs";
import { HiSparkles } from "react-icons/hi";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import AuthModel from "@/components/auth/AuthModel";
import type { RootState } from "@/redux/store";
import type { InterviewMode } from "@/types/interview";
import styles from "./Home.module.css";

const QUICK_LAUNCH_PRESETS: {
  label: string;
  role: string;
  mode: InterviewMode;
}[] = [
  { label: "MERN Stack", role: "MERN Stack Developer", mode: "Technical" },
  {
    label: "Frontend React",
    role: "Frontend React Developer",
    mode: "Technical",
  },
  {
    label: "System Design",
    role: "Backend System Architect",
    mode: "System Design",
  },
  { label: "DSA Coding", role: "Software Engineer", mode: "DSA" },
  {
    label: "Behavioral STAR",
    role: "Full Stack Engineer",
    mode: "Behavioral",
  },
];

const SHOWCASE_TABS: {
  id: "resume" | "live" | "report";
  label: string;
  tag: string;
  title: string;
  desc: string;
  bullets: string[];
}[] = [
  {
    id: "resume",
    label: "Resume-Anchored AI",
    tag: "Deep Resume + ATS JD Matching",
    title: "Questions Anchored Directly to Your Projects & Experience",
    desc: "Instead of textbook trivia, our AI parses your domain, project architecture, internship highlights, and technical claims — plus computes ATS match gaps against any Job Description.",
    bullets: [
      "Extracts projects, tech stack & numeric years of experience",
      "Identifies matched vs missing skills from target Job Descriptions",
      "Re-tests weak topics from your previous completed sessions",
    ],
  },
  {
    id: "live",
    label: "Voice + DSA Code Pad",
    tag: "Adaptive Cross-Questioning",
    title: "Real Human Flow with Live Speech Metrics & Code Editor",
    desc: "Speak naturally with Chrome/Edge mic recognition or switch to the built-in dark Code Pad for DSA rounds. AI probes your previous answer with dynamic follow-up questions.",
    bullets: [
      "Tracks Speaking Pace (WPM) & detects filler words automatically",
      "Dynamic follow-ups probe trade-offs & edge cases from your answer",
      "Up to 2 structured AI hints + Replay Question Audio anytime",
    ],
  },
  {
    id: "report",
    label: "Ideal Answers & Share",
    tag: "Recruiter-Ready Analytics",
    title: "Side-by-Side 10/10 Model Answers & Verified Share Links",
    desc: "Review Confidence, Communication, and Correctness on Radar & Trend charts, inspect 10/10 model answers per question, export a full PDF, or share a public portfolio link.",
    bullets: [
      "Compare Your Answer vs AI Feedback vs Ideal 10/10 Answer",
      "Export multi-section PDF report with charts & code review",
      "Toggle public /share links without exposing private account info",
    ],
  },
];

const INTERVIEW_TRACK_CARDS: {
  mode: InterviewMode;
  badge: string;
  title: string;
  desc: string;
}[] = [
  {
    mode: "Technical",
    badge: "Stack & Architecture",
    title: "Technical Deep-Dive",
    desc: "Practical debugging, API design, database indexing, and project trade-offs.",
  },
  {
    mode: "DSA",
    badge: "Live Code Pad",
    title: "DSA & Coding",
    desc: "Write JS/TS/Python/Java/C++ solutions with AI complexity & edge-case review.",
  },
  {
    mode: "System Design",
    badge: "High Scale",
    title: "System Design",
    desc: "Caching, queues, sharding, rate limiters, and scalable backend architecture.",
  },
  {
    mode: "Behavioral",
    badge: "STAR Framework",
    title: "Behavioral Rounds",
    desc: "Conflict resolution, ownership stories, production outages, and leadership.",
  },
  {
    mode: "HR",
    badge: "Culture & Clarity",
    title: "HR & Communication",
    desc: "Career progression, teamwork mindset, strengths, and structured delivery.",
  },
];

const FAQS = [
  {
    q: "How does Resume-Anchored AI make questions better?",
    a: "When you upload your PDF resume, our AI extracts your domain, project tech stacks, internship work, and claimed skills so at least 60% of questions target your real work rather than generic definitions.",
  },
  {
    q: "What happens if an interview disconnects mid-way?",
    a: "Your credits and answers are saved per question in MongoDB. Open Interview History and click Resume on any incomplete session to continue cleanly without spending extra credits.",
  },
  {
    q: "How do credits work across Quick, Standard, and Deep Dive sessions?",
    a: "New accounts start with 100 free credits. Quick 3-question rounds use 30 credits, Standard 5-question rounds use 50 credits, and Deep Dive 7-question rounds use 70 credits.",
  },
  {
    q: "Can I use MockInterview AI without a microphone?",
    a: "Yes. Voice recognition works automatically in Chrome and Edge, and you can also type answers or write code in the built-in Code Pad in any browser.",
  },
];

export default function HomePage() {
  const { userData } = useSelector((state: RootState) => state.user);
  const [showAuth, setShowAuth] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"resume" | "live" | "report">(
    "resume"
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const router = useRouter();

  useEffect(() => {
    if (userData && pendingPath) {
      router.push(pendingPath);
    }
  }, [userData, pendingPath, router]);

  const navigateWithAuth = (targetPath: string) => {
    if (!userData) {
      setPendingPath(targetPath);
      setShowAuth(true);
      return;
    }
    router.push(targetPath);
  };

  const activeShowcase =
    SHOWCASE_TABS.find((t) => t.id === activeTab) || SHOWCASE_TABS[0];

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
              {userData
                ? `Welcome back, ${userData.name.split(" ")[0]} • ${userData.credits} Credits Ready`
                : "Resume-Anchored AI Interview Coach • 100 Free Credits"}
            </Badge>
          </div>

          <div className={styles.hero}>
            <motion.h1
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className={styles.heroTitle}
            >
              Practice Real Interviews with
              <span className={styles.heroHighlightWrap}>
                <span className={styles.heroHighlight}>AI Intelligence</span>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7 }}
              className={styles.heroSubtitle}
            >
              Upload your PDF resume, benchmark against any Job Description,
              practice with adaptive follow-up questions & live DSA Code Pad,
              and compare against 10/10 ideal answers.
            </motion.p>

            <div className={styles.heroActions}>
              <Button
                color="dark"
                onClick={() => navigateWithAuth("/interview")}
                className={styles.primaryBtn}
              >
                {userData ? "Open Interview Studio" : "Start Free Interview"}
                <BsArrowRight size={16} />
              </Button>

              <Button
                outline
                onClick={() => navigateWithAuth("/history")}
                className={styles.secondaryBtn}
              >
                View History
              </Button>

              <Button
                color="link"
                onClick={() => router.push("/pricing")}
                className={styles.ghostLinkBtn}
              >
                Explore Plans
              </Button>
            </div>

            <div className={styles.quickPresets}>
              <span className={styles.presetLabel}>Quick Start:</span>
              {QUICK_LAUNCH_PRESETS.map((preset) => (
                <Button
                  key={preset.label}
                  type="button"
                  size="sm"
                  onClick={() =>
                    navigateWithAuth(
                      `/interview?role=${encodeURIComponent(preset.role)}&mode=${encodeURIComponent(preset.mode)}`
                    )
                  }
                  className={styles.presetPill}
                >
                  {preset.label}
                </Button>
              ))}
            </div>

            <div className={styles.metricsStrip}>
              {[
                { val: "5 Modes", label: "Tech, DSA, Design, STAR, HR" },
                { val: "4 Tracks", label: "FAANG, Startup, MNC, General" },
                { val: "WPM + Fillers", label: "Live Speech Confidence Check" },
                { val: "PDF + Share", label: "Export or Share Publicly" },
              ].map((stat, idx) => (
                <div key={idx} className={styles.metricPill}>
                  <strong>{stat.val}</strong>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className={styles.previewWrap}
          >
            <Card className={styles.previewCard}>
              <CardBody className={styles.previewBody}>
                <div className={styles.showcaseTabsRow}>
                  {SHOWCASE_TABS.map((tab) => (
                    <Button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`${styles.showcaseTabBtn} ${
                        activeTab === tab.id ? styles.showcaseTabActive : ""
                      }`}
                    >
                      {tab.label}
                    </Button>
                  ))}
                </div>

                <Row className="g-4 align-items-center">
                  <Col lg={6}>
                    <Badge pill className={styles.previewTag}>
                      {activeShowcase.tag}
                    </Badge>
                    <h2 className={styles.previewTitle}>
                      {activeShowcase.title}
                    </h2>
                    <p className={styles.previewDesc}>{activeShowcase.desc}</p>
                    <div className={styles.previewBullets}>
                      {activeShowcase.bullets.map((b, i) => (
                        <span key={i}>
                          <BsCheckCircleFill className={styles.checkIcon} />
                          {b}
                        </span>
                      ))}
                    </div>
                  </Col>

                  <Col lg={6}>
                    <div className={styles.sampleWidget}>
                      {activeTab === "resume" && (
                        <>
                          <div className={styles.sampleHeader}>
                            <span className={styles.sampleRole}>
                              Detected: Full-Stack Web • 1.5 years
                            </span>
                            <Badge pill className={styles.sampleScore}>
                              92% JD Fit
                            </Badge>
                          </div>
                          <div className={styles.mockAnchorBox}>
                            <span className={styles.mockAnchorTag}>
                              Anchor: Project • MockInterview AI
                            </span>
                            <p className={styles.mockQuestion}>
                              &ldquo;In MockInterview AI, how did you structure
                              serverless PDF parsing and prevent double credits
                              during Razorpay verification?&rdquo;
                            </p>
                          </div>
                          <div className={styles.mockSkillsRow}>
                            <Badge pill className={styles.mockGreenPill}>
                              Matched: Next.js, TypeScript, MongoDB
                            </Badge>
                            <Badge pill className={styles.mockWarnPill}>
                              Gap Tested: Redis Caching
                            </Badge>
                          </div>
                        </>
                      )}

                      {activeTab === "live" && (
                        <>
                          <div className={styles.sampleHeader}>
                            <span className={styles.sampleRole}>
                              DSA & Coding • FAANG Track
                            </span>
                            <Badge pill className={styles.sampleScore}>
                              Adaptive Follow-Up
                            </Badge>
                          </div>
                          <pre className={styles.mockCodeBlock}>
                            <code>
                              {`function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    if (seen.has(target - nums[i])) return [seen.get(target - nums[i]), i];\n    seen.set(nums[i], i);\n  }\n}`}
                            </code>
                          </pre>
                          <div className={styles.mockSkillsRow}>
                            <Badge pill className={styles.mockGreenPill}>
                              132 WPM • Balanced Pace
                            </Badge>
                            <Badge pill className={styles.mockGreenPill}>
                              0 Filler Words
                            </Badge>
                          </div>
                        </>
                      )}

                      {activeTab === "report" && (
                        <>
                          <div className={styles.sampleHeader}>
                            <span className={styles.sampleRole}>
                              MERN Stack • Intermediate
                            </span>
                            <Badge pill className={styles.sampleScore}>
                              8.6 / 10
                            </Badge>
                          </div>
                          <div className={styles.sampleBars}>
                            <div>
                              <div className={styles.sampleBarRow}>
                                <span>Confidence</span>
                                <span>8.8/10</span>
                              </div>
                              <Progress
                                value={88}
                                className={styles.sampleBar}
                              />
                            </div>
                            <div>
                              <div className={styles.sampleBarRow}>
                                <span>Communication</span>
                                <span>8.5/10</span>
                              </div>
                              <Progress
                                value={85}
                                className={styles.sampleBar}
                              />
                            </div>
                            <div>
                              <div className={styles.sampleBarRow}>
                                <span>Correctness</span>
                                <span>8.5/10</span>
                              </div>
                              <Progress
                                value={85}
                                className={styles.sampleBar}
                              />
                            </div>
                          </div>
                          <div className={styles.sampleMatchBox}>
                            <span>Verified Portfolio Link</span>
                            <strong>/share/9f4c...a8e2</strong>
                          </div>
                        </>
                      )}
                    </div>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </motion.div>

          <div className={styles.section}>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={styles.sectionHeading}
            >
              Choose Any <span className={styles.accentText}>Interview Round</span>
            </motion.h2>

            <Row className="g-3 justify-content-center">
              {INTERVIEW_TRACK_CARDS.map((card) => (
                <Col sm={6} lg={4} key={card.mode}>
                  <Card
                    onClick={() =>
                      navigateWithAuth(
                        `/interview?mode=${encodeURIComponent(card.mode)}`
                      )
                    }
                    className={styles.trackCard}
                  >
                    <CardBody className={styles.trackCardBody}>
                      <Badge pill className={styles.trackBadge}>
                        {card.badge}
                      </Badge>
                      <h3 className={styles.trackTitle}>{card.title}</h3>
                      <p className={styles.trackDesc}>{card.desc}</p>
                      <span className={styles.trackCta}>
                        Practice {card.mode} <BsArrowRight size={14} />
                      </span>
                    </CardBody>
                  </Card>
                </Col>
              ))}
            </Row>
          </div>

          <div className={styles.stepsSection}>
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className={styles.sectionHeading}
            >
              How It <span className={styles.accentText}>Works</span>
            </motion.h2>

            <div className={styles.stepsRow}>
              {[
                {
                  icon: <BsRobot size={24} />,
                  step: "STEP 1",
                  title: "Deep Resume & JD Setup",
                  desc: "AI extracts projects, domain & claims, matches against a JD, and calibrates company track.",
                },
                {
                  icon: <BsMic size={24} />,
                  step: "STEP 2",
                  title: "Voice, Code & Follow-Ups",
                  desc: "Speak or code your solution with live WPM tracking, hints, replay & cross-questions.",
                },
                {
                  icon: <BsClock size={24} />,
                  step: "STEP 3",
                  title: "Ideal Answers & Share",
                  desc: "Compare 10/10 model answers, download PDF report, or share your verified link.",
                },
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 + index * 0.15 }}
                  whileHover={{ rotate: 0, scale: 1.05 }}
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
                  title: "AI Evaluation & Ideal Answers",
                  desc: "Scores confidence, communication, and accuracy alongside concise 10/10 model answers.",
                },
                {
                  image: "/images/resume.png",
                  icon: <BsFileEarmarkText size={20} />,
                  title: "Resume + JD Match Blueprint",
                  desc: "Anchors questions to your exact projects, internships, claims, and JD skill gaps.",
                },
                {
                  image: "/images/pdf.png",
                  icon: <BsCodeSlash size={20} />,
                  title: "DSA Code Pad & PDF Reports",
                  desc: "Built-in code editor with Tab indent, complexity review, and multi-section PDF export.",
                },
                {
                  image: "/images/history.png",
                  icon: <BsShieldCheck size={20} />,
                  title: "Weak-Topic Memory & Resume Flow",
                  desc: "Re-tests weak topics from past sessions and lets you resume unfinished interviews anytime.",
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
              Built for <span className={styles.accentText}>Real Prep</span>
            </motion.h2>

            <Row className="g-4">
              {[
                {
                  img: "/images/HR.png",
                  title: "Company Style Tracks",
                  desc: "Switch between FAANG, High-Growth Startup, Service MNC, and General bars.",
                },
                {
                  img: "/images/tech.png",
                  title: "Beginner to Senior Depth",
                  desc: "Calibrated difficulty, timers, and cross-questions matching your years of experience.",
                },
                {
                  img: "/images/confi.png",
                  title: "Delivery & WPM Coaching",
                  desc: "Spots fast/slow speaking pace and filler words like 'um', 'like', and 'basically'.",
                },
                {
                  img: "/images/credit.png",
                  title: "Transparent Credits Ledger",
                  desc: "30 / 50 / 70 credits per session length with instant Razorpay checkout & history.",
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

          <div className={styles.section}>
            <h2 className={styles.sectionHeading}>
              Frequently Asked <span className={styles.accentText}>Questions</span>
            </h2>
            <div className={styles.faqList}>
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <Card key={idx} className={styles.faqCard}>
                    <CardBody className={styles.faqBody}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className={styles.faqTrigger}
                      >
                        <span>{item.q}</span>
                        <BsChevronDown
                          size={16}
                          className={`${styles.faqChevron} ${
                            isOpen ? styles.faqChevronOpen : ""
                          }`}
                        />
                      </button>
                      <Collapse isOpen={isOpen}>
                        <p className={styles.faqAnswer}>{item.a}</p>
                      </Collapse>
                    </CardBody>
                  </Card>
                );
              })}
            </div>
          </div>

          <Card className={styles.ctaBanner}>
            <CardBody className={styles.ctaBannerBody}>
              <div>
                <h2 className={styles.ctaTitle}>
                  Ready to Nail Your Next Tech Interview?
                </h2>
                <p className={styles.ctaDesc}>
                  Upload your resume, test your projects with adaptive AI
                  cross-questions, and track your score climb session after
                  session.
                </p>
              </div>
              <div className={styles.ctaActions}>
                <Button
                  color="dark"
                  onClick={() => navigateWithAuth("/interview")}
                  className={styles.ctaPrimaryBtn}
                >
                  Start Practicing Now <BsArrowRight size={15} />
                </Button>
                <Button
                  outline
                  onClick={() => router.push("/pricing")}
                  className={styles.ctaSecondaryBtn}
                >
                  View Credit Packs
                </Button>
              </div>
            </CardBody>
          </Card>
        </Container>
      </div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}

      <Footer />
    </div>
  );
}
