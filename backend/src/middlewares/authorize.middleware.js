import { AppError } from '../utils/app-error.js';
import {
  recordAuthorizedAccessSuccess,
  recordForbiddenAccessAttempt,
} from '../modules/notifications/security-events.service.js';

export function authorize(...allowedRoles) {
  return async function authorizeAccount(req, res, next) {
    if (!req.account || !allowedRoles.includes(req.account.role)) {
      try {
        await recordForbiddenAccessAttempt(req, req.account ?? null);
      } catch (error) {
        console.error('Could not record forbidden access event.', {
          errorName: error?.name ?? 'Error',
          errorCode: typeof error?.code === 'string' ? error.code : 'UNKNOWN',
        });
      }
      return next(new AppError(
        403,
        'FORBIDDEN',
        'You do not have permission to perform this action.'
      ));
    }

    recordAuthorizedAccessSuccess();
    return next();
  };
}
