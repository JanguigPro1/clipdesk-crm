import { Router, Response } from 'express';
import { z } from 'zod';
import { query } from '../db/index.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

const statusSchema = z.object({
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  tone: z.enum(['gray', 'blue', 'green', 'yellow', 'red', 'violet']),
  isCompleted: z.boolean().optional().default(false),
});

const styleSchema = z.object({
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  description: z.string().optional().nullable(),
});

const accountSchema = z.object({
  name: z.string().min(1),
  username: z.string().min(1),
});

const closerSchema = z.object({
  name: z.string().min(1),
});

const levelSchema = z.object({
  name: z.string().min(1),
  category: z.string().min(1),
});

const categorySchema = z.object({
  name: z.string().min(1),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
});

router.use(authenticate);

function mapStatus(row: any) {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    tone: row.tone,
    is_completed: row.is_completed,
    created_at: row.created_at,
  };
}

function mapStyle(row: any) {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    description: row.description,
    created_at: row.created_at,
  };
}

function mapNamed(row: any) {
  return {
    id: row.id,
    name: row.name,
    username: row.username,
    category: row.category,
    color: row.color,
    created_at: row.created_at,
  };
}

async function listSimple(res: Response, table: string, mapper: (row: any) => any) {
  const result = await query(`SELECT * FROM ${table} ORDER BY created_at ASC`);
  res.json(result.rows.map(mapper));
}

// STATUSES
router.get('/statuses', async (_req, res) => {
  try {
    const result = await query('SELECT * FROM order_statuses ORDER BY created_at ASC');
    res.json(result.rows.map(mapStatus));
  } catch (error) {
    console.error('Get statuses error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/statuses', requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const data = statusSchema.parse(req.body);
    const result = await query(
      `INSERT INTO order_statuses (name, color, tone, is_completed)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.name, data.color, data.tone, data.isCompleted]
    );
    res.status(201).json(mapStatus(result.rows[0]));
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.errors });
    if ((error as any).code === '23505') return res.status(400).json({ error: 'Status name already exists' });
    console.error('Create status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/statuses/:id', requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const data = statusSchema.partial().parse(req.body);
    const { id } = req.params;
    const result = await query(
      `UPDATE order_statuses
       SET name = COALESCE($1, name),
           color = COALESCE($2, color),
           tone = COALESCE($3, tone),
           is_completed = COALESCE($4, is_completed)
       WHERE id = $5
       RETURNING *`,
      [data.name ?? null, data.color ?? null, data.tone ?? null, data.isCompleted ?? null, id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Status not found' });
    res.json(mapStatus(result.rows[0]));
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.errors });
    if ((error as any).code === '23505') return res.status(400).json({ error: 'Status name already exists' });
    console.error('Update status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/statuses/:id', requireRole('admin', 'manager'), async (req, res) => {
  try {
    const result = await query('DELETE FROM order_statuses WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Status not found' });
    res.status(204).send();
  } catch (error) {
    console.error('Delete status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// STYLES
router.get('/styles', async (_req, res) => {
  try {
    const result = await query('SELECT * FROM video_styles ORDER BY created_at ASC');
    res.json(result.rows.map(mapStyle));
  } catch (error) {
    console.error('Get styles error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/styles', requireRole('admin', 'manager'), async (req, res) => {
  try {
    const data = styleSchema.parse(req.body);
    const result = await query(
      `INSERT INTO video_styles (name, color, description) VALUES ($1, $2, $3) RETURNING *`,
      [data.name, data.color, data.description ?? null]
    );
    res.status(201).json(mapStyle(result.rows[0]));
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.errors });
    if ((error as any).code === '23505') return res.status(400).json({ error: 'Style name already exists' });
    console.error('Create style error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/styles/:id', requireRole('admin', 'manager'), async (req, res) => {
  try {
    const data = styleSchema.partial().parse(req.body);
    const result = await query(
      `UPDATE video_styles SET name = COALESCE($1, name), color = COALESCE($2, color), description = COALESCE($3, description)
       WHERE id = $4 RETURNING *`,
      [data.name ?? null, data.color ?? null, data.description ?? null, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Style not found' });
    res.json(mapStyle(result.rows[0]));
  } catch (error) {
    if (error instanceof z.ZodError) return res.status(400).json({ error: error.errors });
    if ((error as any).code === '23505') return res.status(400).json({ error: 'Style name already exists' });
    console.error('Update style error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/styles/:id', requireRole('admin', 'manager'), async (req, res) => {
  try {
    const result = await query('DELETE FROM video_styles WHERE id = $1 RETURNING id', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Style not found' });
    res.status(204).send();
  } catch (error) {
    console.error('Delete style error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// SIMPLE TABLES HELPERS
async function createNamed(table: string, columns: string[], values: any[]) {
  const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
  const result = await query(
    `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) RETURNING *`,
    values
  );
  return result.rows[0];
}

async function updateNamed(table: string, fields: Record<string, any>, id: string) {
  const entries = Object.entries(fields).filter(([, v]) => v !== undefined);
  const sets = entries.map(([k], i) => `${k} = $${i + 1}`).join(', ');
  const values = entries.map(([, v]) => v);
  const result = await query(`UPDATE ${table} SET ${sets} WHERE id = $${entries.length + 1} RETURNING *`, [...values, id]);
  return result.rows[0];
}

async function deleteNamed(table: string, id: string) {
  return query(`DELETE FROM ${table} WHERE id = $1 RETURNING id`, [id]);
}

// ACCOUNTS
router.get('/accounts', async (_req, res) => {
  try { await listSimple(res, 'fiverr_accounts', mapNamed); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.post('/accounts', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = accountSchema.parse(req.body); res.status(201).json(mapNamed(await createNamed('fiverr_accounts', ['name','username'], [d.name,d.username]))); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.put('/accounts/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = accountSchema.partial().parse(req.body); const row = await updateNamed('fiverr_accounts', { name: d.name, username: d.username }, req.params.id); if (!row) return res.status(404).json({ error: 'Account not found' }); res.json(mapNamed(row)); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.delete('/accounts/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const r = await deleteNamed('fiverr_accounts', req.params.id); if (!r.rows.length) return res.status(404).json({ error: 'Account not found' }); res.status(204).send(); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

// CLOSERS
router.get('/closers', async (_req, res) => {
  try { await listSimple(res, 'sales_closers', mapNamed); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.post('/closers', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = closerSchema.parse(req.body); res.status(201).json(mapNamed(await createNamed('sales_closers', ['name'], [d.name]))); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.put('/closers/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = closerSchema.partial().parse(req.body); const row = await updateNamed('sales_closers', { name: d.name }, req.params.id); if (!row) return res.status(404).json({ error: 'Closer not found' }); res.json(mapNamed(row)); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.delete('/closers/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const r = await deleteNamed('sales_closers', req.params.id); if (!r.rows.length) return res.status(404).json({ error: 'Closer not found' }); res.status(204).send(); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

// LEVELS
router.get('/levels', async (_req, res) => {
  try { await listSimple(res, 'order_levels', mapNamed); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.post('/levels', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = levelSchema.parse(req.body); res.status(201).json(mapNamed(await createNamed('order_levels', ['name','category'], [d.name,d.category]))); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.put('/levels/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = levelSchema.partial().parse(req.body); const row = await updateNamed('order_levels', { name: d.name, category: d.category }, req.params.id); if (!row) return res.status(404).json({ error: 'Level not found' }); res.json(mapNamed(row)); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.delete('/levels/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const r = await deleteNamed('order_levels', req.params.id); if (!r.rows.length) return res.status(404).json({ error: 'Level not found' }); res.status(204).send(); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

// EXPENSE CATEGORIES
router.get('/expense-categories', async (_req, res) => {
  try { await listSimple(res, 'expense_categories', mapNamed); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.post('/expense-categories', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = categorySchema.parse(req.body); res.status(201).json(mapNamed(await createNamed('expense_categories', ['name','color'], [d.name,d.color]))); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); if ((e as any).code === '23505') return res.status(400).json({ error: 'Category name already exists' }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.put('/expense-categories/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = categorySchema.partial().parse(req.body); const row = await updateNamed('expense_categories', { name: d.name, color: d.color }, req.params.id); if (!row) return res.status(404).json({ error: 'Category not found' }); res.json(mapNamed(row)); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); if ((e as any).code === '23505') return res.status(400).json({ error: 'Category name already exists' }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.delete('/expense-categories/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const r = await deleteNamed('expense_categories', req.params.id); if (!r.rows.length) return res.status(404).json({ error: 'Category not found' }); res.status(204).send(); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

// INCOME CATEGORIES
router.get('/income-categories', async (_req, res) => {
  try { await listSimple(res, 'income_categories', mapNamed); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.post('/income-categories', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = categorySchema.parse(req.body); res.status(201).json(mapNamed(await createNamed('income_categories', ['name','color'], [d.name,d.color]))); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); if ((e as any).code === '23505') return res.status(400).json({ error: 'Category name already exists' }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.put('/income-categories/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const d = categorySchema.partial().parse(req.body); const row = await updateNamed('income_categories', { name: d.name, color: d.color }, req.params.id); if (!row) return res.status(404).json({ error: 'Category not found' }); res.json(mapNamed(row)); } catch (e:any) { if (e instanceof z.ZodError) return res.status(400).json({ error: e.errors }); if ((e as any).code === '23505') return res.status(400).json({ error: 'Category name already exists' }); console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});
router.delete('/income-categories/:id', requireRole('admin', 'manager'), async (req, res) => {
  try { const r = await deleteNamed('income_categories', req.params.id); if (!r.rows.length) return res.status(404).json({ error: 'Category not found' }); res.status(204).send(); } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error' }); }
});

export default router;
