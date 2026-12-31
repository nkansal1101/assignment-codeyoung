import { useState, type FormEvent, type ReactNode } from "react";
import { createUser, SESSION_EXPIRED, type Booking } from "@/api";
import { ErrorAlert } from "@/components/error-alert";
import { StepLayout } from "@/components/step-layout";
import { TimezoneSelect } from "@/components/timezone-select";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSubmit } from "@/hooks/use-submit";
import { BROWSER_TIMEZONE, formatTimezone } from "@/lib/timezone";

interface DetailsStepProps {
  email: string;
  otp: string;
  summary: ReactNode;
  onBack: () => void;
  onBooked: (booking: Booking) => void;
  onExpired: (message: string) => void;
  onStartAgain: () => void;
}

export function DetailsStep({
  email,
  otp,
  summary,
  onBack,
  onBooked,
  onExpired,
  onStartAgain,
}: DetailsStepProps) {
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [timezone, setTimezone] = useState<string | null>(null);
  const { error, serverError, isSubmitting, submit } = useSubmit();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const result = await submit(() =>
      createUser({
        email,
        otp,
        name: name.trim(),
        age: age ? Number(age) : undefined,
        timezone: timezone ?? BROWSER_TIMEZONE,
      }),
    );
    if (result?.success) onBooked(result);
    else if (result?.status === SESSION_EXPIRED) onExpired(result.message);
  }

  return (
    <StepLayout
      title="Your details"
      description="Tell us about yourself to finish the booking"
      aside={summary}
      onBack={onBack}
      isBackDisabled={isSubmitting}
    >
      <form onSubmit={handleSubmit}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="name">Name</FieldLabel>
            <Input
              id="name"
              autoComplete="name"
              required
              pattern=".*\S.*"
              title="Enter your name"
              autoFocus
              className="h-10"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            {/* Read-only because this is the address the OTP verified. */}
            <Input id="email" type="email" readOnly className="h-10 bg-muted" value={email} />
          </Field>
          <Field>
            <FieldLabel htmlFor="age">Age (optional)</FieldLabel>
            <Input
              id="age"
              type="number"
              inputMode="numeric"
              min={1}
              max={120}
              className="h-10"
              value={age}
              onChange={(event) => setAge(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="timezone">Timezone (optional)</FieldLabel>
            <TimezoneSelect
              id="timezone"
              value={timezone}
              onChange={setTimezone}
              placeholder={formatTimezone(BROWSER_TIMEZONE)}
            />
          </Field>
          {error && <FieldError>{error}</FieldError>}
          {serverError && (
            <ErrorAlert
              message={serverError}
              action={{ label: "Start again", onClick: onStartAgain }}
            />
          )}
          <Button type="submit" className="h-10" disabled={isSubmitting}>
            {isSubmitting ? "Saving…" : "Confirm booking"}
          </Button>
        </FieldGroup>
      </form>
    </StepLayout>
  );
}
