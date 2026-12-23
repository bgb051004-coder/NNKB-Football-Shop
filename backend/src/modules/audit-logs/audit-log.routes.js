import express from 'express';
import { validateParams, validateQuery } from '../../middlewares/validate.middleware.js';
import {
  exportAuditLogsController,
  getAuditLogController,
  listAuditLogsController,
} from './audit-log.controller.js';
import {
  auditLogParamsSchema,
  auditLogQuerySchema,
} from './audit-log.validation.js';

const router = express.Router();

router.get('/export', validateQuery(auditLogQuerySchema), exportAuditLogsController);
router.get('/', validateQuery(auditLogQuerySchema), listAuditLogsController);
router.get('/:auditLogId', validateParams(auditLogParamsSchema), getAuditLogController);

export default router;
