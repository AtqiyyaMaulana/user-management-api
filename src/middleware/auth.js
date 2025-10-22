import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
dotenv.config();

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'] || req.headers['Authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Token missing' });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    // `user` is the payload used when signing (e.g. { id, email, role })
    req.user = user;
    next();
  });
};

// require that the authenticated user matches the :id param (for profile updates)
export const requireOwner = (req, res, next) => {
  const paramId = Number(req.params.id);
  if (!req.user) return res.status(401).json({ message: 'Unauthorized' });
  if (req.user.id !== paramId && req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden: cannot modify other user profile' });
  }
  next();
};