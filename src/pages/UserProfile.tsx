
import {
  useEffect,
  useState,
} from "react";

import { supabase } from "../lib/supabase";

import {
  changePassword,
  updateProfile,
} from "../services/authService";

import UserDetails from "../components/UserDetails";

import {
  getCurrentPlan,
  type SubscriptionPlan,
} from "../services/subscriptionService";

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    email?: string;
  };
  handler: (response: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayCheckoutInstance {
  open: () => void;
}

interface RazorpayWindow extends Window {
  Razorpay?: new (
    options: RazorpayCheckoutOptions
  ) => RazorpayCheckoutInstance;
}

const INDIAN_STATES_AND_UTS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
];

export default function UserProfile() {
  const [firstName, setFirstName] =
    useState("");

  const [lastName, setLastName] =
    useState("");

  const [phone, setPhone] =
    useState("");

  const [state, setState] =
    useState("");

  const [city, setCity] =
    useState("");

  const [email, setEmail] =
    useState("");

  const [currentPassword, setCurrentPassword] =
    useState("");

  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [savingProfile, setSavingProfile] =
    useState(false);

  const [changingPassword, setChangingPassword] =
    useState(false);

  const [subscriptionPlan, setSubscriptionPlan] =
    useState<SubscriptionPlan>("free");

  const [loadingSubscriptionPlan, setLoadingSubscriptionPlan] =
    useState(true);

  const [creatingPremiumOrder, setCreatingPremiumOrder] =
    useState(false);

  const [verifyingPremiumPayment, setVerifyingPremiumPayment] =
    useState(false);

  const [showPaymentGatewayChoice, setShowPaymentGatewayChoice] =
    useState(false);

  const [showLogoutConfirm, setShowLogoutConfirm] =
    useState(false);

  useEffect(() => {
    void loadProfile();
  }, []);

  useEffect(() => {
    void loadSubscriptionPlan();
  }, []);


  // Verify PhonePe's return order with the backend before enabling Premium.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const merchantOrderId = params.get("merchantOrderId");
    if (!merchantOrderId) return;
    params.delete("merchantOrderId");
    const cleanQuery = params.toString();
    window.history.replaceState(
      {},
      document.title,
      `${window.location.pathname}${cleanQuery ? `?${cleanQuery}` : ""}${window.location.hash}`
    );
    void handleVerifyPhonePePayment(merchantOrderId);
  }, []);

  async function loadSubscriptionPlan() {
    setLoadingSubscriptionPlan(true);

    try {
      const plan = await getCurrentPlan();
      setSubscriptionPlan(plan);
    } catch (error) {
      console.error(
        "Failed to load subscription plan:",
        error
      );
      setSubscriptionPlan("free");
    } finally {
      setLoadingSubscriptionPlan(false);
    }
  }

  async function loadProfile() {
    try {
      const {
        data: { user },
        error,
      } =
        await supabase.auth.getUser();

      if (error) throw error;

      if (!user) {
        throw new Error(
          "User not authenticated."
        );
      }

      setFirstName(
        user.user_metadata
          ?.first_name || ""
      );

      setLastName(
        user.user_metadata
          ?.last_name || ""
      );

      setPhone(
        user.user_metadata
          ?.phone || ""
      );

      setState(
        user.user_metadata
          ?.state || ""
      );

      setCity(
        user.user_metadata
          ?.city || ""
      );

      setEmail(
        user.email || ""
      );
    } catch (error) {
      console.error(
        "Failed to load profile:",
        error
      );

      alert(
        "Failed to load profile."
      );
    }
  }

  async function handleSaveProfile() {
    if (!firstName.trim()) {
      alert(
        "First name is required."
      );
      return;
    }

    if (!lastName.trim()) {
      alert(
        "Last name is required."
      );
      return;
    }

    if (!phone.trim()) {
      alert(
        "Phone number is required."
      );
      return;
    }

    if (!state.trim()) {
      alert(
        "Please select your state."
      );
      return;
    }

    if (!city.trim()) {
      alert(
        "Please enter your city."
      );
      return;
    }

    try {
      setSavingProfile(true);

      await updateProfile(
        firstName.trim(),
        lastName.trim(),
        phone.trim(),
        state.trim(),
        city.trim()
      );

      alert(
        "Profile updated successfully."
      );
    } catch (error: any) {
      console.error(
        "Profile update error:",
        error
      );

      alert(
        error?.message ||
          "Failed to update profile."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword() {
    if (!currentPassword) {
      alert(
        "Please enter your current password."
      );
      return;
    }

    if (!newPassword) {
      alert(
        "Please enter a new password."
      );
      return;
    }

    if (newPassword.length < 8) {
      alert(
        "New password must be at least 8 characters."
      );
      return;
    }

    if (
      newPassword ===
      currentPassword
    ) {
      alert(
        "Your new password must be different from your current password."
      );
      return;
    }

    if (
      newPassword !==
      confirmPassword
    ) {
      alert(
        "New passwords do not match."
      );
      return;
    }

    try {
      setChangingPassword(true);

      await changePassword(
        currentPassword,
        newPassword
      );

      alert(
        "Password changed successfully."
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error(
        "Password change error:",
        error
      );

      if (
        error?.code ===
        "password_reused"
      ) {
        alert(
          "This password has been used before. Please choose a different password."
        );
      } else if (
        error?.code ===
        "invalid_current_password"
      ) {
        alert(
          "The current password is incorrect."
        );
      } else {
        alert(
          error?.message ||
            "Failed to change password."
        );
      }
    } finally {
      setChangingPassword(false);
    }
  }

  async function loadRazorpayCheckout() {
    const razorpayWindow =
      window as RazorpayWindow;

    if (razorpayWindow.Razorpay) {
      return razorpayWindow.Razorpay;
    }

    const existingScript =
      document.querySelector<HTMLScriptElement>(
        'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
      );

    if (existingScript) {
      await new Promise<void>((resolve, reject) => {
        if (
          (window as RazorpayWindow).Razorpay
        ) {
          resolve();
          return;
        }

        existingScript.addEventListener(
          "load",
          () => resolve(),
          { once: true }
        );

        existingScript.addEventListener(
          "error",
          () =>
            reject(
              new Error(
                "Unable to load Razorpay Checkout."
              )
            ),
          { once: true }
        );
      });
    } else {
      await new Promise<void>((resolve, reject) => {
        const script =
          document.createElement("script");

        script.src =
          "https://checkout.razorpay.com/v1/checkout.js";

        script.async = true;

        script.onload = () =>
          resolve();

        script.onerror = () =>
          reject(
            new Error(
              "Unable to load Razorpay Checkout."
            )
          );

        document.body.appendChild(
          script
        );
      });
    }

    const loadedRazorpay =
      (window as RazorpayWindow).Razorpay;

    if (!loadedRazorpay) {
      throw new Error(
        "Razorpay Checkout loaded, but the Razorpay object is unavailable."
      );
    }

    return loadedRazorpay;
  }

  async function handleCreatePhonePePayment() {
    if (creatingPremiumOrder || verifyingPremiumPayment) return;
    if (subscriptionPlan === "premium" || subscriptionPlan === "premium_plus") {
      alert("This account already has an active Premium plan.");
      return;
    }
    setCreatingPremiumOrder(true);
    try {
      const { data, error } = await supabase.functions.invoke("phonepe-create-payment", { body: {} });
      if (error) {
        console.error("PhonePe create payment function error:", error);
        throw new Error(error.message || "Unable to start PhonePe payment.");
      }
      if (!data?.success || !data?.checkoutUrl || !data?.merchantOrderId) {
        throw new Error(data?.error || "PhonePe checkout was not created.");
      }
      const checkoutUrl = new URL(data.checkoutUrl);
      const returnUrl = new URL("https://evtoolkit.rockytales.workers.dev/payment-result");
      returnUrl.searchParams.set("merchantOrderId", String(data.merchantOrderId));
      checkoutUrl.searchParams.set("redirectUrl", returnUrl.toString());
      window.location.assign(checkoutUrl.toString());
    } catch (error) {
      console.error("PhonePe payment start error:", error);
      alert(error instanceof Error ? error.message : "Unable to start PhonePe payment.");
    } finally {
      setCreatingPremiumOrder(false);
    }
  }

  async function handleVerifyPhonePePayment(merchantOrderId: string) {
    if (verifyingPremiumPayment) return;
    setVerifyingPremiumPayment(true);
    try {
      const { data, error } = await supabase.functions.invoke("phonepe-verify-payment", {
        body: { merchantOrderId },
      });
      if (error) {
        console.error("PhonePe verification function error:", error);
        throw new Error(error.message || "PhonePe payment verification failed.");
      }
      if (!data?.success || !data?.verified || data?.plan !== "premium") {
        if (data?.state && data.state !== "COMPLETED") {
          alert(`PhonePe payment status: ${data.state}. Premium has not been activated.`);
          return;
        }
        throw new Error(data?.error || "PhonePe payment could not be verified.");
      }
      const refreshedPlan = await getCurrentPlan();
      setSubscriptionPlan(refreshedPlan);
      alert("PhonePe payment verified successfully. Your Premium plan is now active.");
    } catch (error) {
      console.error("PhonePe payment verification error:", error);
      alert(error instanceof Error ? error.message : "Payment verification could not be completed. Please contact support before retrying.");
    } finally {
      setVerifyingPremiumPayment(false);
    }
  }

  async function handleCreatePremiumOrder() {
    if (
      creatingPremiumOrder ||
      verifyingPremiumPayment
    ) {
      return;
    }

    if (
      subscriptionPlan === "premium" ||
      subscriptionPlan === "premium_plus"
    ) {
      alert(
        "This account already has an active Premium plan."
      );
      return;
    }

    setCreatingPremiumOrder(true);

    try {
      const Razorpay =
        await loadRazorpayCheckout();

      const {
        data,
        error,
      } = await supabase.functions.invoke(
        "create-premium-order",
        {
          body: {},
        }
      );

      if (error) {
        console.error(
          "Premium order function error:",
          error
        );

        throw new Error(
          error.message ||
            "Unable to create Premium payment order."
        );
      }

      if (
        !data?.success ||
        !data?.order_id ||
        !data?.key_id
      ) {
        throw new Error(
          data?.error ||
            "Razorpay order was not created."
        );
      }

      const orderId =
        String(data.order_id);

      const paymentAmount =
        Number(data.amount ?? 11900);

      const currency =
        String(data.currency ?? "INR");

      setCreatingPremiumOrder(false);
      setVerifyingPremiumPayment(true);

      const checkoutOptions: RazorpayCheckoutOptions = {
        key: String(data.key_id),
        amount: paymentAmount,
        currency,
        name: "EV Toolkit",
        description: "EV Toolkit Premium",
        order_id: orderId,
        prefill: {
          email: email || undefined,
        },
        handler: async (response) => {
          try {
            const {
              razorpay_order_id,
              razorpay_payment_id,
              razorpay_signature,
            } = response;

            if (
              razorpay_order_id !==
              orderId
            ) {
              throw new Error(
                "Razorpay returned an unexpected order ID."
              );
            }

            const {
              data: verificationData,
              error: verificationError,
            } =
              await supabase.functions.invoke(
                "verify-premium-payment",
                {
                  body: {
                    razorpay_order_id,
                    razorpay_payment_id,
                    razorpay_signature,
                  },
                }
              );

            if (verificationError) {
              console.error(
                "Premium payment verification function error:",
                verificationError
              );

              throw new Error(
                verificationError.message ||
                  "Payment verification failed."
              );
            }

            if (
              !verificationData?.success ||
              verificationData?.plan !==
                "premium"
            ) {
              throw new Error(
                verificationData?.error ||
                  "Payment could not be verified."
              );
            }

            const refreshedPlan =
              await getCurrentPlan();

            setSubscriptionPlan(
              refreshedPlan
            );

            alert(
              "Premium payment verified successfully.\n\nYour Premium plan is now active."
            );
          } catch (error) {
            console.error(
              "Premium payment verification error:",
              error
            );

            alert(
              error instanceof Error
                ? error.message
                : "Payment was received, but verification could not be completed. Please contact support before trying again."
            );
          } finally {
            setVerifyingPremiumPayment(
              false
            );
          }
        },
        modal: {
          ondismiss: () => {
            setVerifyingPremiumPayment(
              false
            );
          },
        },
      };

      const checkout =
        new Razorpay(
          checkoutOptions
        );

      checkout.open();
    } catch (error) {
      console.error(
        "Premium payment start error:",
        error
      );

      setVerifyingPremiumPayment(
        false
      );

      alert(
        error instanceof Error
          ? error.message
          : "Unable to start Premium payment."
      );
    } finally {
      setCreatingPremiumOrder(
        false
      );
    }
  }

  async function handleLogout() {
    try {
      const { error } =
        await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      setShowLogoutConfirm(false);
    } catch (error) {
      console.error(
        "Logout error:",
        error
      );

      alert(
        error instanceof Error
          ? error.message
          : "Failed to log out."
      );
    }
  }

  return (
    <>
      <div
        style={{
          position: "relative",
          minHeight: 52,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "flex-end",
        }}
      >
        <UserDetails />
      </div>

      <div className="welcome">
        <h2>👤 User Profile</h2>

        <p>
          Manage your personal information
          and account password.
        </p>
      </div>

      <div className="card">
        <h3>
          Personal Information
        </h3>

        <div className="formGrid">
          <div>
            <label>
              First Name *
            </label>

            <input
              value={firstName}
              onChange={(e) =>
                setFirstName(
                  e.target.value
                )
              }
            />
          </div>

          <div>
            <label>
              Last Name *
            </label>

            <input
              value={lastName}
              onChange={(e) =>
                setLastName(
                  e.target.value
                )
              }
            />
          </div>

          <div>
            <label>
              Phone Number *
            </label>

            <input
              type="tel"
              value={phone}
              onChange={(e) =>
                setPhone(
                  e.target.value
                )
              }
            />
          </div>

          <div>
            <label>
              State *
            </label>

            <select
              value={state}
              onChange={(e) => {
                setState(e.target.value);
              }}
            >
              <option value="">
                Select State / Union Territory
              </option>

              {INDIAN_STATES_AND_UTS.map(
                (stateName) => (
                  <option
                    key={stateName}
                    value={stateName}
                  >
                    {stateName}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label>
              City *
            </label>

            <input
              type="text"
              value={city}
              placeholder="Enter your city"
              onChange={(e) =>
                setCity(e.target.value)
              }
            />

            <p
              style={{
                fontSize: 12,
                color: "#6b7280",
                marginTop: 6,
                lineHeight: 1.5,
              }}
            >
              Your city and state are used to display local petrol and diesel prices in Analytics.
            </p>
          </div>

          <div>
            <label>
              Email Address
            </label>

            <input
              type="email"
              value={email}
              disabled
            />

            <p
              style={{
                fontSize: 12,
                color:
                  "#6b7280",
                marginTop: 6,
              }}
            >
              Email is managed by
              your authentication
              account.
            </p>
          </div>
        </div>

        <br />

        <button
          className="saveButton"
          disabled={savingProfile}
          onClick={
            handleSaveProfile
          }
        >
          {savingProfile
            ? "Saving..."
            : "Save Profile"}
        </button>
      </div>

      <div className="card">
        <h3>
          ⭐ Subscription
        </h3>

        {loadingSubscriptionPlan ? (
          <p
            style={{
              marginTop: 10,
              color: "#6b7280",
            }}
          >
            Loading subscription...
          </p>
        ) : (
          <>
            <div
              style={{
                marginTop: 14,
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 14px",
                borderRadius: 999,
                background:
                  subscriptionPlan === "premium_plus"
                    ? "#eff6ff"
                    : subscriptionPlan === "premium"
                      ? "#fef2f2"
                      : "#f0fdf4",
                border:
                  subscriptionPlan === "premium_plus"
                    ? "1px solid #93c5fd"
                    : subscriptionPlan === "premium"
                      ? "1px solid #fecaca"
                      : "1px solid #86efac",
                color:
                  subscriptionPlan === "premium_plus"
                    ? "#1d4ed8"
                    : subscriptionPlan === "premium"
                      ? "#b91c1c"
                      : "#166534",
                fontWeight: 700,
              }}
            >
              <span>
                {subscriptionPlan === "premium_plus"
                  ? "Premium Plus"
                  : subscriptionPlan === "premium"
                    ? "Premium"
                    : "Free"}
              </span>

              <span
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  opacity: 0.8,
                }}
              >
                Active
              </span>
            </div>

            {subscriptionPlan === "free" && (
              <>
                <p
                  style={{
                    marginTop: 10,
                    fontSize: 13,
                    color: "#6b7280",
                    lineHeight: 1.5,
                  }}
                >
                  You are currently using the Free plan.
                  Premium is a ₹119 one-time payment and
                  unlocks additional EV Toolkit features.
                </p>

                <button
                  className="primaryButton"
                  disabled={
                    creatingPremiumOrder ||
                    verifyingPremiumPayment
                  }
                  onClick={() =>
                    setShowPaymentGatewayChoice(true)
                  }
                  style={{
                    marginTop: 16,
                  }}
                >
                  {creatingPremiumOrder
                    ? "Creating Payment Order..."
                    : verifyingPremiumPayment
                      ? "Verifying Payment..."
                      : "Upgrade to Premium — ₹119"}
                </button>

                <p
                  style={{
                    fontSize: 12,
                    color: "#6b7280",
                    marginTop: 10,
                    lineHeight: 1.5,
                  }}
                >
                  Razorpay Test Mode is currently being
                  used. Premium access is granted only
                  after successful payment verification.
                </p>
              </>
            )}

            {subscriptionPlan !== "free" && (
              <p
                style={{
                  marginTop: 10,
                  fontSize: 13,
                  color: "#6b7280",
                  lineHeight: 1.5,
                }}
              >
                Your current EV Toolkit subscription plan.
              </p>
            )}
          </>
        )}
      </div>

      <div className="card">
        <h3>
          Change Password
        </h3>

        <p
          style={{
            color: "#6b7280",
            fontSize: 14,
            lineHeight: 1.5,
          }}
        >
          Your new password must be at
          least 8 characters and cannot
          be a password you have used
          previously.
        </p>

        <div className="formGrid">
          <div>
            <label>
              Current Password *
            </label>

            <input
              type="password"
              value={
                currentPassword
              }
              autoComplete="current-password"
              disabled={
                changingPassword
              }
              onChange={(e) =>
                setCurrentPassword(
                  e.target.value
                )
              }
            />
          </div>

          <div>
            <label>
              New Password *
            </label>

            <input
              type="password"
              value={
                newPassword
              }
              autoComplete="new-password"
              disabled={
                changingPassword
              }
              onChange={(e) =>
                setNewPassword(
                  e.target.value
                )
              }
            />
          </div>

          <div>
            <label>
              Confirm New Password *
            </label>

            <input
              type="password"
              value={
                confirmPassword
              }
              autoComplete="new-password"
              disabled={
                changingPassword
              }
              onChange={(e) =>
                setConfirmPassword(
                  e.target.value
                )
              }
            />
          </div>
        </div>

        <p
          style={{
            fontSize: 12,
            color: "#6b7280",
            marginTop: 8,
          }}
        >
          Previously used passwords
          cannot be reused.
        </p>

        <br />

        <button
          className="saveButton"
          disabled={
            changingPassword
          }
          onClick={
            handleChangePassword
          }
        >
          {changingPassword
            ? "Changing Password..."
            : "Change Password"}
        </button>
      </div>

      <div
        className="card"
        style={{
          marginTop: "24px",
        }}
      >
        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          style={{
            display: "block",
            width: "100%",
            background: "#dc2626",
            color: "#ffffff",
            border: "none",
            borderRadius: "6px",
            padding: "12px 18px",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: "14px",
          }}
        >
          Logout
        </button>
      </div>

      {showLogoutConfirm && (
        <div
          role="presentation"
          onClick={() => setShowLogoutConfirm(false)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            background: "rgba(2, 6, 23, 0.68)",
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            onClick={(event) => event.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "380px",
              background: "#ffffff",
              borderRadius: "16px",
              padding: "22px",
              boxSizing: "border-box",
              boxShadow: "0 24px 70px rgba(0,0,0,0.30)",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "12px",
                background: "#fee2e2",
                color: "#ef4444",
                fontSize: "26px",
                marginBottom: "16px",
              }}
              aria-hidden="true"
            >
              ⏻
            </div>

            <h3
              id="logout-confirm-title"
              style={{
                margin: 0,
                color: "#111827",
                fontSize: "18px",
                fontWeight: 800,
                lineHeight: 1.3,
              }}
            >
              Are you sure you want to logout?
            </h3>

            <p
              style={{
                margin: "8px 0 22px",
                color: "#64748b",
                fontSize: "13px",
                lineHeight: 1.5,
              }}
            >
              You will be signed out of EV Toolkit on this device.
            </p>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
              }}
            >
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                style={{
                  minWidth: "74px",
                  border: "1px solid #cbd5e1",
                  borderRadius: "9px",
                  background: "#ffffff",
                  color: "#475569",
                  padding: "10px 16px",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "13px",
                }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleLogout()}
                style={{
                  minWidth: "78px",
                  border: "1px solid #dc2626",
                  borderRadius: "9px",
                  background: "#dc2626",
                  color: "#ffffff",
                  padding: "10px 16px",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "13px",
                }}
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
      {showPaymentGatewayChoice && subscriptionPlan === "free" && (
        <div role="dialog" aria-modal="true" aria-labelledby="payment-gateway-title"
          style={{ position: "fixed", inset: 0, zIndex: 10000, background: "rgba(0,0,0,.68)",
            display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}
          onClick={() => setShowPaymentGatewayChoice(false)}>
          <div className="card" style={{ width: "100%", maxWidth: 420, padding: 24 }}
            onClick={(event) => event.stopPropagation()}>
            <h3 id="payment-gateway-title">Upgrade to Premium</h3>
            <p style={{ color: "#6b7280", fontSize: 14, lineHeight: 1.5 }}>
              ₹119 one-time payment. Select your preferred payment gateway.
            </p>
            <button className="primaryButton" type="button"
              disabled={creatingPremiumOrder || verifyingPremiumPayment}
              onClick={() => { setShowPaymentGatewayChoice(false); void handleCreatePremiumOrder(); }}
              style={{ width: "100%", marginTop: 12 }}>Pay with Razorpay</button>
            <button className="primaryButton" type="button"
              disabled={creatingPremiumOrder || verifyingPremiumPayment}
              onClick={() => { setShowPaymentGatewayChoice(false); void handleCreatePhonePePayment(); }}
              style={{ width: "100%", marginTop: 10, background: "#5f259f", color: "#fff",
                border: "1px solid #5f259f" }}>
              Pay with PhonePe
            </button>
            <button className="primaryButton" type="button"
              onClick={() => setShowPaymentGatewayChoice(false)}
              style={{ width: "50%", display: "block", margin: "10px auto 0",
                background: "#334155", color: "#fff", border: "1px solid #475569" }}>Cancel</button>
          </div>
        </div>
      )}
    </>
  );
}
