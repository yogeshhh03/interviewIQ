"use client";

import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Badge,
  Button,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
} from "reactstrap";
import { BsRobot, BsCoin } from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import { FaHistory, FaMicrophoneAlt, FaUserAstronaut } from "react-icons/fa";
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

  const toggleCreditsMenu = () => {
    if (!userData) {
      setShowAuth(true);
      return;
    }
    setShowCreditPopup((prev) => !prev);
    setShowUserPopup(false);
  };

  const toggleUserMenu = () => {
    if (!userData) {
      setShowAuth(true);
      return;
    }
    setShowUserPopup((prev) => !prev);
    setShowCreditPopup(false);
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
          {userData && (
            <>
              <Button
                color="link"
                onClick={() => router.push("/interview")}
                className={styles.navLinkBtn}
              >
                Interview
              </Button>
              <Button
                color="link"
                onClick={() => router.push("/pricing")}
                className={styles.navLinkBtn}
              >
                Pricing
              </Button>
            </>
          )}

          <Dropdown isOpen={showCreditPopup} toggle={toggleCreditsMenu}>
            <DropdownToggle tag="button" className={styles.creditBtn}>
              <BsCoin size={20} />
              <span>{userData?.credits ?? 0}</span>
            </DropdownToggle>

            <DropdownMenu end className={styles.creditMenu}>
              <div className={styles.creditHeader}>
                <span className={styles.creditTitle}>Available Credits</span>
                <Badge pill className={styles.creditBadge}>
                  {userData?.credits ?? 0}
                </Badge>
              </div>
              <p className={styles.creditPopupText}>
                Each interview uses 50 credits. Need more to keep practicing?
              </p>
              <Button
                color="dark"
                onClick={() => {
                  setShowCreditPopup(false);
                  router.push("/pricing");
                }}
                className={styles.buyBtn}
              >
                Buy more credits
              </Button>
            </DropdownMenu>
          </Dropdown>

          <Dropdown isOpen={showUserPopup} toggle={toggleUserMenu}>
            <DropdownToggle tag="button" className={styles.avatarBtn}>
              {userData ? (
                userData.name.slice(0, 1).toUpperCase()
              ) : (
                <FaUserAstronaut size={16} />
              )}
            </DropdownToggle>

            <DropdownMenu end className={styles.userMenu}>
              <div className={styles.userMeta}>
                <div className={styles.userName}>{userData?.name}</div>
                <div className={styles.userEmail}>{userData?.email}</div>
              </div>
              <DropdownItem divider />
              <DropdownItem
                onClick={() => router.push("/interview")}
                className={styles.menuItemBtn}
              >
                <FaMicrophoneAlt size={14} />
                Start Interview
              </DropdownItem>
              <DropdownItem
                onClick={() => router.push("/history")}
                className={styles.menuItemBtn}
              >
                <FaHistory size={14} />
                Interview History
              </DropdownItem>
              <DropdownItem divider />
              <DropdownItem
                onClick={handleLogout}
                className={`${styles.menuItemBtn} ${styles.logoutItem}`}
              >
                <HiOutlineLogout size={16} />
                Logout
              </DropdownItem>
            </DropdownMenu>
          </Dropdown>
        </div>
      </motion.div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}
