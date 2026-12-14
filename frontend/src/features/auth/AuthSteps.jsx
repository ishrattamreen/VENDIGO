import { useState } from "react";
import { OTP_LENGTH } from "../../config/auth";

export function PhoneStep({ mode, onModeChange, phone, onPhoneChange, loading, onSubmit }) {
  return (
    <>
      <div className="auth-tabs">
        <button
          type="button"
          className={mode === "login" ? "selected" : ""}
          aria-pressed={mode === "login"}
          onClick={() => onModeChange("login")}
        >
          Login
        </button>
        <button
          type="button"
          className={mode === "register" ? "selected" : ""}
          aria-pressed={mode === "register"}
          onClick={() => onModeChange("register")}
        >
          Create account
        </button>
      </div>

      <form onSubmit={onSubmit} className="auth-form">
        <label htmlFor="auth-phone">Phone number</label>
        <div className="auth-phone-field">
          <span aria-hidden="true">☎</span>
          <input
            id="auth-phone"
            type="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            required
          />
        </div>
        <button className="auth-submit" disabled={loading}>
          {loading ? "Please wait..." : "Send verification code →"}
        </button>
      </form>
    </>
  );
}

export function OtpStep({ loading, onSubmit, onBack }) {
  const [otp, setOtp] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(otp);
      }}
      className="auth-form"
    >
      <label htmlFor="auth-otp">One-time password</label>
      <input
        id="auth-otp"
        className="auth-otp-input"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={OTP_LENGTH}
        placeholder="Enter OTP"
        value={otp}
        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
        required
      />
      <button className="auth-submit" disabled={loading}>
        {loading ? "Verifying..." : "Verify and continue →"}
      </button>
      <button type="button" className="auth-back" onClick={onBack}>
        ← Change phone number
      </button>
    </form>
  );
}

export function ProfileStep({ loading, onSubmit }) {
  const [name, setName] = useState("");
  const [businessType, setBusinessType] = useState("Vegetables");
  const [locality, setLocality] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ name, businessType, locality });
      }}
      className="auth-form"
    >
      <label htmlFor="auth-name">Shop / vendor name</label>
      <input
        id="auth-name"
        placeholder="e.g. Ramesh Fresh Cart"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
      />

      <label htmlFor="auth-business">Business type</label>
      <select id="auth-business" value={businessType} onChange={(e) => setBusinessType(e.target.value)}>
        <option>Vegetables</option>
        <option>Fruits</option>
        <option>Street food</option>
        <option>Snacks</option>
        <option>Groceries</option>
        <option>Other</option>
      </select>

      <label htmlFor="auth-locality">Locality</label>
      <input
        id="auth-locality"
        placeholder="e.g. Madhapur"
        value={locality}
        onChange={(e) => setLocality(e.target.value)}
        required
      />

      <button className="auth-submit" disabled={loading}>
        {loading ? "Creating profile..." : "Complete registration →"}
      </button>
    </form>
  );
}
