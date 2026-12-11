import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { PATHS } from "../../app/navigation";
import { OTP_LENGTH } from "../../config/auth";
import { getErrorMessage } from "../../lib/errors";
import { normalizePhone } from "../../lib/phone";
import { tokenStorage } from "../../lib/tokenStorage";
import { useCreateVendorProfile } from "../vendors/hooks";
import * as authApi from "./api";
import { OtpStep, PhoneStep, ProfileStep } from "./AuthSteps";
import { useAuth } from "./useAuth";

export default function AuthPage() {
  const { status, completeSignIn } = useAuth();
  const location = useLocation();

  const [mode, setMode] = useState("login");
  const [awaitingOtp, setAwaitingOtp] = useState(false);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    document.title = "Sign in · VENDIGO";
  }, []);

  // The profile step is driven by the server: signed in, but no vendor profile yet.
  const step = status === "needs_profile" ? "profile" : awaitingOtp ? "otp" : "phone";

  const requestOtp = useMutation({
    mutationFn: (value) =>
      mode === "register" ? authApi.requestRegistrationOtp(value) : authApi.requestLoginOtp(value),
  });

  const verify = useMutation({
    mutationFn: async ({ phone: value, token }) => {
      const data = await authApi.verifyOtp(value, token);
      if (!tokenStorage.saveFromResponse(data)) throw new Error("OTP verification failed.");
    },
  });

  const createProfile = useCreateVendorProfile();

  function resetMessages() {
    setError("");
    setMessage("");
  }

  function handleModeChange(next) {
    setMode(next);
    resetMessages();
  }

  function handlePhoneSubmit(e) {
    e.preventDefault();
    resetMessages();

    const result = normalizePhone(phone);
    if (!result.ok) {
      setError("Enter a valid phone number with country code.");
      return;
    }
    setPhone(result.value);

    requestOtp.mutate(result.value, {
      onSuccess: () => {
        setAwaitingOtp(true);
        setMessage("If this number is eligible, an OTP has been requested.");
      },
      onError: (err) => setError(getErrorMessage(err, "Unable to request OTP. Please try again.")),
    });
  }

  function handleOtpSubmit(otp) {
    resetMessages();
    if (!new RegExp(`^[0-9]{${OTP_LENGTH}}$`).test(otp.trim())) {
      setError("Enter the OTP you received.");
      return;
    }

    verify.mutate(
      { phone, token: otp.trim() },
      {
        onSuccess: () => {
          if (mode === "register") setMessage("Phone verified! Complete your vendor profile.");
          completeSignIn();
        },
        onError: (err) => setError(getErrorMessage(err, "OTP verification failed.")),
      },
    );
  }

  function handleProfileSubmit({ name, businessType, locality }) {
    resetMessages();
    if (!name.trim() || !locality.trim()) {
      setError("Please enter your shop name and locality.");
      return;
    }

    createProfile.mutate(
      { display_name: name.trim(), vendor_category: businessType, locality: locality.trim() },
      { onError: (err) => setError(getErrorMessage(err, "Unable to create vendor profile.")) },
    );
  }

  if (status === "authenticated") {
    return <Navigate to={location.state?.from?.pathname ?? PATHS.overview} replace />;
  }

  const loading = requestOtp.isPending || verify.isPending || createProfile.isPending;

  return (
    <div className="auth-page">
      <div className="auth-decoration auth-decoration-one"></div>
      <div className="auth-decoration auth-decoration-two"></div>

      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-brand-icon">V</div>
          <h1>VENDIGO</h1>
          <p>Markets on the move</p>
        </div>

        <div className="auth-intro">
          <span className="auth-eyebrow">YOUR MARKETPLACE AWAITS</span>

          <h2>
            {step === "phone" && (mode === "login" ? "Welcome back." : "Start your journey.")}
            {step === "otp" && "Verify your number."}
            {step === "profile" && "Meet your new storefront."}
          </h2>

          <p>
            {step === "phone" && "Connect with customers and bring your mobile shop online."}
            {step === "otp" && `Enter the verification code for ${phone}.`}
            {step === "profile" && "Tell us a little about your business."}
          </p>
        </div>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        {message && (
          <div className="auth-message" role="status">
            {message}
          </div>
        )}

        {step === "phone" && (
          <PhoneStep
            mode={mode}
            onModeChange={handleModeChange}
            phone={phone}
            onPhoneChange={setPhone}
            loading={loading}
            onSubmit={handlePhoneSubmit}
          />
        )}
        {step === "otp" && (
          <OtpStep
            loading={loading}
            onSubmit={handleOtpSubmit}
            onBack={() => {
              setAwaitingOtp(false);
              resetMessages();
            }}
          />
        )}
        {step === "profile" && <ProfileStep loading={loading} onSubmit={handleProfileSubmit} />}

        <div className="auth-footer">
          <span>VENDIGO</span>
          <p>Bringing local markets closer to you.</p>
        </div>
      </div>
    </div>
  );
}
