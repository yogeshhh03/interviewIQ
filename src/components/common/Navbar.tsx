"use client";

import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Button, Card } from "reactstrap";
import { BsRobot, BsCoin } from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import { FaUserAstronaut } from "react-icons/fa";
import { logoutApi } from "@/api/authApi";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import AuthModel from "@/components/auth/AuthModel";
import styles from "./Navbar.module.css";

export default function Navbar() {
  const { userData } = useSelector((state: RootState) => state.user);
  const [showCreditPopup, setShowCreditPopup] = useState(false);
  const [showUserPopup, setShowUserPopup] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();

  const handleLogout = async () => {
    try {
      await logoutApi();
      dispatch(setUserData(null));
      setShowCreditPopup(false);
      setShowUserPopup(false);
      router.push("/");
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <div className={styles.wrapper}>
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={styles.bar}
      >
        <div className={styles.brand} onClick={() => router.push("/")}>
          <div className={styles.logoIcon}>
            <BsRobot size={18} />
          </div>
          <h1 className={styles.brandTitle}>MockInterview AI</h1>
        </div>

        <div className={styles.actions}>
          <div className={styles.menuItem}>
            <Button
              color="light"
              onClick={() => {
                if (!userData) {
                  setShowAuth(true);
                  return;
                }
                setShowCreditPopup(!showCreditPopup);
                setShowUserPopup(false);
              }}
              className={styles.creditBtn}
            >
              <BsCoin size={20} />
              {userData?.credits || 0}
            </Button>

            {showCreditPopup && (
              <Card className={styles.creditPopup}>
                <p className={styles.creditPopupText}>
                  Need more credits to continue interviews?
                </p>
                <Button
                  color="dark"
                  onClick={() => router.push("/pricing")}
                  className={styles.buyBtn}
                >
                  Buy more credits
                </Button>
              </Card>
            )}
          </div>

          <div className={styles.menuItem}>
            <Button
              color="dark"
              onClick={() => {
                if (!userData) {
                  setShowAuth(true);
                  return;
                }
                setShowUserPopup(!showUserPopup);
                setShowCreditPopup(false);
              }}
              className={styles.avatarBtn}
            >
              {userData ? (
                userData.name.slice(0, 1).toUpperCase()
              ) : (
                <FaUserAstronaut size={16} />
              )}
            </Button>

            {showUserPopup && (
              <Card className={styles.userPopup}>
                <p className={styles.userName}>{userData?.name}</p>

                <Button
                  color="link"
                  onClick={() => router.push("/history")}
                  className={styles.historyBtn}
                >
                  InterView History
                </Button>
                <Button
                  color="link"
                  onClick={handleLogout}
                  className={styles.logoutBtn}
                >
                  <HiOutlineLogout size={16} />
                  Logout
                </Button>
              </Card>
            )}
          </div>
        </div>
      </motion.div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}
