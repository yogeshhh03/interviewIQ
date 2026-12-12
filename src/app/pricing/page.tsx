"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { motion } from "motion/react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Col,
  Container,
  Row,
  Spinner,
} from "reactstrap";
import { FaArrowLeft, FaCheckCircle } from "react-icons/fa";
import { createOrderApi, verifyPaymentApi } from "@/api/paymentApi";
import AuthModel from "@/components/auth/AuthModel";
import { PRICING_PLANS } from "@/lib/plans";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import type { IPricingPlan, PlanId } from "@/types/payment";
import styles from "./Pricing.module.css";

export default function PricingPage() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { userData } = useSelector((state: RootState) => state.user);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("free");
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "danger";
    text: string;
  } | null>(null);
  const [showAuth, setShowAuth] = useState(false);

  const handlePayment = async (plan: IPricingPlan) => {
    if (!userData) {
      setShowAuth(true);
      return;
    }

    try {
      setLoadingPlan(plan.id);
      setStatusMessage(null);
      const result = await createOrderApi({ planId: plan.id });

      if (!window.Razorpay) {
        setStatusMessage({
          type: "danger",
          text: "Payment SDK is still loading. Please wait a moment and try again.",
        });
        return;
      }

      const themeColor = getComputedStyle(document.documentElement)
        .getPropertyValue("--accent-secondary")
        .trim();

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: result.data.amount,
        currency: "INR",
        name: "MockInterview AI",
        description: `${plan.name} - ${plan.credits} Credits`,
        order_id: result.data.id,
        handler: async function (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) {
          try {
            const verifypay = await verifyPaymentApi(response);
            dispatch(setUserData(verifypay.data.user));
            setStatusMessage({
              type: "success",
              text: `Payment successful! ${plan.credits} credits added to your account.`,
            });
          } catch {
            setStatusMessage({
              type: "danger",
              text: "Payment verification failed. Please contact support.",
            });
          }
        },
        theme: {
          color: themeColor,
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: unknown) {
      const maybeErr = err as { response?: { data?: { message?: string } } };
      setStatusMessage({
        type: "danger",
        text:
          maybeErr?.response?.data?.message ||
          "Unable to start payment. Please try again.",
      });
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className={styles.page}>
      <Container className={styles.container}>
        <div className={styles.header}>
          <Button
            color="light"
            onClick={() => router.push("/")}
            className={styles.backBtn}
          >
            <FaArrowLeft className={styles.backIcon} />
          </Button>

          <div className={styles.headerText}>
            <h1 className={styles.title}>Choose Your Plan</h1>
            <p className={styles.subtitle}>
              Flexible pricing to match your interview preparation goals.
            </p>
          </div>
        </div>

        {statusMessage && (
          <Alert color={statusMessage.type} className={styles.statusAlert}>
            {statusMessage.text}
          </Alert>
        )}

        <Row className="g-4">
          {PRICING_PLANS.map((plan) => {
            const isSelected = selectedPlan === plan.id;

            return (
              <Col md={6} lg={4} key={plan.id}>
                <motion.div
                  whileHover={!plan.default ? { scale: 1.03 } : undefined}
                  onClick={() => !plan.default && setSelectedPlan(plan.id)}
                  className={styles.motionWrap}
                >
                  <Card
                    className={`${styles.planCard} ${
                      isSelected ? styles.planSelected : styles.planDefaultBorder
                    } ${
                      plan.default ? styles.cursorDefault : styles.cursorPointer
                    }`}
                  >
                    <CardBody className={styles.planCardBody}>
                      {plan.badge && (
                        <Badge pill className={styles.badge}>
                          {plan.badge}
                        </Badge>
                      )}

                      {plan.default && (
                        <Badge pill className={styles.defaultTag}>
                          Default
                        </Badge>
                      )}

                      <h3 className={styles.planName}>{plan.name}</h3>

                      <div className={styles.priceWrap}>
                        <span className={styles.price}>{plan.price}</span>
                        <p className={styles.credits}>{plan.credits} Credits</p>
                      </div>

                      <p className={styles.description}>{plan.description}</p>

                      <div className={styles.features}>
                        {plan.features.map((feature, i) => (
                          <div key={i} className={styles.featureItem}>
                            <FaCheckCircle className={styles.featureIcon} />
                            <span className={styles.featureText}>
                              {feature}
                            </span>
                          </div>
                        ))}
                      </div>

                      {!plan.default && (
                        <Button
                          disabled={loadingPlan === plan.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isSelected) {
                              setSelectedPlan(plan.id);
                            } else {
                              handlePayment(plan);
                            }
                          }}
                          className={`${styles.actionBtn} ${
                            isSelected
                              ? styles.actionBtnSelected
                              : styles.actionBtnUnselected
                          }`}
                        >
                          {loadingPlan === plan.id && <Spinner size="sm" />}
                          {loadingPlan === plan.id
                            ? "Processing..."
                            : isSelected
                              ? "Proceed to Pay"
                              : "Select Plan"}
                        </Button>
                      )}
                    </CardBody>
                  </Card>
                </motion.div>
              </Col>
            );
          })}
        </Row>
      </Container>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}
