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
