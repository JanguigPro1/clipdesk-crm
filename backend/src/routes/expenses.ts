import { Router, Response } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

const expenseSchema = z.object({
  title: z.string().min(1),
  amount: z.number().positive(),
  categoryId: z.string().uuid().optional().nullable(),
  date: z.string(),
  notes: z.string().optional().nullable(),
});

// Get all expenses
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, categoryId } = req.query;

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    if (startDate) {
      whereClause += ` AND e.date >= $${paramIndex}`;
      params.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      whereClause += ` AND e.date <= $${paramIndex}`;
      params.push(endDate);
      paramIndex++;
    }

    if (categoryId) {
      whereClause += ` AND e.category_id = $${paramIndex}`;
      params.push(categoryId);
      paramIndex++;
    }

    const result = await query(
      `SELECT 
        e.*,
        ec.name as category_name,
        ec.color as category_color
       FROM expenses e
       LEFT JOIN expense_categories ec ON ec.id = e.category_id
       ${whereClause}
       ORDER BY e.date DESC, e.created_at DESC`,
      params
    );

    const expenses = result.rows.map((row) => ({
      id: row.id,
      title: row.title,
      amount: parseFloat(row.amount),
      categoryId: row.category_id,
      category: row.category_id
        ? { id: row.category_id, name: row.category_name, color: row.category_color }
        : null,
      date: row.date,
      notes: row.notes,
      createdAt: row.created_at,
    }));

    res.json(expenses);
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create expense
router.post('/', authenticate, requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const data = expenseSchema.parse(req.body);

    const result = await query(
      `INSERT INTO expenses (title, amount, category_id, date, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [data.title, data.amount, data.categoryId || null, data.date, data.notes || null]
    );

    const expense = result.rows[0];
    res.status(201).json({
      id: expense.id,
      title: expense.title,
      amount: parseFloat(expense.amount),
      categoryId: expense.category_id,
      date: expense.date,
      notes: expense.notes,
      createdAt: expense.created_at,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Create expense error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update expense
router.patch('/:id', authenticate, requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, amount, categoryId, date, notes } = expenseSchema.partial().parse(req.body);

    const result = await query(
      `UPDATE expenses 
       SET title = COALESCE($1, title),
           amount = COALESCE($2, amount),
           category_id = COALESCE($3, category_id),
           date = COALESCE($4, date),
           notes = COALESCE($5, notes)
       WHERE id = $6
       RETURNING *`,
      [title || null, amount || null, categoryId || null, date || null, notes || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const expense = result.rows[0];
    res.json({
      id: expense.id,
      title: expense.title,
      amount: parseFloat(expense.amount),
      categoryId: expense.category_id,
      date: expense.date,
      notes: expense.notes,
      createdAt: expense.created_at,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Update expense error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete expense
router.delete('/:id', authenticate, requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query('DELETE FROM expenses WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get expense categories
router.get('/categories', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const result = await query('SELECT * FROM expense_categories ORDER BY name');

    const categories = result.rows.map((row) => ({
      id: row.id,
      name: row.name,
      color: row.color,
      createdAt: row.created_at,
    }));

    res.json(categories);
  } catch (error) {
    console.error('Get expense categories error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create expense category
router.post('/categories', authenticate, requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const { name, color } = z.object({
      name: z.string().min(1),
      color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
    }).parse(req.body);

    const result = await query(
      'INSERT INTO expense_categories (name, color) VALUES ($1, $2) RETURNING *',
      [name, color]
    );

    const category = result.rows[0];
    res.status(201).json({
      id: category.id,
      name: category.name,
      color: category.color,
      createdAt: category.created_at,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    if ((error as any).code === '23505') {
      return res.status(400).json({ error: 'Category name already exists' });
    }
    console.error('Create expense category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update expense category
router.patch('/categories/:id', authenticate, requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, color } = z.object({
      name: z.string().min(1).optional(),
      color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    }).parse(req.body);

    const result = await query(
      `UPDATE expense_categories 
       SET name = COALESCE($1, name),
           color = COALESCE($2, color)
       WHERE id = $3
       RETURNING *`,
      [name || null, color || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    const category = result.rows[0];
    res.json({
      id: category.id,
      name: category.name,
      color: category.color,
      createdAt: category.created_at,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    if ((error as any).code === '23505') {
      return res.status(400).json({ error: 'Category name already exists' });
    }
    console.error('Update expense category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete expense category
router.delete('/categories/:id', authenticate, requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const result = await query('DELETE FROM expense_categories WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete expense category error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
