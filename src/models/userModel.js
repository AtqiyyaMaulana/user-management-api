import pool from '../config/db.js';

export const findUserByEmail = async (email) => {
  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
};

export const findUserByUsername = async (username) => {
  const { rows } = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
  return rows[0] || null;
};

export const createUser = async (username, email, hashedPassword, role = 'user') => {
  const { rows } = await pool.query(
    `INSERT INTO users (username, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, username, email, role, avatar_url, created_at, updated_at`,
    [username, email, hashedPassword, role]
  );
  return rows[0];
};

export const getAllUsers = async () => {
  const { rows } = await pool.query('SELECT id, username, email, role, avatar_url, created_at, updated_at FROM users ORDER BY id ASC');
  return rows;
};

export const getUserById = async (id) => {
  const { rows } = await pool.query('SELECT id, username, email, role, avatar_url, created_at, updated_at FROM users WHERE id = $1', [id]);
  return rows[0] || null;
};

export const updateUserById = async (id, fields = {}) => {
  // fields: { username?, email?, password?, role?, avatar_url? }
  // Build dynamic query
  const setParts = [];
  const values = [];
  let idx = 1;
  for (const key of ['username','email','password','role','avatar_url']) {
    if (fields[key] !== undefined) {
      setParts.push(`${key} = $${idx}`);
      values.push(fields[key]);
      idx++;
    }
  }
  if (setParts.length === 0) return await getUserById(id);

  // push id param
  values.push(id);
  const query = `UPDATE users SET ${setParts.join(', ')} WHERE id = $${idx} RETURNING id, username, email, role, avatar_url, created_at, updated_at`;
  const { rows } = await pool.query(query, values);
  return rows[0] || null;
};

export const deleteUserById = async (id) => {
  const { rows } = await pool.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
  return rows[0] || null;
};

export default {
  findUserByEmail,
  findUserByUsername,
  createUser,
  getAllUsers,
  getUserById,
  updateUserById,
  deleteUserById
};