import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { OTP_LENGTH } from "../../config/auth";
import { OtpStep, PhoneStep, ProfileStep } from "./AuthSteps";

const noop = () => {};
const render = (element) => renderToStaticMarkup(element);

describe("PhoneStep", () => {
  const phoneStep = (props = {}) =>
    render(
      <PhoneStep
        mode="login"
        onModeChange={noop}
        phone=""
        onPhoneChange={noop}
        loading={false}
        onSubmit={noop}
        {...props}
      />,
    );

  it("has the original wording", () => {
    const html = phoneStep();
    for (const text of ["Login", "Create account", "Phone number", "Send verification code →", "☎"]) {
      expect(html).toContain(text);
    }
    expect(html).toContain('placeholder="+91 98765 43210"');
  });

  it("marks the selected tab", () => {
    expect(phoneStep({ mode: "register" })).toMatch(/class="selected"[^>]*aria-pressed="true"[^>]*>Create account/);
  });

  it("shows the busy label and disables the button while loading", () => {
    const html = phoneStep({ loading: true });
    expect(html).toContain("Please wait...");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Please wait/);
  });
});

describe("OtpStep", () => {
  it("has the original wording and limits input to the OTP length", () => {
    const html = render(<OtpStep loading={false} onSubmit={noop} onBack={noop} />);
    for (const text of ["One-time password", "Verify and continue →", "← Change phone number"]) {
      expect(html).toContain(text);
    }
    expect(html).toContain('placeholder="Enter OTP"');
    expect(html).toContain(`maxLength="${OTP_LENGTH}"`);
  });

  it("shows the busy label while verifying", () => {
    expect(render(<OtpStep loading onSubmit={noop} onBack={noop} />)).toContain("Verifying...");
  });
});

describe("ProfileStep", () => {
  it("has the original wording and business types", () => {
    const html = render(<ProfileStep loading={false} onSubmit={noop} />);
    for (const text of ["Shop / vendor name", "Business type", "Locality", "Complete registration →"]) {
      expect(html).toContain(text);
    }
    for (const type of ["Vegetables", "Fruits", "Street food", "Snacks", "Groceries", "Other"]) {
      expect(html).toContain(`>${type}</option>`);
    }
    expect(html).toContain('placeholder="e.g. Ramesh Fresh Cart"');
    expect(html).toContain('placeholder="e.g. Madhapur"');
  });

  it("shows the busy label while creating the profile", () => {
    expect(render(<ProfileStep loading onSubmit={noop} />)).toContain("Creating profile...");
  });
});
