import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { query } from '../db/index.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const createUserSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['admin', 'manager', 'editor']),
  avatarColor: z.string().optional(),
  dayOff: z.string().optional(),
  workingHours: z.string().optional(),
});

// Login
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const result = await query(
      'SELECT id, name, email, password_hash, role, avatar_color, day_off, working_hours FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatar_color,
        dayOff: user.day_off,
        workingHours: user.working_hours,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current user
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query(
      'SELECT id, name, email, role, avatar_color, day_off, working_hours, created_at FROM users WHERE id = $1',
      [req.user!.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarColor: user.avatar_color,
      dayOff: user.day_off,
      workingHours: user.working_hours,
      createdAt: user.created_at,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create user (admin only)
router.post(
  '/users',
  authenticate,
  requireRole('admin'),
  async (req: AuthRequest, res: Response) => {
    try {
      const data = createUserSchema.parse(req.body);
      const passwordHash = await bcrypt.hash(data.password, 10);

      const result = await query(
        `INSERT INTO users (name, email, password_hash, role, avatar_color, day_off, working_hours)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, name, email, role, avatar_color, day_off, working_hours, created_at`,
        [
          data.name,
          data.email.toLowerCase(),
          passwordHash,
          data.role,
          data.avatarColor || null,
          data.dayOff || null,
          data.workingHours || null,
        ]
      );

      const user = result.rows[0];
      res.status(201).json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatar_color,
        dayOff: user.day_off,
        workingHours: user.working_hours,
        createdAt: user.created_at,
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      if ((error as any).code === '23505') {
        return res.status(400).json({ error: 'Email already exists' });
      }
      console.error('Create user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Get all users (admin/manager only)
router.get(
  '/users',
  authenticate,
  requireRole('admin', 'manager'),
  async (req: AuthRequest, res: Response) => {
    try {
      const result = await query(
        'SELECT id, name, email, role, avatar_color, day_off, working_hours, created_at FROM users ORDER BY created_at DESC'
      );

      const users = result.rows.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatar_color,
        dayOff: user.day_off,
        workingHours: user.working_hours,
        createdAt: user.created_at,
      }));

      res.json(users);
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Update user
router.patch(
  '/users/:id',
  authenticate,
  requireRole('admin', 'manager'),
  async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;
      const { name, dayOff, workingHours, avatarColor } = req.body;

      const result = await query(
        `UPDATE users 
         SET name = COALESCE($1, name),
             day_off = COALESCE($2, day_off),
             working_hours = COALESCE($3, working_hours),
             avatar_color = COALESCE($4, avatar_color),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $5
         RETURNING id, name, email, role, avatar_color, day_off, working_hours, created_at`,
        [name, dayOff, workingHours, avatarColor, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      const user = result.rows[0];
      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarColor: user.avatar_color,
        dayOff: user.day_off,
        workingHours: user.working_hours,
        createdAt: user.created_at,
      });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// Delete user (admin only)
router.delete(
  '/users/:id',
  authenticate,
  requireRole('admin'),
  async (req: AuthRequest, res: Response) => {
    try {
      const { id } = req.params;

      // Prevent deleting yourself
      if (id === req.user!.id) {
        return res.status(400).json({ error: 'Cannot delete yourself' });
      }

      const result = await query(
        `UPDATE users SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.status(204).send();
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
