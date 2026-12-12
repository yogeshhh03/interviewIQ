"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Alert,
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardBody,
  Col,
  Collapse,
  Form,
  FormGroup,
  Input,
  Label,
  Progress,
  Row,
  Spinner,
} from "reactstrap";
import {
  FaUserTie,
  FaBriefcase,
  FaFileUpload,
  FaMicrophoneAlt,
  FaChartLine,
  FaPlus,
  FaTimes,
  FaBullseye,
} from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import {
  analyzeResumeApi,
  checkJdMatchApi,
  generateQuestionsApi,
} from "@/api/interviewApi";
import {
  COMPANY_TRACKS,
  DIFFICULTY_LEVELS,
  INTERVIEW_MODES,
  SESSION_LENGTH_OPTIONS,
  getSessionCost,
  sanitizeCompanyTrack,
  sanitizeDifficultyLevel,
  sanitizeInterviewMode,
} from "@/lib/interviewHelpers";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import type {
  CompanyTrack,
  DifficultyLevel,
  IJdMatchResult,
  InterviewMode,
  IProjectDetail,
  IStartInterviewResponse,
  SessionQuestionCount,
} from "@/types/interview";
import styles from "./Step1SetUp.module.css";

interface Step1SetUpProps {
  onStart: (data: IStartInterviewResponse) => void;
  initialRole?: string;
  initialExperience?: string;
  initialMode?: string;
}

const MAX_RESUME_BYTES = 4 * 1024 * 1024;

const ROLE_TEMPLATES: {
  label: string;
  role: string;
  experience: string;
  mode: InterviewMode;
  skills: string[];
}[] = [
  {
    label: "MERN Stack",
    role: "MERN Stack Developer",
    experience: "1.5 years",
    mode: "Technical",
    skills: ["React", "Node.js", "Express", "MongoDB", "TypeScript"],
  },
  {
    label: "Frontend React",
    role: "Frontend React Developer",
    experience: "1 year",
    mode: "Technical",
    skills: ["React", "Next.js", "TypeScript", "CSS", "REST APIs"],
  },
  {
    label: "System Design",
    role: "Backend System Engineer",
    experience: "3 years",
    mode: "System Design",
    skills: ["Microservices", "Redis", "PostgreSQL", "Kafka", "Caching"],
  },
  {
    label: "HR Behavioral",
    role: "Software Engineer",
    experience: "0 years (Fresher)",
    mode: "Behavioral",
    skills: ["Communication", "Problem Solving", "Teamwork"],
  },
];

export default function Step1SetUp({
  onStart,
  initialRole = "",
  initialExperience = "",
  initialMode,
}: Step1SetUpProps) {
  const { userData } = useSelector((state: RootState) => state.user);
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();

  const [role, setRole] = useState(initialRole);
  const [experience, setExperience] = useState(initialExperience);
  const [mode, setMode] = useState<InterviewMode>(
    sanitizeInterviewMode(initialMode)
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>("Intermediate");
  const [companyTrack, setCompanyTrack] = useState<CompanyTrack>("General");
  const [adaptiveFollowUp, setAdaptiveFollowUp] = useState(true);
  const [questionCount, setQuestionCount] = useState<SessionQuestionCount>(5);

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [projects, setProjects] = useState<string[]>([]);
  const [projectDetails, setProjectDetails] = useState<IProjectDetail[]>([]);
  const [workHighlights, setWorkHighlights] = useState<string[]>([]);
  const [claims, setClaims] = useState<string[]>([]);
  const [domain, setDomain] = useState<string>("General");
  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newProject, setNewProject] = useState("");
  const [showCustomTags, setShowCustomTags] = useState(false);

  const [resumeText, setResumeText] = useState("");
  const [analysisDone, setAnalysisDone] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);

  const [showJdBox, setShowJdBox] = useState(false);
  const [jobDescription, setJobDescription] = useState("");
  const [jdMatch, setJdMatch] = useState<IJdMatchResult | null>(null);
  const [checkingJd, setCheckingJd] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sessionCost = getSessionCost(questionCount);
  const hasEnoughCredits = !userData || userData.credits >= sessionCost;
  const activeModeInfo = INTERVIEW_MODES.find((m) => m.value === mode);

  const handleFileChange = (file: File | null) => {
    setError("");
    if (file && file.size > MAX_RESUME_BYTES) {
      setError("Resume file size must be 4MB or smaller.");
      setResumeFile(null);
      return;
    }
    if (file && file.type && file.type !== "application/pdf") {
      setError("Please select a valid PDF file.");
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0] ?? null;
    handleFileChange(droppedFile);
  };

  const handleUploadResume = async () => {
    if (!resumeFile || analyzing) return;
    setAnalyzing(true);
    setError("");

    const formdata = new FormData();
    formdata.append("resume", resumeFile);
    if (jobDescription.trim()) {
      formdata.append("jobDescription", jobDescription.trim());
    }

    try {
      const result = await analyzeResumeApi(formdata);
      setRole(result.data.role || "");
      setExperience(result.data.experience || "");
      setDomain(result.data.domain || "General");
      setProjects(result.data.projects || []);
      setProjectDetails(result.data.projectDetails || []);
      setWorkHighlights(result.data.workHighlights || []);
      setClaims(result.data.claims || []);
      setSkills(result.data.skills || []);
      setResumeText(result.data.resumeText || "");
      setAnalysisDone(true);

      if (typeof result.data.jdMatchScore === "number") {
        setJdMatch({
          jdMatchScore: result.data.jdMatchScore,
          matchedSkills: result.data.matchedSkills || [],
          missingSkills: result.data.missingSkills || [],
        });
      }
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

  const handleCheckJdMatch = async () => {
    if (checkingJd) return;
    setCheckingJd(true);
    setError("");
    try {
      const result = await checkJdMatchApi({
        role,
        skills,
        resumeText,
        jobDescription,
      });
      setJdMatch(result.data);
    } catch (err: unknown) {
      const maybeAxiosErr = err as {
        response?: { data?: { message?: string } };
      };
      setError(
        maybeAxiosErr?.response?.data?.message ||
          "Could not check JD match right now."
      );
    } finally {
      setCheckingJd(false);
    }
  };

  const handleResetResume = () => {
    setResumeFile(null);
    setDomain("General");
    setProjects([]);
    setProjectDetails([]);
    setWorkHighlights([]);
    setClaims([]);
    setSkills([]);
    setResumeText("");
    setJdMatch(null);
    setAnalysisDone(false);
    setError("");
  };

  const handleApplyTemplate = (tpl: (typeof ROLE_TEMPLATES)[number]) => {
    setRole(tpl.role);
    setExperience(tpl.experience);
    setMode(sanitizeInterviewMode(tpl.mode));
    setSkills(tpl.skills);
    setShowCustomTags(true);
    setError("");
  };

  const addSkill = () => {
    const clean = newSkill.trim();
    if (!clean || skills.includes(clean)) {
      setNewSkill("");
      return;
    }
    setSkills((prev) => [...prev, clean]);
    setNewSkill("");
  };

  const addProject = () => {
    const clean = newProject.trim();
    if (!clean || projects.includes(clean)) {
      setNewProject("");
      return;
    }
    setProjects((prev) => [...prev, clean]);
    setNewProject("");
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
        domain,
        mode,
        difficulty: sanitizeDifficultyLevel(difficulty),
        companyTrack: sanitizeCompanyTrack(companyTrack),
        adaptiveFollowUp,
        questionCount,
        jobDescription: jobDescription.trim() || undefined,
        resumeMatchScore: jdMatch?.jdMatchScore,
        resumeText,
        projects,
        projectDetails,
        workHighlights,
        claims,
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
      transition={{ duration: 0.45 }}
      className={styles.page}
    >
      <div className={styles.card}>
        <Row className="g-0">
          <Col lg={5}>
            <motion.div
              initial={{ x: -40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className={styles.leftPanel}
            >
              <h2 className={styles.leftTitle}>Start Your AI Interview</h2>

              <p className={styles.leftDesc}>
                Tailored to your resume, target job description, difficulty
                level, and preferred interview round.
              </p>

              <div className={styles.templateSection}>
                <span className={styles.templateLabel}>Quick Templates</span>
                <div className={styles.templateWrap}>
                  {ROLE_TEMPLATES.map((tpl) => (
                    <Button
                      key={tpl.label}
                      type="button"
                      size="sm"
                      onClick={() => handleApplyTemplate(tpl)}
                      className={styles.templateBtn}
                    >
                      {tpl.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className={styles.featureList}>
                {[
                  {
                    icon: <FaBullseye className={styles.featureIcon} />,
                    text: "Resume vs JD ATS Match Check",
                  },
                  {
                    icon: <FaMicrophoneAlt className={styles.featureIcon} />,
                    text: "Voice Interview + Hints + Replay",
                  },
                  {
                    icon: <FaChartLine className={styles.featureIcon} />,
                    text: "Ideal Answers & Analytics Report",
                  },
                ].map((item, index) => (
                  <div key={index} className={styles.featureItem}>
                    {item.icon}
                    <span className={styles.featureText}>{item.text}</span>
                  </div>
                ))}
              </div>

              {userData && (
                <Card className={styles.creditsInfoCard}>
                  <CardBody className={styles.creditsInfoBody}>
                    <span className={styles.creditsInfoLabel}>
                      Available Balance
                    </span>
                    <Badge pill className={styles.creditsInfoBadge}>
                      {userData.credits} Credits
                    </Badge>
                  </CardBody>
                </Card>
              )}
            </motion.div>
          </Col>

          <Col lg={7}>
            <motion.div
              initial={{ x: 40, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className={styles.rightPanel}
            >
              <div className={styles.rightHeader}>
                <h2 className={styles.rightTitle}>Interview Setup</h2>
                <Badge pill className={styles.costBadge}>
                  {sessionCost} Credits / Session
                </Badge>
              </div>

              <Form onSubmit={handleStart}>
                <Row className="g-3">
                  <Col md={7}>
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
                  </Col>

                  <Col md={5}>
                    <FormGroup className={styles.formGroup}>
                      <Label for="experienceInput" className={styles.fieldLabel}>
                        Experience (Years)
                      </Label>
                      <div className={styles.inputWrapper}>
                        <FaBriefcase className={styles.inputIcon} />
                        <Input
                          id="experienceInput"
                          type="text"
                          placeholder="e.g. 0 years (Fresher) or 1.5 years"
                          className={styles.input}
                          onChange={(e) => setExperience(e.target.value)}
                          value={experience}
                          required
                        />
                      </div>
                    </FormGroup>
                  </Col>
                </Row>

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
                    {INTERVIEW_MODES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </Input>
                  {activeModeInfo && (
                    <small className={styles.helperHint}>
                      {activeModeInfo.summary}
                    </small>
                  )}
                </FormGroup>

                <Row className="g-3 mb-3">
                  <Col sm={6}>
                    <Label className={styles.fieldLabel}>Difficulty Level</Label>
                    <ButtonGroup className={styles.pillGroup}>
                      {DIFFICULTY_LEVELS.map((lvl) => (
                        <Button
                          key={lvl}
                          type="button"
                          onClick={() => setDifficulty(lvl)}
                          className={`${styles.choiceBtn} ${
                            difficulty === lvl ? styles.choiceBtnActive : ""
                          }`}
                        >
                          {lvl}
                        </Button>
                      ))}
                    </ButtonGroup>
                  </Col>

                  <Col sm={6}>
                    <Label className={styles.fieldLabel}>Session Length</Label>
                    <ButtonGroup className={styles.pillGroup}>
                      {SESSION_LENGTH_OPTIONS.map((opt) => (
                        <Button
                          key={opt.count}
                          type="button"
                          onClick={() => setQuestionCount(opt.count)}
                          className={`${styles.choiceBtn} ${
                            questionCount === opt.count
                              ? styles.choiceBtnActive
                              : ""
                          }`}
                        >
                          {opt.count} Qs ({opt.credits})
                        </Button>
                      ))}
                    </ButtonGroup>
                  </Col>
                </Row>

                <FormGroup className={styles.formGroup}>
                  <Label className={styles.fieldLabel}>
                    Company Style Track
                  </Label>
                  <div className={styles.trackGrid}>
                    {COMPANY_TRACKS.map((track) => (
                      <Button
                        key={track.value}
                        type="button"
                        onClick={() => setCompanyTrack(track.value)}
                        className={`${styles.trackBtn} ${
                          companyTrack === track.value
                            ? styles.trackBtnActive
                            : ""
                        }`}
                        title={track.summary}
                      >
                        {track.value}
                      </Button>
                    ))}
                  </div>
                </FormGroup>

                <div className={styles.switchCard}>
                  <div>
                    <Label
                      for="adaptiveFollowUpSwitch"
                      className={styles.switchTitle}
                    >
                      Adaptive Follow-Up Cross-Questions
                    </Label>
                    <p className={styles.switchDesc}>
                      AI dynamically adapts next questions based on your actual
                      answers.
                    </p>
                  </div>
                  <FormGroup switch className="mb-0">
                    <Input
                      id="adaptiveFollowUpSwitch"
                      type="switch"
                      checked={adaptiveFollowUp}
                      onChange={() =>
                        setAdaptiveFollowUp((prev) => !prev)
                      }
                    />
                  </FormGroup>
                </div>

                {!analysisDone && (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() =>
                      document.getElementById("resumeUpload")?.click()
                    }
                    className={`${styles.uploadBox} ${
                      isDragging ? styles.uploadBoxDragging : ""
                    }`}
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
                        : "Drag & drop or click to upload PDF resume (Optional, max 4MB)"}
                    </p>

                    {analyzing && (
                      <Progress
                        animated
                        value={75}
                        className={styles.uploadProgress}
                      />
                    )}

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
                        {analyzing ? "Analyzing PDF..." : "Analyze Resume"}
                      </Button>
                    )}
                  </div>
                )}

                {(analysisDone || showCustomTags) && (
                  <Card className={styles.analysisCard}>
                    <CardBody className={styles.analysisCardBody}>
                      <div className={styles.analysisHeader}>
                        <div className={styles.analysisTitleRow}>
                          <h3 className={styles.analysisTitle}>
                            {analysisDone
                              ? "Extracted Profile (Editable)"
                              : "Custom Skills & Projects"}
                          </h3>
                          {analysisDone && domain && domain !== "General" && (
                            <Badge pill className={styles.domainBadge}>
                              {domain}
                            </Badge>
                          )}
                        </div>
                        {analysisDone && (
                          <Button
                            type="button"
                            color="link"
                            onClick={handleResetResume}
                            className={styles.resetResumeBtn}
                          >
                            Upload another PDF
                          </Button>
                        )}
                      </div>

                      <div>
                        <p className={styles.analysisLabel}>Skills</p>
                        <div className={styles.skillsWrap}>
                          {skills.map((s, i) => (
                            <Badge key={i} pill className={styles.skillBadge}>
                              <span>{s}</span>
                              <button
                                type="button"
                                aria-label={`Remove ${s}`}
                                onClick={() =>
                                  setSkills((prev) =>
                                    prev.filter((_, idx) => idx !== i)
                                  )
                                }
                                className={styles.removeTagBtn}
                              >
                                <FaTimes size={10} />
                              </button>
                            </Badge>
                          ))}
                        </div>

                        <div className={styles.inlineAddRow}>
                          <Input
                            type="text"
                            placeholder="Add a skill (e.g. Docker)"
                            value={newSkill}
                            onChange={(e) => setNewSkill(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addSkill();
                              }
                            }}
                            className={styles.inlineInput}
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={addSkill}
                            className={styles.inlineAddBtn}
                          >
                            <FaPlus size={11} /> Add
                          </Button>
                        </div>
                      </div>

                      <div>
                        <p className={styles.analysisLabel}>Projects</p>
                        {projects.length > 0 && (
                          <div className={styles.skillsWrap}>
                            {projects.map((p, i) => (
                              <Badge key={i} pill className={styles.projectBadge}>
                                <span>{p}</span>
                                <button
                                  type="button"
                                  aria-label={`Remove ${p}`}
                                  onClick={() =>
                                    setProjects((prev) =>
                                      prev.filter((_, idx) => idx !== i)
                                    )
                                  }
                                  className={styles.removeTagBtn}
                                >
                                  <FaTimes size={10} />
                                </button>
                              </Badge>
                            ))}
                          </div>
                        )}

                        <div className={styles.inlineAddRow}>
                          <Input
                            type="text"
                            placeholder="Add a project title"
                            value={newProject}
                            onChange={(e) => setNewProject(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addProject();
                              }
                            }}
                            className={styles.inlineInput}
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={addProject}
                            className={styles.inlineAddBtn}
                          >
                            <FaPlus size={11} /> Add
                          </Button>
                        </div>
                      </div>

                      {workHighlights.length > 0 && (
                        <div>
                          <p className={styles.analysisLabel}>
                            Experience & Internship Signals AI Will Probe
                          </p>
                          <ul className={styles.highlightList}>
                            {workHighlights.slice(0, 3).map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardBody>
                  </Card>
                )}

                <div className={styles.jdHeaderRow}>
                  {!analysisDone && (
                    <Button
                      type="button"
                      color="link"
                      onClick={() => setShowCustomTags((prev) => !prev)}
                      className={styles.toggleLinkBtn}
                    >
                      {showCustomTags
                        ? "Hide custom skills/projects"
                        : "+ Add custom skills & projects"}
                    </Button>
                  )}

                  <Button
                    type="button"
                    color="link"
                    onClick={() => setShowJdBox((prev) => !prev)}
                    className={styles.toggleLinkBtn}
                  >
                    {showJdBox
                      ? "Hide Job Description (JD)"
                      : "+ Paste Target Job Description (Optional ATS Match)"}
                  </Button>
                </div>

                <Collapse isOpen={showJdBox} className={styles.jdCollapse}>
                  <Card className={styles.jdCard}>
                    <CardBody className={styles.jdCardBody}>
                      <Label for="jdTextarea" className={styles.fieldLabel}>
                        Target Job Description (JD)
                      </Label>
                      <Input
                        id="jdTextarea"
                        type="textarea"
                        rows={3}
                        placeholder="Paste job requirements here to calculate resume match % and tailor interview questions..."
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        className={styles.jdTextarea}
                      />

                      <div className={styles.jdActions}>
                        <Button
                          type="button"
                          size="sm"
                          disabled={
                            checkingJd || jobDescription.trim().length < 20
                          }
                          onClick={handleCheckJdMatch}
                          className={styles.jdMatchBtn}
                        >
                          {checkingJd && <Spinner size="sm" />}
                          {checkingJd ? "Matching..." : "Check Resume-JD Match"}
                        </Button>
                      </div>

                      {jdMatch && (
                        <div className={styles.jdResultBox}>
                          <div className={styles.jdScoreRow}>
                            <span>ATS Match Score</span>
                            <strong>{jdMatch.jdMatchScore}% Fit</strong>
                          </div>
                          <Progress
                            value={jdMatch.jdMatchScore}
                            className={styles.jdProgress}
                          />

                          {jdMatch.matchedSkills.length > 0 && (
                            <div className={styles.jdTagsBlock}>
                              <span className={styles.jdSubLabel}>
                                Matched Skills:
                              </span>
                              <div className={styles.skillsWrap}>
                                {jdMatch.matchedSkills.map((s, idx) => (
                                  <Badge
                                    key={idx}
                                    pill
                                    className={styles.matchedBadge}
                                  >
                                    {s}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {jdMatch.missingSkills.length > 0 && (
                            <div className={styles.jdTagsBlock}>
                              <span className={styles.jdSubLabel}>
                                Missing / Focus Gaps:
                              </span>
                              <div className={styles.skillsWrap}>
                                {jdMatch.missingSkills.map((s, idx) => (
                                  <Badge
                                    key={idx}
                                    pill
                                    className={styles.missingBadge}
                                  >
                                    {s}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </CardBody>
                  </Card>
                </Collapse>

                {!hasEnoughCredits && (
                  <Alert color="warning" className={styles.alertBox}>
                    <span>
                      You need {sessionCost} credits for {questionCount}{" "}
                      questions (Balance: {userData?.credits ?? 0}).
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
                  {loading
                    ? "Generating Tailored Questions..."
                    : `Start ${mode} Interview (${sessionCost} Credits)`}
                </Button>
              </Form>
            </motion.div>
          </Col>
        </Row>
      </div>
    </motion.div>
  );
}
