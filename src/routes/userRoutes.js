import express from 'express';
import {
  getUsers,
  getUser,
  updateUser,
  removeUser,
  uploadAvatar
} from '../controllers/userController.js';
import { verifyToken, requireOwner } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

router.get('/', verifyToken, getUsers);
router.get('/:id', verifyToken, getUser);

// only owner or admin can update/delete
router.put('/:id', verifyToken, requireOwner, updateUser);
router.delete('/:id', verifyToken, requireOwner, removeUser);

// avatar upload (field name "file")
router.post('/:id/avatar', verifyToken, requireOwner, upload.single('file'), uploadAvatar);

export default router;