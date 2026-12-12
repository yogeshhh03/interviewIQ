"use client";

import React, { useEffect, useState } from "react";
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
  Table,
} from "reactstrap";
import { FaArrowLeft, FaCheckCircle, FaReceipt } from "react-icons/fa";
import {
  createOrderApi,
  getPaymentHistoryApi,
  verifyPaymentApi,
} from "@/api/paymentApi";
import AuthModel from "@/components/auth/AuthModel";
import Navbar from "@/components/common/Navbar";
import { PRICING_PLANS } from "@/lib/plans";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch, RootState } from "@/redux/store";
import type {
  IPaymentHistoryItem,
  IPricingPlan,
  PlanId,
} from "@/types/payment";
import styles from "./Pricing.module.css";

export default function PricingPage() {
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const { userData } = useSelector((state: RootState) => state.user);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("basic");
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "danger";
    text: string;
  } | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const [payments, setPayments] = useState<IPaymentHistoryItem[] | null>(null);

  const refreshPayments = async () => {
    try {
      const res = await getPaymentHistoryApi();
      setPayments(res.data);
    } catch {
      setPayments([]);
    }
  };

  useEffect(() => {
    if (!userData) return;
    let active = true;
    getPaymentHistoryApi()
      .then((res) => {
        if (active) setPayments(res.data);
      })
      .catch(() => {
        if (active) setPayments([]);
      });
    return () => {
      active = false;
    };
  }, [userData]);

  const loadingPayments = Boolean(userData) && payments === null;
  const visiblePayments = payments ?? [];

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
            refreshPayments();
          } catch {
            setStatusMessage({
              type: "danger",
              text: "Payment verification failed. Please contact support.",
            });
          }
        },
        theme: {
          color: themeColor || "#7c3aed",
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
    <div className={styles.wrapper}>
      <Navbar />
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
                        isSelected
                          ? styles.planSelected
                          : styles.planDefaultBorder
                      } ${
                        plan.default
                          ? styles.cursorDefault
                          : styles.cursorPointer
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
                          <p className={styles.credits}>
                            {plan.credits} Credits
                          </p>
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

          {userData && (
            <Card className={styles.historyCard}>
              <CardBody className={styles.historyCardBody}>
                <div className={styles.historyHeader}>
                  <h2 className={styles.historyTitle}>
                    <FaReceipt className={styles.historyIcon} />
                    Credit & Payment History
                  </h2>
                  <Badge pill className={styles.balanceBadge}>
                    Current Balance: {userData.credits} Credits
                  </Badge>
                </div>

                {loadingPayments ? (
                  <div className={styles.historyEmpty}>
                    <Spinner size="sm" color="primary" /> Loading transactions...
                  </div>
                ) : visiblePayments.length === 0 ? (
                  <p className={styles.historyEmpty}>
                    No payment orders yet. Your credit purchases will appear here.
                  </p>
                ) : (
                  <div className="table-responsive">
                    <Table hover className={styles.historyTable}>
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Plan</th>
                          <th>Credits</th>
                          <th>Amount</th>
                          <th>Order ID</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visiblePayments.map((tx) => (
                          <tr key={tx._id}>
                            <td>
                              {new Date(tx.createdAt).toLocaleDateString()}
                            </td>
                            <td className="text-capitalize">{tx.planId}</td>
                            <td>+{tx.credits}</td>
                            <td>₹{tx.amount}</td>
                            <td className={styles.orderIdCell}>
                              {tx.razorpayOrderId}
                            </td>
                            <td>
                              <Badge
                                pill
                                color={
                                  tx.status === "paid"
                                    ? "success"
                                    : tx.status === "failed"
                                      ? "danger"
                                      : "warning"
                                }
                              >
                                {tx.status}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                )}
              </CardBody>
            </Card>
          )}
        </Container>
      </div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}
    </div>
  );
}
