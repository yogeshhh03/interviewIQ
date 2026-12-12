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
  Form,
  FormGroup,
  Input,
  Label,
  Row,
  Spinner,
} from "reactstrap";
import {
  FaUserTie,
  FaBriefcase,
  FaFileUpload,
  FaMicrophoneAlt,
  FaChartLine,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { analyzeResumeApi, generateQuestionsApi } from "@/api/interviewApi";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import type { InterviewMode, IStartInterviewResponse } from "@/types/interview";
import styles from "./Step1SetUp.module.css";

interface Step1SetUpProps {
  onStart: (data: IStartInterviewResponse) => void;
}

const MAX_RESUME_BYTES = 4 * 1024 * 1024;
const SESSION_COST = 50;

export default function Step1SetUp({ onStart }: Step1SetUpProps) {
  const { userData } = useSelector((state: RootState) => state.user);
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();

  const [role, setRole] = useState("");
  const [experience, setExperience] = useState("");
  const [mode, setMode] = useState<InterviewMode>("Technical");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [projects, setProjects] = useState<string[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [resumeText, setResumeText] = useState("");
  const [analysisDone, setAnalysisDone] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");

  const hasEnoughCredits = !userData || userData.credits >= SESSION_COST;

  const handleFileChange = (file: File | null) => {
    setError("");
    if (file && file.size > MAX_RESUME_BYTES) {
      setError("Resume file size must be 4MB or smaller.");
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  };

  const handleUploadResume = async () => {
    if (!resumeFile || analyzing) return;
    setAnalyzing(true);
    setError("");

    const formdata = new FormData();
    formdata.append("resume", resumeFile);

    try {
      const result = await analyzeResumeApi(formdata);
      setRole(result.data.role || "");
      setExperience(result.data.experience || "");
      setProjects(result.data.projects || []);
      setSkills(result.data.skills || []);
      setResumeText(result.data.resumeText || "");
      setAnalysisDone(true);
    } catch (err: unknown) {
      const maybeAxiosErr = err as {
        response?: { status?: number; data?: { message?: string } };
      };
      const serverMsg = maybeAxiosErr?.response?.data?.message;
      const fallbackMsg =
        maybeAxiosErr?.response?.status === 413
          ? "Resume file is too large for upload. Please keep it under 4MB."
          : "Failed to analyze resume. Please try again or enter details manually.";
      setError(
        typeof serverMsg === "string" && serverMsg.trim()
          ? serverMsg
          : fallbackMsg
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleResetResume = () => {
    setResumeFile(null);
    setProjects([]);
    setSkills([]);
    setResumeText("");
    setAnalysisDone(false);
    setError("");
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!role.trim() || !experience.trim() || loading) return;

    setLoading(true);
    setError("");
    try {
      const result = await generateQuestionsApi({
        role,
        experience,
        mode,
        resumeText,
        projects,
        skills,
      });
      if (userData) {
        dispatch(
          setUserData({ ...userData, credits: result.data.creditsLeft })
        );
      }
      onStart(result.data);
    } catch (err: unknown) {
      const maybeAxiosErr = err as {
        response?: { data?: { message?: string } };
      };
      const msg =
        maybeAxiosErr?.response?.data?.message ||
        "Something went wrong. Please try again.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className={styles.page}
    >
      <div className={styles.card}>
        <Row className="g-0">
          <Col md={6}>
            <motion.div
              initial={{ x: -80, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.7 }}
              className={styles.leftPanel}
            >
              <h2 className={styles.leftTitle}>Start Your AI Interview</h2>

              <p className={styles.leftDesc}>
                Practice real interview scenarios powered by AI. Improve
                communication, technical skills, and confidence.
              </p>

              <div className={styles.featureList}>
                {[
                  {
                    icon: <FaUserTie className={styles.featureIcon} />,
                    text: "Choose Role & Experience",
                  },
                  {
                    icon: <FaMicrophoneAlt className={styles.featureIcon} />,
                    text: "Smart Voice Interview",
                  },
                  {
                    icon: <FaChartLine className={styles.featureIcon} />,
                    text: "Performance Analytics",
                  },
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    initial={{ y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.3 + index * 0.15 }}
                    whileHover={{ scale: 1.03 }}
                    className={styles.featureItem}
                  >
                    {item.icon}
                    <span className={styles.featureText}>{item.text}</span>
                  </motion.div>
                ))}
              </div>

              {userData && (
                <Card className={styles.creditsInfoCard}>
                  <CardBody className={styles.creditsInfoBody}>
                    <span className={styles.creditsInfoLabel}>
                      Your Available Balance
                    </span>
                    <Badge pill className={styles.creditsInfoBadge}>
                      {userData.credits} Credits
                    </Badge>
                  </CardBody>
                </Card>
              )}
            </motion.div>
          </Col>

          <Col md={6}>
            <motion.div
              initial={{ x: 80, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.7 }}
              className={styles.rightPanel}
            >
              <div className={styles.rightHeader}>
                <h2 className={styles.rightTitle}>Interview SetUp</h2>
                <Badge pill className={styles.costBadge}>
                  {SESSION_COST} Credits / Session
                </Badge>
              </div>

              <Form onSubmit={handleStart}>
                <FormGroup className={styles.formGroup}>
                  <Label for="roleInput" className={styles.fieldLabel}>
                    Target Role
                  </Label>
                  <div className={styles.inputWrapper}>
                    <FaUserTie className={styles.inputIcon} />
                    <Input
                      id="roleInput"
                      type="text"
                      placeholder="e.g. MERN Stack Developer"
                      className={styles.input}
                      onChange={(e) => setRole(e.target.value)}
                      value={role}
                      required
                    />
                  </div>
                </FormGroup>

                <FormGroup className={styles.formGroup}>
                  <Label for="experienceInput" className={styles.fieldLabel}>
                    Experience Level
                  </Label>
                  <div className={styles.inputWrapper}>
                    <FaBriefcase className={styles.inputIcon} />
                    <Input
                      id="experienceInput"
                      type="text"
                      placeholder="e.g. Fresher or 2 years"
                      className={styles.input}
                      onChange={(e) => setExperience(e.target.value)}
                      value={experience}
                      required
                    />
                  </div>
                </FormGroup>

                <FormGroup className={styles.formGroup}>
                  <Label for="modeSelect" className={styles.fieldLabel}>
                    Interview Mode
                  </Label>
                  <Input
                    id="modeSelect"
                    type="select"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as InterviewMode)}
                    className={styles.select}
                  >
                    <option value="Technical">Technical Interview</option>
                    <option value="HR">HR Interview</option>
                  </Input>
                </FormGroup>

                {!analysisDone && (
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    onClick={() =>
                      document.getElementById("resumeUpload")?.click()
                    }
                    className={styles.uploadBox}
                  >
                    <FaFileUpload className={styles.uploadIcon} />

                    <Input
                      type="file"
                      accept="application/pdf"
                      id="resumeUpload"
                      className={styles.hiddenInput}
                      onClick={(e) => {
                        (e.currentTarget as HTMLInputElement).value = "";
                      }}
                      onChange={(e) =>
                        handleFileChange(e.target.files?.[0] ?? null)
                      }
                    />

                    <p className={styles.uploadLabel}>
                      {resumeFile
                        ? resumeFile.name
                        : "Click to upload PDF resume (Optional, max 4MB)"}
                    </p>

                    {resumeFile && (
                      <Button
                        type="button"
                        color="dark"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUploadResume();
                        }}
                        disabled={analyzing}
                        className={styles.analyzeBtn}
                      >
                        {analyzing && <Spinner size="sm" />}
                        {analyzing ? "Analyzing..." : "Analyze Resume"}
                      </Button>
                    )}
                  </motion.div>
                )}

                {analysisDone && (
                  <Card className={styles.analysisCard}>
                    <CardBody className={styles.analysisCardBody}>
                      <div className={styles.analysisHeader}>
                        <h3 className={styles.analysisTitle}>
                          Resume Analysis Result
                        </h3>
                        <Button
                          type="button"
                          color="link"
                          onClick={handleResetResume}
                          className={styles.resetResumeBtn}
                        >
                          Upload another
                        </Button>
                      </div>

                      {projects.length > 0 && (
                        <div>
                          <p className={styles.analysisLabel}>Projects:</p>
                          <ul className={styles.projectList}>
                            {projects.map((p, i) => (
                              <li key={i}>{p}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {skills.length > 0 && (
                        <div>
                          <p className={styles.analysisLabel}>Skills:</p>
                          <div className={styles.skillsWrap}>
                            {skills.map((s, i) => (
                              <Badge key={i} pill className={styles.skillBadge}>
                                {s}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardBody>
                  </Card>
                )}

                {!hasEnoughCredits && (
                  <Alert color="warning" className={styles.alertBox}>
                    <span>
                      You need at least {SESSION_COST} credits to start an
                      interview.
                    </span>
                    <Button
                      type="button"
                      color="dark"
                      size="sm"
                      onClick={() => router.push("/pricing")}
                      className={styles.buyCreditsInlineBtn}
                    >
                      Buy Credits
                    </Button>
                  </Alert>
                )}

                {error && (
                  <Alert color="danger" className={styles.alertBox}>
                    <span>⚠️ {error}</span>
                  </Alert>
                )}

                <Button
                  type="submit"
                  disabled={!role.trim() || !experience.trim() || loading}
                  className={styles.startBtn}
                >
                  {loading && <Spinner size="sm" />}
                  {loading ? "Generating Questions..." : "Start Interview"}
                </Button>
              </Form>
            </motion.div>
          </Col>
        </Row>
      </div>
    </motion.div>
  );
}
