import type { ErrorRequestHandler } from "express";

/** Catches every error the routes did not handle, for example when the database is down. */
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  console.error("Request failed:", error);
  res
    .status(error.status ?? 500)
    .json({ success: false, message: "Something went wrong, please try again" });
};
