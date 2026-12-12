"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Alert,
  Badge,
  Button,
  ButtonGroup,
  Card,
  CardBody,
  Input,
  Modal,
  ModalBody,
  ModalFooter,
  ModalHeader,
  Progress,
  Spinner,
} from "reactstrap";
import {
  FaCode,
  FaLightbulb,
  FaMicrophone,
  FaMicrophoneSlash,
  FaVolumeUp,
} from "react-icons/fa";
import { BsArrowRight } from "react-icons/bs";
import {
  finishInterviewApi,
  getQuestionHintApi,
  submitAnswerApi,
} from "@/api/interviewApi";
import Timer from "@/components/common/Timer";
import {
  analyzeSpeechDelivery,
  type SpeechDeliveryMetrics,
} from "@/lib/speechAnalytics";
import type { SpeechRecognitionInstance } from "@/types/global";
import type {
  IInterviewQuestion,
  IInterviewReport,
  IStartInterviewResponse,
} from "@/types/interview";
import styles from "./Step2Interview.module.css";

interface Step2InterviewProps {
  interviewData: IStartInterviewResponse;
  onFinish: (report: IInterviewReport) => void;
}

const DIFFICULTY_COLOR: Record<string, string> = {
  easy: "success",
  medium: "warning",
  hard: "danger",
};

const MAX_HINTS_PER_SESSION = 2;
const CODE_STARTERS: Record<string, string> = {
  javascript: "// Write your JavaScript solution here\nfunction solve(input) {\n  \n}\n",
  typescript: "// Write your TypeScript solution here\nfunction solve(input: unknown): unknown {\n  return input;\n}\n",
  python: "# Write your Python solution here\ndef solve(data):\n    pass\n",
  java: "// Write your Java solution here\nclass Solution {\n    public void solve() {\n        \n    }\n}\n",
  cpp: "// Write your C++ solution here\nvoid solve() {\n    \n}\n",
};

export default function Step2Interview({
  interviewData,
  onFinish,
}: Step2InterviewProps) {
  const {
    interviewId,
    questions: initialQuestions,
    userName,
    mode,
    difficulty: level,
    companyTrack,
    domain,
    pastWeakAreasUsed,
  } = interviewData;
  const [localQuestions, setLocalQuestions] =
    useState<IInterviewQuestion[]>(initialQuestions);

  const startIndex = Math.min(
    Math.max(0, interviewData.currentQuestionIndex ?? 0),
    Math.max(0, initialQuestions.length - 1)
  );
  const isResuming = startIndex > 0;

  const [isIntroPhase, setIsIntroPhase] = useState(!isResuming);
  const [isMicOn, setIsMicOn] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [isAIPlaying, setIsAIPlaying] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(startIndex);
  const [answer, setAnswer] = useState("");
  const [showCodePad, setShowCodePad] = useState(mode === "DSA");
  const [codeLanguage, setCodeLanguage] = useState("javascript");
  const [codeSnippet, setCodeSnippet] = useState(CODE_STARTERS.javascript);
  const [feedback, setFeedback] = useState("");
  const [idealAnswer, setIdealAnswer] = useState("");
  const [deliveryMetrics, setDeliveryMetrics] =
    useState<SpeechDeliveryMetrics | null>(null);
  const [nextAdapted, setNextAdapted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [timeLeft, setTimeLeft] = useState(
    initialQuestions[startIndex]?.timeLimit || 60
  );

  const [allVoices, setAllVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] =
    useState<SpeechSynthesisVoice | null>(null);
  const [voiceGender, setVoiceGender] = useState<"male" | "female">("female");

  const [hintText, setHintText] = useState("");
  const [loadingHint, setLoadingHint] = useState(false);
  const [hintsRemaining, setHintsRemaining] = useState(MAX_HINTS_PER_SESSION);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);
  const [subtitle, setSubtitle] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const currentQuestion = localQuestions[currentIndex];
  const isLastQuestion = currentIndex + 1 >= localQuestions.length;
  const progressValue = localQuestions.length
    ? ((currentIndex + 1) / localQuestions.length) * 100
    : 0;
  const elapsedSeconds = Math.max(
    1,
    (currentQuestion?.timeLimit || 60) - timeLeft
  );
  const liveSpeech = analyzeSpeechDelivery(answer, elapsedSeconds);

  const pickVoiceForGender = useCallback(
    (voices: SpeechSynthesisVoice[], gender: "male" | "female") => {
      if (!voices.length) return null;
      const keywords =
        gender === "female"
          ? ["zira", "samantha", "female", "google us english"]
          : ["david", "mark", "daniel", "male", "google uk english male"];
      const matched = voices.find((v) =>
        keywords.some((kw) => v.name.toLowerCase().includes(kw))
      );
      return matched || voices[0];
    },
    []
  );

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      setAllVoices(voices);
      setSelectedVoice(
        (prev) => prev || pickVoiceForGender(voices, "female")
      );
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, [pickVoiceForGender]);

  const handleSwitchVoiceGender = (gender: "male" | "female") => {
    setVoiceGender(gender);
    const nextVoice = pickVoiceForGender(allVoices, gender);
    if (nextVoice) setSelectedVoice(nextVoice);
  };

  const videoSource =
    voiceGender === "male" ? "/videos/male-ai.mp4" : "/videos/female-ai.mp4";

  const startMic = () => {
    if (recognitionRef.current && !isAIPlaying) {
      try {
        recognitionRef.current.start();
      } catch {
        // Ignore duplicate start calls
      }
    }
  };

  const stopMic = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already stopped
      }
    }
  };

  const toggleMic = () => {
    if (isMicOn) {
      stopMic();
    } else {
      startMic();
    }
    setIsMicOn(!isMicOn);
  };

  const speakText = (text: string) => {
    return new Promise<void>((resolve) => {
      if (!window.speechSynthesis || !selectedVoice) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();

      const humanText = text.replace(/,/g, ", ... ").replace(/\./g, ". ... ");
      const utterance = new SpeechSynthesisUtterance(humanText);

      utterance.voice = selectedVoice;
      utterance.rate = 0.94;
      utterance.pitch = 1.03;
      utterance.volume = 1;

      utterance.onstart = () => {
        setIsAIPlaying(true);
        stopMic();
        videoRef.current?.play().catch(() => {});
      };

      utterance.onend = () => {
        videoRef.current?.pause();
        if (videoRef.current) {
          videoRef.current.currentTime = 0;
        }
        setIsAIPlaying(false);

        if (isMicOn) {
          startMic();
        }
        setTimeout(() => {
          setSubtitle("");
          resolve();
        }, 300);
      };

      setSubtitle(text);
      window.speechSynthesis.speak(utterance);
    });
  };

  useEffect(() => {
    if (!selectedVoice) return;

    const runIntro = async () => {
      if (isIntroPhase) {
        await speakText(
          `Hi ${userName}, it's great to meet you today. I hope you're feeling confident and ready.`
        );
        await speakText(
          "I'll ask you a few questions. Just answer naturally, and take your time. Let's begin."
        );
        setIsIntroPhase(false);
      } else if (currentQuestion) {
        await new Promise((r) => setTimeout(r, 650));

        if (currentIndex === localQuestions.length - 1) {
          await speakText("Alright, this final question might be deeper.");
        }

        await speakText(currentQuestion.question);

        if (isMicOn) {
          startMic();
        }
      }
    };

    runIntro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVoice, isIntroPhase, currentIndex]);

  useEffect(() => {
    if (isIntroPhase || !currentQuestion || feedback) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isIntroPhase, currentIndex, feedback]);

  useEffect(() => {
    if (
      !("webkitSpeechRecognition" in window) ||
      !window.webkitSpeechRecognition
    ) {
      const timeoutId = setTimeout(() => setSpeechSupported(false), 0);
      return () => clearTimeout(timeoutId);
    }

    const recognition = new window.webkitSpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript =
        event.results[event.results.length - 1][0].transcript;
      setAnswer((prev) => `${prev} ${transcript}`);
    };

    recognitionRef.current = recognition;
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current.abort();
      }
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleRequestHint = async () => {
    if (loadingHint || hintsRemaining <= 0 || hintText) return;
    setLoadingHint(true);
    setErrorMsg("");

    try {
      const result = await getQuestionHintApi({
        interviewId,
        questionIndex: currentIndex,
      });
      setHintText(result.data.hint);
      setHintsRemaining((prev) => Math.max(0, prev - 1));
    } catch (err: unknown) {
      const maybeErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(
        maybeErr?.response?.data?.message || "Could not load hint right now."
      );
    } finally {
      setLoadingHint(false);
    }
  };

  const submitAnswer = async (overrideAnswer?: string) => {
    if (isSubmitting || !currentQuestion) return;
    stopMic();
    setIsSubmitting(true);
    setErrorMsg("");

    const finalAnswer =
      typeof overrideAnswer === "string" ? overrideAnswer : answer;
    const isCodeModified =
      showCodePad &&
      codeSnippet.trim() &&
      codeSnippet.trim() !== CODE_STARTERS[codeLanguage]?.trim();

    try {
      const result = await submitAnswerApi({
        interviewId,
        questionIndex: currentIndex,
        answer: finalAnswer,
        codeSnippet: isCodeModified ? codeSnippet : undefined,
        codeLanguage: isCodeModified ? codeLanguage : undefined,
        timeTaken: currentQuestion.timeLimit - timeLeft,
      });

      setFeedback(result.data.feedback);
      setIdealAnswer(result.data.idealAnswer || "");
      setDeliveryMetrics(result.data.delivery || null);

      const updated = result.data.updatedNextQuestion;
      if (updated) {
        setLocalQuestions((prev) =>
          prev.map((q, idx) =>
            idx === updated.index
              ? {
                  ...q,
                  question: updated.question,
                  isFollowUp: true,
                  resumeAnchor: updated.resumeAnchor || q.resumeAnchor,
                  topicTag: updated.topicTag || q.topicTag,
                }
              : q
          )
        );
        setNextAdapted(true);
      }

      speakText(result.data.feedback);
    } catch (err: unknown) {
      const maybeAxiosErr = err as {
        response?: { data?: { message?: string } };
      };
      setErrorMsg(
        maybeAxiosErr?.response?.data?.message ||
          "Failed to submit answer. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitAnswerRef = useRef(submitAnswer);
  useEffect(() => {
    submitAnswerRef.current = submitAnswer;
  });

  useEffect(() => {
    if (isIntroPhase || !currentQuestion) return;

    if (timeLeft === 0 && !isSubmitting && !feedback) {
      const timeoutId = setTimeout(() => {
        submitAnswerRef.current();
      }, 0);
      return () => clearTimeout(timeoutId);
    }
  }, [timeLeft, isIntroPhase, currentQuestion, isSubmitting, feedback]);

  const finishInterview = async () => {
    if (isFinishing) return;
    stopMic();
    setIsMicOn(false);
    setShowEndModal(false);
    setIsFinishing(true);
    setErrorMsg("");

    try {
      const result = await finishInterviewApi({ interviewId });
      onFinish(result.data);
    } catch (err: unknown) {
      const maybeAxiosErr = err as {
        response?: { data?: { message?: string } };
      };
      setErrorMsg(
        maybeAxiosErr?.response?.data?.message ||
          "Failed to finish interview. Please retry."
      );
    } finally {
      setIsFinishing(false);
    }
  };

  const handleNext = async () => {
    if (isLastQuestion) {
      await finishInterview();
      return;
    }

    setAnswer("");
    setCodeSnippet(CODE_STARTERS[codeLanguage] || "");
    setFeedback("");
    setIdealAnswer("");
    setDeliveryMetrics(null);
    setNextAdapted(false);
    setHintText("");
    setErrorMsg("");

    await speakText("Alright, let's move to the next question.");

    const nextIndex = currentIndex + 1;
    setCurrentIndex(nextIndex);
    setTimeLeft(localQuestions[nextIndex]?.timeLimit || 60);
    setTimeout(() => {
      if (isMicOn) startMic();
    }, 500);
  };

  const questionDiff = currentQuestion?.difficulty || "medium";

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.videoSection}>
          <div className={styles.videoCard}>
            <video
              src={videoSource}
              key={videoSource}
              ref={videoRef}
              muted
              playsInline
              preload="auto"
              className={styles.video}
            />
          </div>

          <div className={styles.voiceSwitchRow}>
            <span className={styles.voiceSwitchLabel}>Interviewer Voice</span>
            <ButtonGroup size="sm">
              <Button
                type="button"
                onClick={() => handleSwitchVoiceGender("female")}
                className={`${styles.voiceBtn} ${
                  voiceGender === "female" ? styles.voiceBtnActive : ""
                }`}
              >
                Female
              </Button>
              <Button
                type="button"
                onClick={() => handleSwitchVoiceGender("male")}
                className={`${styles.voiceBtn} ${
                  voiceGender === "male" ? styles.voiceBtnActive : ""
                }`}
              >
                Male
              </Button>
            </ButtonGroup>
          </div>

          {subtitle && (
            <Card className={styles.subtitleCard}>
              <CardBody className={styles.subtitleCardBody}>
                <p className={styles.subtitleText}>{subtitle}</p>
              </CardBody>
            </Card>
          )}

          <Card className={styles.timerCard}>
            <CardBody className={styles.timerCardBody}>
              <div className={styles.statusRow}>
                <span className={styles.statusLabel}>Interview Status</span>
                {isAIPlaying ? (
                  <Badge pill className={styles.aiSpeakingBadge}>
                    AI Speaking
                  </Badge>
                ) : (
                  isMicOn &&
                  speechSupported &&
                  !isIntroPhase && (
                    <Badge pill className={styles.listeningBadge}>
                      <span className={styles.pulseDot} />
                      Mic Active
                    </Badge>
                  )
                )}
              </div>

              <div className={styles.divider} />

              <div className={styles.timerCenter}>
                <Timer
                  timeLeft={timeLeft}
                  totalTime={currentQuestion?.timeLimit || 60}
                />
              </div>

              <div className={styles.divider} />

              <div className={styles.statsGrid}>
                <div className={styles.statItem}>
                  <span className={styles.statNumber}>{currentIndex + 1}</span>
                  <span className={styles.statLabel}>Current Question</span>
                </div>

                <div className={styles.statItem}>
                  <span className={styles.statNumber}>
                    {localQuestions.length}
                  </span>
                  <span className={styles.statLabel}>Total Questions</span>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className={styles.textSection}>
          <div className={styles.headerRow}>
            <div>
              <h2 className={styles.heading}>AI Smart Interview</h2>
              {(mode || level || companyTrack || domain) && (
                <p className={styles.sessionMeta}>
                  {[
                    mode || "Technical",
                    level || "Intermediate",
                    companyTrack,
                    domain && domain !== "General" ? domain : "",
                    pastWeakAreasUsed && pastWeakAreasUsed > 0
                      ? `Re-testing ${pastWeakAreasUsed} weak topic(s)`
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              )}
            </div>
            <div className={styles.badgesRow}>
              <Badge
                pill
                color={DIFFICULTY_COLOR[questionDiff] || "secondary"}
                className={styles.difficultyBadge}
              >
                {questionDiff}
              </Badge>
              <Button
                type="button"
                size="sm"
                outline
                onClick={() => setShowCodePad((prev) => !prev)}
                className={`${styles.endEarlyBtn} ${
                  showCodePad ? styles.codeToggleActive : ""
                }`}
              >
                <FaCode size={12} /> {showCodePad ? "Hide Code Pad" : "Code Pad"}
              </Button>
              <Button
                type="button"
                size="sm"
                outline
                onClick={() => setShowEndModal(true)}
                className={styles.endEarlyBtn}
              >
                End Early
              </Button>
            </div>
          </div>

          <Progress value={progressValue} className={styles.overallProgress} />

          {!isIntroPhase && (
            <Card className={styles.questionCard}>
              <CardBody className={styles.questionCardBody}>
                <div className={styles.questionTopRow}>
                  <div className={styles.questionCountWrap}>
                    <p className={styles.questionCount}>
                      Question {currentIndex + 1} of {localQuestions.length}
                    </p>
                    {currentQuestion?.resumeAnchor && (
                      <Badge pill className={styles.anchorBadge}>
                        {currentQuestion.resumeAnchor}
                      </Badge>
                    )}
                    {currentQuestion?.topicTag && (
                      <Badge pill className={styles.topicBadge}>
                        {currentQuestion.topicTag}
                      </Badge>
                    )}
                    {currentQuestion?.isFollowUp && (
                      <Badge pill className={styles.followUpBadge}>
                        Adaptive Follow-Up
                      </Badge>
                    )}
                  </div>
                  <div className={styles.questionTools}>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => speakText(currentQuestion?.question || "")}
                      className={styles.toolBtn}
                    >
                      <FaVolumeUp size={12} /> Replay
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={
                        loadingHint ||
                        hintsRemaining <= 0 ||
                        Boolean(hintText) ||
                        Boolean(feedback)
                      }
                      onClick={handleRequestHint}
                      className={styles.toolBtn}
                    >
                      {loadingHint ? (
                        <Spinner size="sm" />
                      ) : (
                        <FaLightbulb size={12} />
                      )}
                      Hint ({hintsRemaining})
                    </Button>
                  </div>
                </div>

                <div className={styles.questionText}>
                  {currentQuestion?.question}
                </div>

                {hintText && (
                  <div className={styles.hintBox}>
                    <strong>AI Hint:</strong> {hintText}
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {!speechSupported && (
            <Alert color="info" className={styles.infoAlert}>
              Voice recognition is only supported in Chrome or Edge. You can
              still type your answer below.
            </Alert>
          )}

          <Input
            type="textarea"
            placeholder="Type your answer or approach here, or speak into your microphone (Ctrl + Enter to submit)..."
            onChange={(e) => setAnswer(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter" && !feedback) {
                e.preventDefault();
                submitAnswer();
              }
            }}
            value={answer}
            disabled={Boolean(feedback)}
            className={`${styles.textarea} ${
              showCodePad ? styles.textareaCompact : ""
            }`}
          />

          {showCodePad && (
            <div className={styles.codePadCard}>
              <div className={styles.codePadHeader}>
                <span className={styles.codePadTitle}>
                  <FaCode size={13} /> Live Code Pad
                </span>
                <Input
                  type="select"
                  bsSize="sm"
                  value={codeLanguage}
                  disabled={Boolean(feedback)}
                  onChange={(e) => {
                    const lang = e.target.value;
                    setCodeLanguage(lang);
                    if (
                      !codeSnippet.trim() ||
                      Object.values(CODE_STARTERS).some(
                        (s) => s.trim() === codeSnippet.trim()
                      )
                    ) {
                      setCodeSnippet(CODE_STARTERS[lang] || "");
                    }
                  }}
                  className={styles.codeLangSelect}
                >
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="python">Python</option>
                  <option value="java">Java</option>
                  <option value="cpp">C++</option>
                </Input>
              </div>
              <Input
                type="textarea"
                spellCheck={false}
                value={codeSnippet}
                disabled={Boolean(feedback)}
                onChange={(e) => setCodeSnippet(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Tab") {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const start = el.selectionStart ?? 0;
                    const end = el.selectionEnd ?? 0;
                    const updated =
                      codeSnippet.slice(0, start) +
                      "  " +
                      codeSnippet.slice(end);
                    setCodeSnippet(updated);
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = start + 2;
                    });
                  }
                }}
                className={styles.codeTextarea}
              />
            </div>
          )}

          <div className={styles.wordMeta}>
            <span>
              {liveSpeech.wordCount} words
              {liveSpeech.wordCount > 0 && ` • ${liveSpeech.wpm} WPM`}
              {liveSpeech.fillerCount > 0 &&
                ` • ${liveSpeech.fillerCount} filler(s)`}
            </span>
            <span>Shortcut: Ctrl + Enter to submit</span>
          </div>

          {errorMsg && (
            <Alert color="danger" className={styles.errorAlert}>
              {errorMsg}
            </Alert>
          )}

          {!feedback ? (
            <div className={styles.controlsRow}>
              <Button
                color={isMicOn ? "dark" : "danger"}
                onClick={toggleMic}
                disabled={!speechSupported}
                className={`${styles.micBtn} ${
                  !isMicOn ? styles.micBtnMuted : ""
                }`}
              >
                {isMicOn ? (
                  <FaMicrophone size={20} />
                ) : (
                  <FaMicrophoneSlash size={20} />
                )}
              </Button>

              <Button
                onClick={() => submitAnswer()}
                disabled={isSubmitting}
                className={styles.submitBtn}
              >
                {isSubmitting && <Spinner size="sm" />}
                {isSubmitting ? "Evaluating..." : "Submit Answer"}
              </Button>

              <Button
                type="button"
                outline
                disabled={isSubmitting}
                onClick={() => submitAnswer("")}
                className={styles.skipBtn}
              >
                Skip
              </Button>
            </div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className={styles.feedbackCard}>
                <CardBody className={styles.feedbackCardBody}>
                  {deliveryMetrics && (
                    <div className={styles.deliveryRow}>
                      <Badge pill className={styles.deliveryBadge}>
                        {deliveryMetrics.wpm} WPM • {deliveryMetrics.paceLabel}
                      </Badge>
                      <Badge
                        pill
                        className={
                          deliveryMetrics.fillerCount === 0
                            ? styles.fillerGoodBadge
                            : styles.fillerWarnBadge
                        }
                      >
                        {deliveryMetrics.fillerCount === 0
                          ? "0 Filler Words"
                          : `${deliveryMetrics.fillerCount} Filler(s): ${deliveryMetrics.detectedFillers.join(", ")}`}
                      </Badge>
                      {nextAdapted && (
                        <Badge pill className={styles.followUpBadge}>
                          Next Question Personalized
                        </Badge>
                      )}
                    </div>
                  )}

                  <p className={styles.feedbackText}>{feedback}</p>

                  {idealAnswer && (
                    <div className={styles.idealBox}>
                      <span className={styles.idealLabel}>
                        Ideal Model Answer:
                      </span>
                      <p className={styles.idealText}>{idealAnswer}</p>
                    </div>
                  )}

                  <Button
                    onClick={handleNext}
                    disabled={isFinishing}
                    className={styles.nextBtn}
                  >
                    {isFinishing && <Spinner size="sm" />}
                    {isFinishing
                      ? "Generating Report..."
                      : isLastQuestion
                        ? "Finish & View Report"
                        : "Next Question"}
                    {!isFinishing && <BsArrowRight size={18} />}
                  </Button>
                </CardBody>
              </Card>
            </motion.div>
          )}
        </div>
      </div>

      <Modal isOpen={showEndModal} toggle={() => setShowEndModal(false)} centered>
        <ModalHeader toggle={() => setShowEndModal(false)}>
          End Interview Early?
        </ModalHeader>
        <ModalBody>
          Your answered questions so far are saved. Ending now will calculate
          your report using the answers already submitted.
        </ModalBody>
        <ModalFooter>
          <Button color="secondary" outline onClick={() => setShowEndModal(false)}>
            Continue Interview
          </Button>
          <Button
            color="primary"
            disabled={isFinishing}
            onClick={finishInterview}
          >
            {isFinishing ? "Finishing..." : "Finish & View Report"}
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
