import React from "react";
import { Card, CardBody } from "reactstrap";
import { BsRobot } from "react-icons/bs";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <div className={styles.wrapper}>
      <Card className={styles.card}>
        <CardBody className={styles.cardBody}>
          <div className={styles.brand}>
            <div className={styles.logoIcon}>
              <BsRobot size={16} />
            </div>
            <h2 className={styles.brandTitle}>MockInterview AI</h2>
          </div>
          <p className={styles.description}>
            AI-powered interview preparation platform designed to improve
            communication skills, technical depth and professional confidence.
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
