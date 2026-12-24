import express from 'express';
import { authenticate } from '../../middlewares/authenticate.middleware.js';
import { notificationStreams } from './notification-stream.js';

const router = express.Router();

function sessionStillBelongsTo(req, accountId) {
  return new Promise((resolve, reject) => {
    req.sessionStore.get(req.sessionID, (error, session) => {
      if (error) reject(error);
      else resolve(session?.accountId === accountId);
    });
  });
}

// Customer and Admin share this route. Each stream carries only the
// notifications of the signed-in account.
router.get('/stream', authenticate, (req, res) => {
  const accountId = req.account.id;
  notificationStreams.open({
    accountId,
    res,
    isSessionActive: () => sessionStillBelongsTo(req, accountId),
  });
});

export default router;
