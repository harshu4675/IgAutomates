import { validationResult } from "express-validator";
import { errorResponse } from "../utils/apiResponse.js";

function finishValidation(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }
  const extractedErrors = errors.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));
  return errorResponse(res, 400, "Validation failed", extractedErrors);
}

/**
 * Supports both usages present in the routes:
 *
 *   validate(validationsArray)   -> factory returning middleware that
 *                                   runs the chains, then checks.
 *   validate                     -> used bare as middleware AFTER
 *                                   express-validator chains declared
 *                                   inline in the route (e.g. campaigns):
 *                                   `router.post("/", chains, validate, handler)`
 *
 * (The previous implementation silently stopped after the first
 * failing chain, so later fields were never validated.)
 */
const validate = (...args) => {
  if (args.length === 3) {
    const [req, res, next] = args;
    return finishValidation(req, res, next);
  }

  const validations = args[0] || [];
  const chains = Array.isArray(validations) ? validations : [validations];

  return async (req, res, next) => {
    try {
      for (const validation of chains) {
        await validation.run(req);
      }
    } catch (err) {
      return next(err);
    }
    return finishValidation(req, res, next);
  };
};

export default validate;
