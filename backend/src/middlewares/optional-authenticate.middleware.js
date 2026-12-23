import { authenticate } from './authenticate.middleware.js';

/**
 * Authenticate a request only when it carries an account session.
 * Public endpoints can therefore serve Guests while still receiving
 * a trusted req.account for signed-in Customers.
 */
export function optionalAuthenticate(req, res, next) {
  if (typeof req.session?.accountId !== 'string') {
    return next();
  }

  return authenticate(req, res, next);
}
