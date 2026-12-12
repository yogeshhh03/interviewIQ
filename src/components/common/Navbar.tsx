"use client";

import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  Badge,
  Button,
  Collapse,
  Dropdown,
  DropdownItem,
  DropdownMenu,
  DropdownToggle,
  Progress,
} from "reactstrap";
import { BsRobot, BsCoin, BsSun, BsMoonStars } from "react-icons/bs";
import { HiOutlineLogout } from "react-icons/hi";
import {
  FaBars,
  FaHistory,
  FaMicrophoneAlt,
  FaTags,
  FaTimes,
  FaUserAstronaut,
} from "react-icons/fa";
import { logoutApi } from "@/api/authApi";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import AuthModel from "@/components/auth/AuthModel";
import styles from "./Navbar.module.css";

const THEME_STORAGE_KEY = "mockinterview-theme";

function applyTheme(theme: "light" | "dark") {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-bs-theme", theme);
}

export default function Navbar() {
  const { userData } = useSelector((state: RootState) => state.user);
  const [showCreditPopup, setShowCreditPopup] = useState(false);
  const [showUserPopup, setShowUserPopup] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      applyTheme(saved);
      const id = setTimeout(() => setTheme(saved), 0);
      return () => clearTimeout(id);
    }
    applyTheme("light");
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    applyTheme(nextTheme);
  };

  const navigateProtected = (path: string) => {
    setMobileOpen(false);
    if (!userData && path !== "/" && path !== "/pricing") {
      setShowAuth(true);
      return;
    }
    router.push(path);
  };

  const handleLogout = async () => {
    try {
      await logoutApi();
      dispatch(setUserData(null));
      setShowCreditPopup(false);
      setShowUserPopup(false);
      setMobileOpen(false);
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

  const credits = userData?.credits ?? 0;
  const standardSessionsLeft = Math.floor(credits / 50);
  const creditProgress = Math.min(100, Math.round((credits / 200) * 100));

  const navLinks = [
    { label: "Home", path: "/" },
    { label: "Interview", path: "/interview" },
    { label: "History", path: "/history" },
    { label: "Pricing", path: "/pricing" },
  ];

  return (
    <div className={styles.wrapper}>
      <motion.div
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className={styles.bar}
      >
        <div className={styles.topRow}>
          <div className={styles.brand} onClick={() => router.push("/")}>
            <div className={styles.logoIcon}>
              <BsRobot size={18} />
            </div>
            <h1 className={styles.brandTitle}>MockInterview AI</h1>
          </div>

          <div className={styles.desktopLinks}>
            {navLinks.map((item) => {
              const isActive =
                item.path === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.path);
              return (
                <Button
                  key={item.path}
                  color="link"
                  onClick={() => navigateProtected(item.path)}
                  className={`${styles.navLinkBtn} ${
                    isActive ? styles.navLinkActive : ""
                  }`}
                >
                  {item.label}
                </Button>
              );
            })}
          </div>

          <div className={styles.actions}>
            <Button
              type="button"
              aria-label="Toggle theme"
              title={
                theme === "light" ? "Switch to dark mode" : "Switch to light mode"
              }
              onClick={toggleTheme}
              className={styles.themeBtn}
            >
              {theme === "light" ? (
                <BsMoonStars size={16} />
              ) : (
                <BsSun size={17} />
              )}
            </Button>

            <Dropdown
              inNavbar
              isOpen={showCreditPopup}
              toggle={toggleCreditsMenu}
              className={styles.dropdownWrap}
            >
              <DropdownToggle
                tag="button"
                type="button"
                className={styles.creditBtn}
              >
                <BsCoin size={18} className={styles.coinIcon} />
                <span>{credits}</span>
              </DropdownToggle>

              <DropdownMenu end className={styles.creditMenu}>
                <div className={styles.creditHeader}>
                  <span className={styles.creditTitle}>Available Credits</span>
                  <Badge pill className={styles.creditBadge}>
                    {credits}
                  </Badge>
                </div>
                <Progress value={creditProgress} className={styles.creditBar} />
                <p className={styles.creditPopupText}>
                  {standardSessionsLeft > 0
                    ? `Enough for ~${standardSessionsLeft} standard (5-Q) sessions. Quick 3-Q sessions start at 30 credits.`
                    : "Low credits. Quick sessions start at 30 credits and standard sessions use 50."}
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

            <Dropdown
              inNavbar
              isOpen={showUserPopup}
              toggle={toggleUserMenu}
              className={styles.dropdownWrap}
            >
              <DropdownToggle
                tag="button"
                type="button"
                className={styles.avatarBtn}
              >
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
                  onClick={() => {
                    setShowUserPopup(false);
                    router.push("/interview");
                  }}
                  className={styles.menuItemBtn}
                >
                  <FaMicrophoneAlt size={14} />
                  Start Interview
                </DropdownItem>
                <DropdownItem
                  onClick={() => {
                    setShowUserPopup(false);
                    router.push("/history");
                  }}
                  className={styles.menuItemBtn}
                >
                  <FaHistory size={14} />
                  Interview History
                </DropdownItem>
                <DropdownItem
                  onClick={() => {
                    setShowUserPopup(false);
                    router.push("/pricing");
                  }}
                  className={styles.menuItemBtn}
                >
                  <FaTags size={14} />
                  Pricing & Payments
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

            <Button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen((prev) => !prev)}
              className={styles.mobileToggleBtn}
            >
              {mobileOpen ? <FaTimes size={16} /> : <FaBars size={16} />}
            </Button>
          </div>
        </div>

        <Collapse isOpen={mobileOpen} className={styles.mobileCollapse}>
          <div className={styles.mobileNavList}>
            {navLinks.map((item) => {
              const isActive =
                item.path === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.path);
              return (
                <Button
                  key={item.path}
                  color="link"
                  onClick={() => navigateProtected(item.path)}
                  className={`${styles.mobileLinkBtn} ${
                    isActive ? styles.mobileLinkActive : ""
                  }`}
                >
                  {item.label}
                </Button>
              );
            })}
            {!userData && (
              <Button
                color="dark"
                onClick={() => {
                  setMobileOpen(false);
                  setShowAuth(true);
                }}
                className={styles.mobileSignInBtn}
              >
                Sign in with Google
              </Button>
            )}
          </div>
        </Collapse>
      </motion.div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}
