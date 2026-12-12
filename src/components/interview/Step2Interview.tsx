"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Input,
  Progress,
  Spinner,
} from "reactstrap";
import { FaMicrophone, FaMicrophoneSlash } from "react-icons/fa";
import { BsArrowRight } from "react-icons/bs";
import { finishInterviewApi, submitAnswerApi } from "@/api/interviewApi";
import Timer from "@/components/common/Timer";
import type { SpeechRecognitionInstance } from "@/types/global";
import type {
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

export default function Step2Interview({
  interviewData,
  onFinish,
}: Step2InterviewProps) {
  const { interviewId, questions, userName } = interviewData;
  const [isIntroPhase, setIsIntroPhase] = useState(true);

  const [isMicOn, setIsMicOn] = useState(true);
  const [speechSupported, setSpeechSupported] = useState(true);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [isAIPlaying, setIsAIPlaying] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);
  const [selectedVoice, setSelectedVoice] =
    useState<SpeechSynthesisVoice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [voiceGender, setVoiceGender] = useState<"male" | "female">("female");
  const [subtitle, setSubtitle] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex + 1 >= questions.length;
  const progressValue = questions.length
    ? ((currentIndex + 1) / questions.length) * 100
    : 0;

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;

      const femaleVoice = voices.find(
        (v) =>
          v.name.toLowerCase().includes("zira") ||
          v.name.toLowerCase().includes("samantha") ||
          v.name.toLowerCase().includes("female")
      );

      if (femaleVoice) {
        setSelectedVoice(femaleVoice);
        setVoiceGender("female");
        return;
      }

      const maleVoice = voices.find(
        (v) =>
          v.name.toLowerCase().includes("david") ||
          v.name.toLowerCase().includes("mark") ||
          v.name.toLowerCase().includes("male")
      );

      if (maleVoice) {
        setSelectedVoice(maleVoice);
        setVoiceGender("male");
        return;
      }

      setSelectedVoice(voices[0]);
      setVoiceGender("female");
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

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
      recognitionRef.current.stop();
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
      utterance.rate = 0.92;
      utterance.pitch = 1.05;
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
        await new Promise((r) => setTimeout(r, 800));

        if (currentIndex === questions.length - 1) {
          await speakText("Alright, this one might be a bit more challenging.");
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
    if (isIntroPhase || !currentQuestion) return;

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
  }, [isIntroPhase, currentIndex]);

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

  const submitAnswer = async () => {
    if (isSubmitting || !currentQuestion) return;
    stopMic();
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      const result = await submitAnswerApi({
        interviewId,
        questionIndex: currentIndex,
        answer,
        timeTaken: currentQuestion.timeLimit - timeLeft,
      });

      setFeedback(result.data.feedback);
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

  const finishInterview = async () => {
    if (isFinishing) return;
    stopMic();
    setIsMicOn(false);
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
    setFeedback("");
    setErrorMsg("");

    await speakText("Alright, let's move to the next question.");

    const nextIndex = currentIndex + 1;
    setCurrentIndex(nextIndex);
    setTimeLeft(questions[nextIndex]?.timeLimit || 60);
    setTimeout(() => {
      if (isMicOn) startMic();
    }, 500);
  };

  useEffect(() => {
    if (isIntroPhase || !currentQuestion) return;

    if (timeLeft === 0 && !isSubmitting && !feedback) {
      const timeoutId = setTimeout(() => {
        submitAnswerRef.current();
      }, 0);
      return () => clearTimeout(timeoutId);
    }
  }, [timeLeft, isIntroPhase, currentQuestion, isSubmitting, feedback]);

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

  const difficulty = currentQuestion?.difficulty || "medium";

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
                  <span className={styles.statNumber}>{questions.length}</span>
                  <span className={styles.statLabel}>Total Questions</span>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className={styles.textSection}>
          <div className={styles.headerRow}>
            <h2 className={styles.heading}>AI Smart Interview</h2>
            <div className={styles.badgesRow}>
              <Badge
                pill
                color={DIFFICULTY_COLOR[difficulty] || "secondary"}
                className={styles.difficultyBadge}
              >
                {difficulty}
              </Badge>
            </div>
          </div>

          <Progress value={progressValue} className={styles.overallProgress} />

          {!isIntroPhase && (
            <Card className={styles.questionCard}>
              <CardBody className={styles.questionCardBody}>
                <p className={styles.questionCount}>
                  Question {currentIndex + 1} of {questions.length}
                </p>

                <div className={styles.questionText}>
                  {currentQuestion?.question}
                </div>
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
            placeholder="Type your answer here or speak into your microphone..."
            onChange={(e) => setAnswer(e.target.value)}
            value={answer}
            className={styles.textarea}
          />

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
                onClick={submitAnswer}
                disabled={isSubmitting}
                className={styles.submitBtn}
              >
                {isSubmitting && <Spinner size="sm" />}
                {isSubmitting ? "Submitting..." : "Submit Answer"}
              </Button>
            </div>
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className={styles.feedbackCard}>
                <CardBody className={styles.feedbackCardBody}>
                  <p className={styles.feedbackText}>{feedback}</p>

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
    </div>
  );
}
