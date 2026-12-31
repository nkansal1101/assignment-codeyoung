import type { FormEvent, ReactNode } from "react";
import { createOrder, SLOT_TAKEN, type OrderRequest } from "@/api";
import { ErrorAlert } from "@/components/error-alert";
import { StepLayout } from "@/components/step-layout";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSubmit } from "@/hooks/use-submit";

interface EmailStepProps {
  booking: Omit<OrderRequest, "email">;
  email: string;
  onEmailChange: (email: string) => void;
  summary: ReactNode;
  onBack: () => void;
  onSuccess: () => void;
  onSlotTaken: (message: string) => void;
  onStartAgain: () => void;
}

export function EmailStep({
  booking,
  email,
  onEmailChange,
  summary,
  onBack,
  onSuccess,
  onSlotTaken,
  onStartAgain,
}: EmailStepProps) {
  const { error, serverError, isSubmitting, submit, clearError } = useSubmit();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = await submit(() => createOrder({ ...booking, email }));
    if (result?.success) onSuccess();
    else if (result?.status === SLOT_TAKEN) onSlotTaken(result.message);
  }

  return (
    <StepLayout
      title="Enter your email"
      description="We will send an OTP to confirm your booking"
      aside={summary}
      onBack={onBack}
      isBackDisabled={isSubmitting}
    >
      <form onSubmit={handleSubmit}>
        <FieldGroup>
          <Field data-invalid={!!error}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              readOnly={isSubmitting}
              autoFocus
              className="h-10"
              value={email}
              onChange={(event) => {
                onEmailChange(event.target.value);
                clearError();
              }}
              aria-invalid={!!error}
              aria-describedby={error ? "email-error" : undefined}
            />
            {error && <FieldError id="email-error">{error}</FieldError>}
          </Field>
          {serverError && (
            <ErrorAlert
              message={serverError}
              action={{ label: "Start again", onClick: onStartAgain }}
            />
          )}
          <Button type="submit" className="h-10" disabled={isSubmitting}>
            {isSubmitting ? "Sending OTP…" : "Next"}
          </Button>
        </FieldGroup>
      </form>
    </StepLayout>
  );
}
