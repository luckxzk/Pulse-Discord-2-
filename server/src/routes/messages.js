import express from 'express';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';
import { getMessages, sendAttachment } from '../controllers/messageController.js';

const router = express.Router();

router.use(protect);
router.get('/:friendId', getMessages);
router.post('/:friendId/attachment', uploadMedia.single('file'), sendAttachment);

export default router;
