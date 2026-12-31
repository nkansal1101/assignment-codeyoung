import type { RequestHandler } from "express";
import type { ZodType } from "zod";

export function validate(schema: ZodType, source: "query" | "body"): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      res.status(400).json({ code: "VALIDATION_ERROR", message: result.error.issues[0].message });
      return;
    }
    if (source === "body") req.body = result.data;
    next();
  };
}
