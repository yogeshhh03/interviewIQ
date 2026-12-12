"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Alert, Badge, Button, Card, CardBody, Spinner } from "reactstrap";
import { BsRobot } from "react-icons/bs";
import { IoSparkles } from "react-icons/io5";
import { FcGoogle } from "react-icons/fc";
import { FaTimes } from "react-icons/fa";
import { signInWithPopup } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { getFirebaseAuth } from "@/utils/firebase";
import { googleAuthApi } from "@/api/authApi";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import styles from "./AuthClient.module.css";

interface AuthClientProps {
  isModel?: boolean;
  onClose?: () => void;
}

export default function AuthClient({
  isModel = false,
  onClose,
}: AuthClientProps) {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { userData } = useSelector((state: RootState) => state.user);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (userData && !isModel) {
      router.push("/");
    }
  }, [userData, isModel, router]);

  const handleGoogleAuth = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMsg("");

    try {
      const { auth, provider } = getFirebaseAuth();
      const response = await signInWithPopup(auth, provider);
      const user = response.user;
      const email = user.email || user.providerData?.[0]?.email || "";
      const name = user.displayName || email.split("@")[0] || "User";

      if (!email) {
        throw new Error("Google account email not available");
      }

      const result = await googleAuthApi({ name, email });
      dispatch(setUserData(result.data));
    } catch (error: unknown) {
      console.error("Google sign-in failed:", error);
      dispatch(setUserData(null));

      const err = error as {
        code?: string;
        message?: string;
        response?: { data?: { message?: string } };
      };
      const friendlyMessage =
        err?.response?.data?.message ||
        err?.code ||
        err?.message ||
        "Google sign-in failed. Please try again.";
      setErrorMsg(friendlyMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className={`${styles.wrapper} ${
        isModel ? styles.wrapperModal : styles.wrapperPage
      }`}
    >
      <motion.div
        initial={{ opacity: 0, y: -16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className={styles.motionContainer}
      >
        <Card
          className={`${styles.card} ${
            isModel ? styles.cardModal : styles.cardPage
          }`}
        >
          {isModel && onClose && (
            <Button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className={styles.closeBtn}
            >
              <FaTimes size={15} />
            </Button>
          )}
          <CardBody className={styles.cardBody}>
            <div className={styles.brand}>
              <div className={styles.logoIcon}>
                <BsRobot size={18} />
              </div>
              <h2 className={styles.brandTitle}>MockInterview AI</h2>
            </div>

            <h1 className={styles.heading}>
              Continue with
              <Badge pill className={styles.highlightBadge}>
                <IoSparkles size={16} />
                AI Smart Interview
              </Badge>
            </h1>

            <p className={styles.subtitle}>
              Sign in to start AI-powered mock interviews, track your progress,
              and unlock detailed performance insights.
            </p>

            {errorMsg && (
              <Alert color="danger" className={styles.errorAlert}>
                {errorMsg}
              </Alert>
            )}

            <Button
              color="dark"
              disabled={loading}
              onClick={handleGoogleAuth}
              className={styles.googleBtn}
            >
              {loading ? <Spinner size="sm" /> : <FcGoogle size={20} />}
              {loading ? "Signing in..." : "Continue with Google"}
            </Button>
          </CardBody>
        </Card>
      </motion.div>
    </div>
  );
}
