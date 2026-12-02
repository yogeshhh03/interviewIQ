"use client";

import React, { useEffect } from "react";
import { useSelector } from "react-redux";
import { Button, Modal, ModalBody } from "reactstrap";
import { FaTimes } from "react-icons/fa";
import type { RootState } from "@/redux/store";
import AuthClient from "@/components/auth/AuthClient";
import styles from "./AuthModel.module.css";

interface AuthModelProps {
  onClose: () => void;
}

export default function AuthModel({ onClose }: AuthModelProps) {
  const { userData } = useSelector((state: RootState) => state.user);

  useEffect(() => {
    if (userData) {
      onClose();
    }
  }, [userData, onClose]);

  return (
    <Modal
      isOpen={true}
      toggle={onClose}
      centered
      fade={false}
      contentClassName={styles.modalContent}
    >
      <ModalBody className={styles.modalBody}>
        <Button onClick={onClose} className={styles.closeBtn}>
          <FaTimes size={18} />
        </Button>
        <AuthClient isModel={true} />
      </ModalBody>
    </Modal>
  );
}
