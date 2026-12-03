import { useState } from "react";
import {
  registerVendor,
  loginVendor,
  verifyVendorOtp,
  createVendorProfile,
  getMyProfile
} from "../services/api";

export default function Auth({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [step, setStep] = useState("phone");

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");

  const [name, setName] = useState("");
  const [businessType, setBusinessType] = useState("Vegetables");
  const [locality, setLocality] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function resetMessages() {
    setError("");
    setMessage("");
  }

  async function requestOtp(e) {
    e.preventDefault();
    resetMessages();

    let cleanPhone = phone.trim().replace(/[\s()-]/g, "");

    // Convert Indian 10-digit numbers to international format
    if (/^[6-9][0-9]{9}$/.test(cleanPhone)) {
      cleanPhone = "+91" + cleanPhone;
    } else if (/^91[6-9][0-9]{9}$/.test(cleanPhone)) {
      cleanPhone = "+" + cleanPhone;
    }

    // Validate international format
    if (!/^\+[1-9][0-9]{7,14}$/.test(cleanPhone)) {
      setError("Enter a valid phone number with country code.");
      return;
    }

    // Keep normalized number for OTP verification too
    setPhone(cleanPhone);

    setLoading(true);

    try {
      const payload = { phone_number: cleanPhone };

      if (mode === "register") {
        await registerVendor(payload);
      } else {
        await loginVendor(payload);
      }

      setStep("otp");
      setMessage("If this number is eligible, an OTP has been requested.");
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "Unable to request OTP. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(e) {
    e.preventDefault();
    resetMessages();

    if (!/^[0-9]{4,8}$/.test(otp.trim())) {
      setError("Enter the OTP you received.");
      return;
    }

    setLoading(true);

    try {
      await verifyVendorOtp({
        phone_number: phone.trim(),
        otp: otp.trim()
      });

      if (mode === "register") {
        setStep("profile");
        setMessage("Phone verified! Complete your vendor profile.");
      } else {
        const profile = await getMyProfile();
        onAuthenticated(profile);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "OTP verification failed."
      );
    } finally {
      setLoading(false);
    }
  }

  async function completeProfile(e) {
    e.preventDefault();
    resetMessages();

    if (!name.trim() || !locality.trim()) {
      setError("Please enter your shop name and locality.");
      return;
    }

    setLoading(true);

    try {
      await createVendorProfile({
        name: name.trim(),
        business_type: businessType,
        locality: locality.trim()
      });

      const profile = await getMyProfile();
      onAuthenticated(profile);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.message ||
        "Unable to create vendor profile."
      );
    } finally {
      setLoading(false);
    }
  }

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
            {step === "phone" &&
              (mode === "login" ? "Welcome back." : "Start your journey.")}

            {step === "otp" && "Verify your number."}

            {step === "profile" && "Meet your new storefront."}
          </h2>

          <p>
            {step === "phone" &&
              "Connect with customers and bring your mobile shop online."}

            {step === "otp" &&
              `Enter the verification code for ${phone}.`}

            {step === "profile" &&
              "Tell us a little about your business."}
          </p>
        </div>

        {error && <div className="auth-error">{error}</div>}
        {message && <div className="auth-message">{message}</div>}

        {step === "phone" && (
          <>
            <div className="auth-tabs">
              <button
                type="button"
                className={mode === "login" ? "selected" : ""}
                onClick={() => {
                  setMode("login");
                  resetMessages();
                }}
              >
                Login
              </button>

              <button
                type="button"
                className={mode === "register" ? "selected" : ""}
                onClick={() => {
                  setMode("register");
                  resetMessages();
                }}
              >
                Create account
              </button>
            </div>

            <form onSubmit={requestOtp} className="auth-form">
              <label>Phone number</label>

              <div className="auth-phone-field">
                <span>☎</span>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  required
                />
              </div>

              <button className="auth-submit" disabled={loading}>
                {loading
                  ? "Please wait..."
                  : "Send verification code →"}
              </button>
            </form>
          </>
        )}

        {step === "otp" && (
          <form onSubmit={verifyOtp} className="auth-form">
            <label>One-time password</label>

            <input
              className="auth-otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              placeholder="Enter OTP"
              value={otp}
              onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}
              required
            />

            <button className="auth-submit" disabled={loading}>
              {loading ? "Verifying..." : "Verify and continue →"}
            </button>

            <button
              type="button"
              className="auth-back"
              onClick={() => {
                setStep("phone");
                setOtp("");
                resetMessages();
              }}
            >
              ← Change phone number
            </button>
          </form>
        )}

        {step === "profile" && (
          <form onSubmit={completeProfile} className="auth-form">
            <label>Shop / vendor name</label>
            <input
              placeholder="e.g. Ramesh Fresh Cart"
              value={name}
              onChange={e => setName(e.target.value)}
              required
            />

            <label>Business type</label>
            <select
              value={businessType}
              onChange={e => setBusinessType(e.target.value)}
            >
              <option>Vegetables</option>
              <option>Fruits</option>
              <option>Street food</option>
              <option>Snacks</option>
              <option>Groceries</option>
              <option>Other</option>
            </select>

            <label>Locality</label>
            <input
              placeholder="e.g. Madhapur"
              value={locality}
              onChange={e => setLocality(e.target.value)}
              required
            />

            <button className="auth-submit" disabled={loading}>
              {loading ? "Creating profile..." : "Complete registration →"}
            </button>
          </form>
        )}

        <div className="auth-footer">
          <span>VENDIGO</span>
          <p>Bringing local markets closer to you.</p>
        </div>

      </div>
    </div>
  );
}

