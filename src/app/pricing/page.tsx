"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { motion } from "motion/react";
import { Badge, Button, Card, Spinner } from "reactstrap";
import { FaArrowLeft, FaCheckCircle } from "react-icons/fa";
import { createOrderApi, verifyPaymentApi } from "@/api/paymentApi";
import { PRICING_PLANS } from "@/lib/plans";
import { setUserData } from "@/redux/userSlice";
import type { AppDispatch } from "@/redux/store";
import type { IPricingPlan, PlanId } from "@/types/payment";
import styles from "./Pricing.module.css";

export default function PricingPage() {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("free");
  const [loadingPlan, setLoadingPlan] = useState<PlanId | null>(null);
  const dispatch = useDispatch<AppDispatch>();

  const handlePayment = async (plan: IPricingPlan) => {
    try {
      setLoadingPlan(plan.id);
      const result = await createOrderApi({ planId: plan.id });

      if (!window.Razorpay) {
        alert("Payment SDK is still loading. Please try again.");
        setLoadingPlan(null);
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
          const verifypay = await verifyPaymentApi(response);
          dispatch(setUserData(verifypay.data.user));
          alert("Payment Successful 🎉 Credits Added!");
          router.push("/");
        },
        theme: {
          color: themeColor,
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (error) {
      console.log(error);
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className={styles.page}>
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

      <div className={styles.grid}>
        {PRICING_PLANS.map((plan) => {
          const isSelected = selectedPlan === plan.id;

          return (
            <motion.div
              key={plan.id}
              whileHover={!plan.default ? { scale: 1.03 } : undefined}
              onClick={() => !plan.default && setSelectedPlan(plan.id)}
            >
              <Card
                className={`${styles.planCard} ${
                  isSelected ? styles.planSelected : styles.planDefaultBorder
                } ${
                  plan.default ? styles.cursorDefault : styles.cursorPointer
                }`}
              >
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
                      <span className={styles.featureText}>{feature}</span>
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
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
