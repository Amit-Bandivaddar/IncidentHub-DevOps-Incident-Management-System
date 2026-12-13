
import express from 'express';
import authMiddleware from '../middlewares/auth.js';
import authorize from '../middlewares/authorize.js';
import { getDevelopers } from '../controllers/userController.js';

const router = express.Router();

router.get('/developers', authMiddleware, authorize('Admin'), getDevelopers);

export default router;
