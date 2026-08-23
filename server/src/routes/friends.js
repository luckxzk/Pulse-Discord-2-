import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  sendRequest,
  respondRequest,
  listFriends,
  listPendingRequests,
  removeFriend,
} from '../controllers/friendController.js';

const router = express.Router();

router.use(protect);
router.get('/', listFriends);
router.get('/requests', listPendingRequests);
router.post('/request', sendRequest);
router.post('/requests/:id/respond', respondRequest);
router.delete('/:id', removeFriend);

export default router;
