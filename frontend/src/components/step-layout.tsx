import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface StepLayoutProps {
  title: string;
  description: string;
  aside: ReactNode;
  children: ReactNode;
  onBack?: () => void; // shows the back arrow when given
  isBackDisabled?: boolean;
}

/** The card every booking step shares: a heading, a left column and the main content. */
export function StepLayout({
  title,
  description,
  aside,
  children,
  onBack,
  isBackDisabled,
}: StepLayoutProps) {
  return (
    <Card className="[--card-spacing:--spacing(5)] sm:[--card-spacing:--spacing(7)]">
      <CardHeader className="flex items-start gap-3">
        {onBack && (
          <Button
            variant="outline"
            size="icon-lg"
            className="rounded-full"
            aria-label="Back"
            disabled={isBackDisabled}
            onClick={onBack}
          >
            <ArrowLeftIcon />
          </Button>
        )}
        <div className="grid min-w-0 gap-1">
          <CardTitle className="text-xl font-semibold tracking-tight">{title}</CardTitle>
          <CardDescription className="wrap-anywhere">{description}</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="grid gap-6 md:grid-cols-[auto_1fr] md:gap-7">
        {aside}
        <section
          aria-live="polite"
          className="min-w-0 border-t pt-6 md:border-t-0 md:border-l md:pt-0 md:pl-7"
        >
          {children}
        </section>
      </CardContent>
    </Card>
  );
}
