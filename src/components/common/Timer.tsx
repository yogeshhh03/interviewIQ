"use client";

import React from "react";
import { CircularProgressbar } from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import styles from "./Timer.module.css";

interface TimerProps {
  timeLeft: number;
  totalTime: number;
}

export default function Timer({ timeLeft, totalTime }: TimerProps) {
  const safeTotal = totalTime > 0 ? totalTime : 60;
  const percentage = (timeLeft / safeTotal) * 100;

  return (
    <div className={styles.timerBox}>
      <CircularProgressbar value={percentage} text={`${timeLeft}s`} />
    </div>
  );
}
