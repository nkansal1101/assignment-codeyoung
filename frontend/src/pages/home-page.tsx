import { format } from "date-fns";
import { useState } from "react";
import type { Booking } from "@/api";
import { BookingSummary } from "@/components/booking-summary";
import { DetailsStep } from "@/components/details-step";
import { EmailStep } from "@/components/email-step";
import { OtpStep } from "@/components/otp-step";
import { SlotPicker } from "@/components/slot-picker";
import { SlotTakenStep } from "@/components/slot-taken-step";
import { SuccessStep } from "@/components/success-step";
import { BROWSER_TIMEZONE } from "@/lib/timezone";

type Step = "slot" | "slot-taken" | "email" | "otp" | "details" | "success";

export function HomePage({ onBooked }: { onBooked: (userName: string) => void }) {
  const [step, setStep] = useState<Step>("slot");
  const [date, setDate] = useState<Date>();
  const [slot, setSlot] = useState<string>();
  const [taken, setTaken] = useState({ slot: "", message: "" }); // the last slot refused
  const [expired, setExpired] = useState<string>(); // set when the OTP session ran out
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState(""); // kept because creating a new user needs it again
  const [booking, setBooking] = useState<Booking>();

  function handleBooked(newBooking: Booking) {
    setBooking(newBooking);
    onBooked(newBooking.user);
    setStep("success");
  }

  function startOver() {
    setDate(undefined);
    setSlot(undefined);
    setStep("slot");
  }

  function handleExpired(message: string) {
    setExpired(message);
    startOver();
  }

  function renderStep() {
    if (step === "slot" || !date) {
      return (
        <SlotPicker
          timezone={BROWSER_TIMEZONE}
          date={date}
          slot={slot}
          error={expired}
          onDateChange={(newDate) => {
            setDate(newDate);
            setSlot(undefined);
          }}
          onSlotChange={setSlot}
          onNext={() => {
            setExpired(undefined);
            setStep("email");
          }}
        />
      );
    }

    const slotDetails = { date, slot, timezone: BROWSER_TIMEZONE };
    const summary = <BookingSummary {...slotDetails} />;

    if (step === "slot-taken" || !slot) {
      return (
        <SlotTakenStep
          timezone={BROWSER_TIMEZONE}
          date={date}
          takenSlot={taken.slot}
          message={taken.message}
          slot={slot}
          summary={summary}
          onSlotChange={setSlot}
          onNext={() => setStep("email")}
          onChangeDate={() => setStep("slot")}
        />
      );
    }

    switch (step) {
      case "email":
        return (
          <EmailStep
            booking={{ date: format(date, "yyyy-MM-dd"), slot, timezone: BROWSER_TIMEZONE }}
            email={email}
            onEmailChange={setEmail}
            summary={summary}
            onBack={() => setStep("slot")}
            onSuccess={() => setStep("otp")}
            onSlotTaken={(message) => {
              setTaken({ slot, message });
              setSlot(undefined);
              setStep("slot-taken");
            }}
            onStartAgain={startOver}
          />
        );
      case "otp":
        return (
          <OtpStep
            email={email}
            summary={summary}
            onBack={() => setStep("email")}
            onNewUser={(verifiedOtp) => {
              setOtp(verifiedOtp);
              setStep("details");
            }}
            onBooked={handleBooked}
            onExpired={handleExpired}
            onStartAgain={startOver}
          />
        );
      case "details":
        return (
          <DetailsStep
            email={email}
            otp={otp}
            summary={summary}
            onBack={() => setStep("otp")}
            onBooked={handleBooked}
            onExpired={handleExpired}
            onStartAgain={startOver}
          />
        );
      case "success":
        return (
          <SuccessStep
            summary={<BookingSummary {...slotDetails} booking={booking} />}
            onDone={startOver}
          />
        );
    }
  }

  return <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">{renderStep()}</main>;
}
