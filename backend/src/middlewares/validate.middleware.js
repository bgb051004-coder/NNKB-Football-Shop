import { AppError } from '../utils/app-error.js';

export function validateBody(schema) {
  return function validateRequestBody(req, res, next) {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const isMalformedRequest = result.error.issues.some((issue) =>
        issue.code === 'invalid_type' ||
        issue.code === 'unrecognized_keys'
      );

      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      return next(new AppError(
        isMalformedRequest ? 400 : 422,
        isMalformedRequest ? 'BAD_REQUEST' : 'VALIDATION_ERROR',
        isMalformedRequest
          ? 'Request body is missing required fields or contains invalid fields.'
          : 'Request data does not meet the required rules.',
        details
      ));
    }

    req.validatedBody = result.data;
    return next();
  };
}

export function validateQuery(schema) {
  return function validateRequestQuery(req, res, next) {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      return next(new AppError(
        400,
        'BAD_REQUEST',
        'Query parameters are invalid.',
        details
      ));
    }

    req.validatedQuery = result.data;
    return next();
  };
}

export function validateParams(schema) {
  return function validateRequestParams(req, res, next) {
    const result = schema.safeParse(req.params);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      return next(new AppError(
        400,
        'BAD_REQUEST',
        'Route parameters are invalid.',
        details
      ));
    }

    req.validatedParams = result.data;
    return next();
  };
}
