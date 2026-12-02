"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Alert, Badge, Button, Card, Input, Spinner } from "reactstrap";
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

export default function Step1SetUp({ onStart }: Step1SetUpProps) {
  const { userData } = useSelector((state: RootState) => state.user);
  const dispatch = useDispatch<AppDispatch>();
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

  const handleUploadResume = async () => {
    if (!resumeFile || analyzing) return;
    setAnalyzing(true);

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
    } catch (err) {
      console.log(err);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleStart = async () => {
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
        </motion.div>

        <motion.div
          initial={{ x: 80, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.7 }}
          className={styles.rightPanel}
        >
          <h2 className={styles.rightTitle}>Interview SetUp</h2>

          <div className={styles.formStack}>
            <div className={styles.inputWrapper}>
              <FaUserTie className={styles.inputIcon} />
              <Input
                type="text"
                placeholder="Enter role"
                className={styles.input}
                onChange={(e) => setRole(e.target.value)}
                value={role}
              />
            </div>

            <div className={styles.inputWrapper}>
              <FaBriefcase className={styles.inputIcon} />
              <Input
                type="text"
                placeholder="Experience (e.g. 2 years)"
                className={styles.input}
                onChange={(e) => setExperience(e.target.value)}
                value={experience}
              />
            </div>

            <Input
              type="select"
              value={mode}
              onChange={(e) => setMode(e.target.value as InterviewMode)}
              className={styles.select}
            >
              <option value="Technical">Technical Interview</option>
              <option value="HR">HR Interview</option>
            </Input>

            {!analysisDone && (
              <motion.div
                whileHover={{ scale: 1.02 }}
                onClick={() => document.getElementById("resumeUpload")?.click()}
                className={styles.uploadBox}
              >
                <FaFileUpload className={styles.uploadIcon} />

                <input
                  type="file"
                  accept="application/pdf"
                  id="resumeUpload"
                  className={styles.hiddenInput}
                  onChange={(e) => setResumeFile(e.target.files?.[0] ?? null)}
                />

                <p className={styles.uploadLabel}>
                  {resumeFile
                    ? resumeFile.name
                    : "Click to upload resume (Optional)"}
                </p>

                {resumeFile && (
                  <Button
                    color="dark"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUploadResume();
                    }}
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
                <h3 className={styles.analysisTitle}>Resume Analysis Result</h3>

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
              </Card>
            )}

            {error && (
              <Alert color="danger" className={styles.errorBox}>
                ⚠️ {error}
              </Alert>
            )}

            <Button
              onClick={handleStart}
              disabled={!role || !experience || loading}
              className={styles.startBtn}
            >
              {loading && <Spinner size="sm" />}
              {loading ? "Starting..." : "Start Interview"}
            </Button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
