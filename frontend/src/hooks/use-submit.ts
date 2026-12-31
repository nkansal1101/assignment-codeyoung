import { useState } from "react";
import { SERVER_ERROR, type ApiResult, type Failure } from "@/api";

/** Tracks one form's request: ignores repeat submits and keeps the error message to show. */
export function useSubmit() {
  const [failure, setFailure] = useState<Failure>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isServerError = !!failure && failure.status >= SERVER_ERROR;

  /** Resolves with the result, or with undefined when a request is already running. */
  async function submit<T>(request: () => Promise<ApiResult<T>>) {
    if (isSubmitting) return;
    setFailure(undefined);
    setIsSubmitting(true);
    const result = await request();
    setIsSubmitting(false);
    if (!result.success) setFailure(result);
    return result;
  }

  return {
    error: isServerError ? undefined : failure?.message, // something the user can correct
    serverError: isServerError ? failure.message : undefined,
    isSubmitting,
    submit,
    clearError: () => setFailure(undefined),
  };
}
