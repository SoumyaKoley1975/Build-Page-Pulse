import express from 'express';
import { createAudit, getAudits, deleteAudit, clearHistory } from '../controllers/auditController.js';

const router = express.Router();

router.post('/', createAudit);
router.get('/', getAudits);
router.delete('/clear', clearHistory);
router.delete('/:id', deleteAudit);

export default router;
