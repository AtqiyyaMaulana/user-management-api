import pool from '../config/db.js';
import cloudinary from '../config/cloudinary.js';
import streamifier from 'streamifier';
import {
  getAllUsers,
  getUserById,
  updateUserById,
  deleteUserById
} from '../models/userModel.js';
import bcrypt from 'bcryptjs';

// GET /api/users  (protected)
export const getUsers = async (req, res) => {
  try {
    const rows = await getAllUsers();
    return res.json(rows);
  } catch (err) {
    console.error('getUsers error:', err);
    return res.status(500).json({ message: 'Failed to fetch users', error: err.message });
  }
};

// GET /api/users/:id  (protected)
export const getUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const user = await getUserById(id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(user);
  } catch (err) {
    console.error('getUser error:', err);
    return res.status(500).json({ message: 'Failed to fetch user', error: err.message });
  }
};

// PUT /api/users/:id  (protected, owner-only)
export const updateUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { username, email, password } = req.body;

    // validation
    if (email && !/\S+@\S+\.\S+/.test(email)) return res.status(400).json({ message: 'Invalid email format' });
    if (password && password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const fields = {};
    if (username) fields.username = username;
    if (email) fields.email = email;
    if (password) fields.password = await bcrypt.hash(password, 10);

    const updated = await updateUserById(id, fields);
    if (!updated) return res.status(404).json({ message: 'User not found' });

    return res.json({ message: 'Profile updated', user: updated });
  } catch (err) {
    console.error('updateUser error:', err);
    return res.status(500).json({ message: 'Failed to update user', error: err.message });
  }
};

// DELETE /api/users/:id  (protected, owner-only or admin)
export const removeUser = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const deleted = await deleteUserById(id);
    if (!deleted) return res.status(404).json({ message: 'User not found' });
    return res.json({ message: 'User deleted' });
  } catch (err) {
    console.error('removeUser error:', err);
    return res.status(500).json({ message: 'Failed to delete user', error: err.message });
  }
};

// POST /api/users/:id/avatar  (protected, owner-only)
export const uploadAvatar = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    const uploadStream = () => new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'avatars', resource_type: 'image' },
        (err, result) => {
          if (err) return reject(err);
          resolve(result);
        }
      );
      streamifier.createReadStream(req.file.buffer).pipe(stream);
    });

    const result = await uploadStream();
    const id = Number(req.params.id);

    // save URL to DB
    const updated = await updateUserById(id, { avatar_url: result.secure_url });
    if (!updated) return res.status(404).json({ message: 'User not found' });

    return res.json({ message: 'Avatar uploaded', url: result.secure_url, user: updated });
  } catch (err) {
    console.error('uploadAvatar error:', err);
    return res.status(500).json({ message: 'Upload failed', error: err.message });
  }
};