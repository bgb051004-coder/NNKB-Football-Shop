import { AppError } from '../utils/app-error.js';

export function authorize(...allowedRoles) {
  return function authorizeAccount(req, res, next) {
    if (!req.account || !allowedRoles.includes(req.account.role)) {
      return next(new AppError(
        403,
        'FORBIDDEN',
        'You do not have permission to perform this action.'
      ));
    }

    return next();
  };
}
