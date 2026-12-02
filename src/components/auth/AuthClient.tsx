"use client";

import React, { useEffect } from "react";
import { motion } from "motion/react";
import { Badge, Button, Card, CardBody } from "reactstrap";
import { BsRobot } from "react-icons/bs";
import { IoSparkles } from "react-icons/io5";
import { FcGoogle } from "react-icons/fc";
import { signInWithPopup } from "firebase/auth";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { auth, provider } from "@/utils/firebase";
import { googleAuthApi } from "@/api/authApi";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import styles from "./AuthClient.module.css";

interface AuthClientProps {
  isModel?: boolean;
}

export default function AuthClient({ isModel = false }: AuthClientProps) {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const { userData } = useSelector((state: RootState) => state.user);

  useEffect(() => {
    if (userData && !isModel) {
      router.push("/");
    }
  }, [userData, isModel, router]);

  const handleGoogleAuth = async () => {
    try {
      const response = await signInWithPopup(auth, provider);
      const user = response.user;
      const name = user.displayName || "User";
      const email = user.email;

      if (!email) {
        throw new Error("Google account email not available");
      }

      const result = await googleAuthApi({ name, email });
      dispatch(setUserData(result.data));
    } catch (error) {
      console.log(error);
      dispatch(setUserData(null));
    }
  };

  return (
    <div
      className={`${styles.wrapper} ${
        isModel ? styles.wrapperModal : styles.wrapperPage
      }`}
    >
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.05 }}
        className="w-100 d-flex justify-content-center"
      >
        <Card
          className={`${styles.card} ${
            isModel ? styles.cardModal : styles.cardPage
          }`}
        >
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

            <Button
              color="dark"
              onClick={handleGoogleAuth}
              className={styles.googleBtn}
            >
              <FcGoogle size={20} />
              Continue with Google
            </Button>
          </CardBody>
        </Card>
      </motion.div>
    </div>
  );
}
