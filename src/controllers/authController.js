import pool from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { validationResult, body } from 'express-validator';
import { findUserByEmail, findUserByUsername, createUser } from '../models/userModel.js';

dotenv.config();

/* 
 * ✅ VALIDASI MENGGUNAKAN EXPRESS-VALIDATOR
 * Digunakan di route sebelum controller dijalankan
 */
export const validateRegister = [
  body('username')
    .notEmpty().withMessage('Username wajib diisi')
    .isLength({ min: 3 }).withMessage('Username minimal 3 karakter'),
  body('email')
    .isEmail().withMessage('Format email tidak valid'),
  body('password')
    .isLength({ min: 6 }).withMessage('Password minimal 6 karakter')
];

export const validateLogin = [
  body('email')
    .isEmail().withMessage('Email tidak valid'),
  body('password')
    .notEmpty().withMessage('Password wajib diisi')
];

// ===============================
// REGISTER USER
// ===============================
export const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { username, email, password } = req.body;

    // Cek apakah email atau username sudah terdaftar
    const existingEmail = await findUserByEmail(email);
    if (existingEmail) {
      return res.status(409).json({ message: 'Email sudah terdaftar' });
    }

    const existingUser = await findUserByUsername(username);
    if (existingUser) {
      return res.status(409).json({ message: 'Username sudah digunakan' });
    }

    // Hash password
    const hashed = await bcrypt.hash(password, 10);
    const user = await createUser(username, email, hashed);

    return res.status(201).json({
      message: 'Registrasi berhasil',
      user
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({
      message: 'Terjadi kesalahan saat registrasi',
      error: err.message
    });
  }
};

// ===============================
// LOGIN USER
// ===============================
export const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { email, password } = req.body;

    // Cek apakah user ada
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    // Bandingkan password
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    // Generate token JWT
    const payload = { id: user.id, email: user.email, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '2h' });

    return res.json({
      message: 'Login berhasil',
      token
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({
      message: 'Terjadi kesalahan saat login',
      error: err.message
    });
  }
};