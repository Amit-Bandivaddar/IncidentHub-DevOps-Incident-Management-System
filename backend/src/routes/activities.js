import express from 'express';
import authMiddleware from '../middlewares/auth.js';
import { getIncidentActivities } from '../controllers/activityController.js';

const router = express.Router();

router.get('/:id', authMiddleware, getIncidentActivities);

export default router;