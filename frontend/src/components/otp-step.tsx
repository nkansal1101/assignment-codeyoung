import { REGEXP_ONLY_DIGITS } from "input-otp";
import { useState, type FormEvent, type ReactNode } from "react";
import { SESSION_EXPIRED, verifyOtp, type Booking } from "@/api";
import { ErrorAlert } from "@/components/error-alert";
import { StepLayout } from "@/components/step-layout";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useSubmit } from "@/hooks/use-submit";

const OTP_LENGTH = 6;

interface OtpStepProps {
  email: string;
  summary: ReactNode;
  onBack: () => void;
  onNewUser: (otp: string) => void;
  onBooked: (booking: Booking) => void;
  onExpired: (message: string) => void;
  onStartAgain: () => void;
}

export function OtpStep({
  email,
  summary,
  onBack,
  onNewUser,
  onBooked,
  onExpired,
  onStartAgain,
}: OtpStepProps) {
  const [otp, setOtp] = useState("");
  const { error, serverError, isSubmitting, submit, clearError } = useSubmit();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (otp.length < OTP_LENGTH) return;
    const result = await submit(() => verifyOtp(email, otp));
    if (result?.success) {
      if (result.new_user) onNewUser(otp);
      else onBooked(result);
    } else if (result?.status === SESSION_EXPIRED) onExpired(result.message);
  }

  return (
    <StepLayout
      title="Enter OTP"
      description={`We sent a ${OTP_LENGTH}-digit code to ${email}`}
      aside={summary}
      onBack={onBack}
      isBackDisabled={isSubmitting}
    >
      <form onSubmit={handleSubmit}>
        <FieldGroup>
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="otp">OTP</FieldLabel>
            <InputOTP
              id="otp"
              maxLength={OTP_LENGTH}
              pattern={REGEXP_ONLY_DIGITS}
              autoFocus
              value={otp}
              onChange={(value) => {
                setOtp(value);
                clearError();
              }}
              aria-invalid={!!error}
              aria-describedby={error ? "otp-error" : undefined}
            >
              <InputOTPGroup>
                {Array.from({ length: OTP_LENGTH }, (_, index) => (
                  <InputOTPSlot
                    key={index}
                    index={index}
                    className="size-10 text-base"
                    aria-invalid={!!error}
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
            {error && <FieldError id="otp-error">{error}</FieldError>}
          </Field>
          {serverError && (
            <ErrorAlert
              message={serverError}
              action={{ label: "Start again", onClick: onStartAgain }}
            />
          )}
          <Button
            type="submit"
            className="h-10"
            disabled={isSubmitting || otp.length < OTP_LENGTH}
          >
            {isSubmitting ? "Verifying…" : "Verify"}
          </Button>
        </FieldGroup>
      </form>
    </StepLayout>
  );
}
