import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface ErrorAlertProps {
  message: string;
  action?: { label: string; onClick: () => void }; // a way out of the error
  className?: string;
}

/** On small screens the box can appear outside the visible part of the page. */
function scrollIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({ block: "nearest" });
}

/** The red box for a problem that is not about one field. */
export function ErrorAlert({ message, action, className }: ErrorAlertProps) {
  return (
    <Alert ref={scrollIntoView} variant="destructive" className={className}>
      <CircleAlertIcon />
      <AlertTitle>{message}</AlertTitle>
      {action && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="col-start-2 mt-2 justify-self-start text-foreground"
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </Alert>
  );
}
