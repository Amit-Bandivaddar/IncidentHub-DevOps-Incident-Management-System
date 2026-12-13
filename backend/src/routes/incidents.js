
import express from 'express';
import authMiddleware from '../middlewares/auth.js';
import authorize from '../middlewares/authorize.js';
import { assignIncident, addComment } from '../controllers/incidentController.js';
import {
  createIncident,
  getIncidents,
  updateIncident,
  deleteIncident,
} from '../controllers/incidentController.js';

const router = express.Router();

router.use(authMiddleware);

router.post('/', createIncident);
router.get('/', getIncidents);
router.patch('/:id', updateIncident);
router.delete('/:id', authorize('Admin'), deleteIncident);
router.patch('/:id/assign', authorize('Admin'), assignIncident);
router.post('/:id/comments', addComment);

export default router;
