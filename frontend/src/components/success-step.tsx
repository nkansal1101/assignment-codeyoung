import type { ReactNode } from "react";
import { AnimatedCheck } from "@/components/animated-check";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface SuccessStepProps {
  summary: ReactNode;
  onDone: () => void;
}

export function SuccessStep({ summary, onDone }: SuccessStepProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-8 py-10 text-center">
        <AnimatedCheck />
        <div role="status" className="grid gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight">Booking successful</h1>
          <p className="text-muted-foreground">You will receive booking details over email.</p>
        </div>
        {summary}
        <Button className="h-10 px-5" onClick={onDone}>
          Back to home
        </Button>
      </CardContent>
    </Card>
  );
}
