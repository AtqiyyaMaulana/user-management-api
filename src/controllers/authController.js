import pool from '../config/db.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { findUserByEmail, findUserByUsername, createUser } from '../models/userModel.js';
dotenv.config();

// Basic email validation
const validEmail = (email) => /\S+@\S+\.\S+/.test(email);
// Basic password validation: min 6 chars (adjust as required)
const validPassword = (pw) => typeof pw === 'string' && pw.length >= 6;

export const register = async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: 'username, email and password are required' });
    if (!validEmail(email)) return res.status(400).json({ message: 'Invalid email format' });
    if (!validPassword(password)) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const existingEmail = await findUserByEmail(email);
    if (existingEmail) return res.status(409).json({ message: 'Email already registered' });

    const existingUser = await findUserByUsername(username);
    if (existingUser) return res.status(409).json({ message: 'Username already taken' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await createUser(username, email, hashed);

    return res.status(201).json({ message: 'User registered', user });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Error registering user', error: err.message });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'email and password are required' });

    const user = await findUserByEmail(email);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

    const payload = { id: user.id, email: user.email, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '2h' });

    return res.json({ message: 'Login successful', token });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Login failed', error: err.message });
  }
};