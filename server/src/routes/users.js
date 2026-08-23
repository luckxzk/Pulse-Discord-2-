import express from 'express';
import { protect } from '../middleware/auth.js';
import { uploadAvatar } from '../middleware/upload.js';
import { updateProfile, changePassword, searchUsers, getUserById, setVerified } from '../controllers/userController.js';

const router = express.Router();

router.use(protect);
router.get('/search', searchUsers);
router.get('/:id', getUserById);
router.put('/profile', uploadAvatar.single('avatar'), updateProfile);
router.put('/password', changePassword);
router.put('/:id/verify', setVerified);

export default router;
