import { Router, Response } from 'express';
import { z } from 'zod';
import { query, transaction } from '../db/index.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';

const router = Router();

const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const createOrderSchema = z.object({
  orderNumber: z.string().min(1),
  clientName: z.string().min(1),
  clientLogo: z.string().url().optional().or(z.literal('')),
  fiverrUsername: z.string().optional(),
  saleDate: z.string().optional().default(new Date().toISOString()),
  orderDate: z.string().optional().default(new Date().toISOString()),
  accountId: z.string().optional().nullable(),
  videoQuantity: z.number().int().positive().optional().default(1),
  saleMadeById: z.string().optional().nullable(),
  levelId: z.string().optional().nullable(),
  price: z.number().min(0).optional().default(0),
  assignedEditorId: z.string().optional().nullable(),
  status: z.string().optional().default('New Order'),
  startDate: z.string().optional().default(new Date().toISOString()),
  editorDeliveryDate: z.string().optional().default(new Date().toISOString()),
  maxDeliveryDate: z.string().optional().default(new Date().toISOString()),
  deadline: z.string().optional().default(new Date().toISOString()),
  actualDeliveryDate: z.string().optional().nullable(),
  notes: z.string().optional(),
  styleIds: z.array(z.string()).optional(),
  videos: z
    .array(
      z.object({
        videoNumber: z.string().optional().default('v1'),
        status: z.string().optional().default('New Video'),
        assignedEditorId: z.string().optional().nullable(),
        startEditingDate: z.string().optional().nullable(),
        editorDeliveryDate: z.string().optional().nullable(),
        maxDeliveryDate: z.string().optional().nullable(),
        deliveryFileLink: z.string().optional().nullable(),
        requirementsFileLink: z.string().optional().nullable(),
        videoNote: z.string().optional().nullable(),
        styleIds: z.array(z.string()).optional(),
      })
    )
    .optional(),
});

const updateOrderSchema = createOrderSchema.partial();

// Get all orders (with filtering and pagination)
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const {
      page = '1',
      limit = '50',
      status,
      editorId,
      startDate,
      endDate,
      search,
    } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const offset = (pageNum - 1) * limitNum;

    let whereClause = 'WHERE 1=1';
    const params: any[] = [];
    let paramIndex = 1;

    // Editor role can only see their assigned orders
    if (req.user!.role === 'editor') {
      whereClause += ` AND (o.assigned_editor_id = $${paramIndex} OR EXISTS (
        SELECT 1 FROM order_videos ov2 
        WHERE ov2.order_id = o.id AND ov2.assigned_editor_id = $${paramIndex}
      ))`;
      params.push(req.user!.id);
      paramIndex++;
    }

    if (status) {
      whereClause += ` AND o.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (editorId) {
      whereClause += ` AND o.assigned_editor_id = $${paramIndex}`;
      params.push(editorId);
      paramIndex++;
    }

    if (startDate) {
      whereClause += ` AND o.sale_date >= $${paramIndex}`;
      params.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      whereClause += ` AND o.sale_date <= $${paramIndex}`;
      params.push(endDate);
      paramIndex++;
    }

    if (search) {
      whereClause += ` AND (o.order_number ILIKE $${paramIndex} OR o.client_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    console.log('[GET /orders] Query:', `SELECT o.* ... ${whereClause}`, 'Params:', params);
    const ordersResult = await query(
      `SELECT 
        o.*,
        u.name as assigned_editor_name,
        u.avatar_color as assigned_editor_avatar,
        fa.name as account_name,
        fa.username as account_username,
        sc.name as sale_made_by_name,
        ol.name as level_name,
        ol.category as level_category,
        COALESCE(
          (
            SELECT json_agg(json_build_object('id', vs.id, 'name', vs.name, 'color', vs.color))
            FROM order_video_styles ovs
            JOIN video_styles vs ON vs.id = ovs.style_id
            WHERE ovs.order_id = o.id
          ),
          '[]'::json
        ) as style_ids,
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', ov.id,
                'videoNumber', ov.video_number,
                'status', ov.status,
                'assignedEditorId', ov.assigned_editor_id
              )
              ORDER BY ov.video_number
            )
            FROM order_videos ov
            WHERE ov.order_id = o.id
          ),
          '[]'::json
        ) as videos
      FROM orders o
      LEFT JOIN users u ON u.id = o.assigned_editor_id
      LEFT JOIN fiverr_accounts fa ON fa.id = o.account_id
      LEFT JOIN sales_closers sc ON sc.id = o.sale_made_by_id
      LEFT JOIN order_levels ol ON ol.id = o.level_id
      ${whereClause}
      ORDER BY o.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      [...params, limitNum, offset]
    );
    console.log('[GET /orders] Results count:', ordersResult.rows.length);

    const countResult = await query(
      `SELECT COUNT(DISTINCT o.id) as count
       FROM orders o
       LEFT JOIN order_videos ov ON ov.order_id = o.id
       ${whereClause}`,
      params
    );

    const orders = ordersResult.rows.map((row) => ({
      id: row.id,
      orderNumber: row.order_number,
      clientName: row.client_name,
      clientLogo: row.client_logo,
      fiverrUsername: row.fiverr_username,
      saleDate: row.sale_date,
      orderDate: row.order_date,
      accountId: row.account_id,
      account: row.account_id
        ? { id: row.account_id, name: row.account_name, username: row.account_username }
        : null,
      videoQuantity: row.video_quantity,
      totalVideos: row.video_quantity,
      videos: row.videos || [],
      saleMadeById: row.sale_made_by_id,
      saleMadeBy: row.sale_made_by_id ? { id: row.sale_made_by_id, name: row.sale_made_by_name } : null,
      levelId: row.level_id,
      level: row.level_id
        ? { id: row.level_id, name: row.level_name, category: row.level_category }
        : null,
      price: parseFloat(row.price),
      assignedEditorId: row.assigned_editor_id,
      assignedEditor: row.assigned_editor_id
        ? { id: row.assigned_editor_id, name: row.assigned_editor_name, avatarColor: row.assigned_editor_avatar }
        : null,
      status: row.status,
      startDate: row.start_date,
      editorDeliveryDate: row.editor_delivery_date,
      maxDeliveryDate: row.max_delivery_date,
      deadline: row.deadline,
      actualDeliveryDate: row.actual_delivery_date,
      notes: row.notes,
      styleIds: row.style_ids || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    res.json({
      orders,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: parseInt(countResult.rows[0].count, 10),
      },
    });
  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single order by ID
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Editor role can only see their assigned orders
    if (req.user!.role === 'editor') {
      const checkResult = await query(
        'SELECT id FROM orders WHERE id = $1 AND (assigned_editor_id = $2 OR EXISTS (SELECT 1 FROM order_videos WHERE order_id = $1 AND assigned_editor_id = $2))',
        [id, req.user!.id]
      );

      if (checkResult.rows.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }
    }

    const result = await query(
      `SELECT 
        o.*,
        u.name as assigned_editor_name,
        u.avatar_color as assigned_editor_avatar,
        fa.name as account_name,
        fa.username as account_username,
        sc.name as sale_made_by_name,
        ol.name as level_name,
        ol.category as level_category,
        (
          SELECT json_agg(json_build_object('id', vs.id, 'name', vs.name, 'color', vs.color))
          FROM order_video_styles ovs
          JOIN video_styles vs ON vs.id = ovs.style_id
          WHERE ovs.order_id = o.id
        ) as style_ids,
        (
          SELECT COALESCE(
            json_agg(
              json_build_object(
                'id', ov.id,
                'videoNumber', ov.video_number,
                'status', ov.status,
                'assignedEditorId', ov.assigned_editor_id,
                'startEditingDate', ov.start_editing_date,
                'editorDeliveryDate', ov.editor_delivery_date,
                'maxDeliveryDate', ov.max_delivery_date,
                'deliveryFileLink', ov.delivery_file_link,
                'requirementsFileLink', ov.requirements_file_link,
                'videoNote', ov.video_note,
                'styleIds', (
                  SELECT COALESCE(
                    json_agg(json_build_object('id', vs.id, 'name', vs.name, 'color', vs.color)),
                    '[]'::json
                  )
                  FROM order_video_video_styles ovvs
                  JOIN video_styles vs ON vs.id = ovvs.style_id
                  WHERE ovvs.video_id = ov.id
                )
              )
              ORDER BY ov.video_number
            ),
            '[]'::json
          )
          FROM order_videos ov
          WHERE ov.order_id = o.id
        ) as videos
      FROM orders o
      LEFT JOIN users u ON u.id = o.assigned_editor_id
      LEFT JOIN fiverr_accounts fa ON fa.id = o.account_id
      LEFT JOIN sales_closers sc ON sc.id = o.sale_made_by_id
      LEFT JOIN order_levels ol ON ol.id = o.level_id
      WHERE o.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const row = result.rows[0];
    const order = {
      id: row.id,
      orderNumber: row.order_number,
      clientName: row.client_name,
      clientLogo: row.client_logo,
      fiverrUsername: row.fiverr_username,
      saleDate: row.sale_date,
      orderDate: row.order_date,
      accountId: row.account_id,
      account: row.account_id
        ? { id: row.account_id, name: row.account_name, username: row.account_username }
        : null,
      videoQuantity: row.video_quantity,
      saleMadeById: row.sale_made_by_id,
      saleMadeBy: row.sale_made_by_id ? { id: row.sale_made_by_id, name: row.sale_made_by_name } : null,
      levelId: row.level_id,
      level: row.level_id
        ? { id: row.level_id, name: row.level_name, category: row.level_category }
        : null,
      price: parseFloat(row.price),
      assignedEditorId: row.assigned_editor_id,
      assignedEditor: row.assigned_editor_id
        ? { id: row.assigned_editor_id, name: row.assigned_editor_name, avatarColor: row.assigned_editor_avatar }
        : null,
      status: row.status,
      startDate: row.start_date,
      editorDeliveryDate: row.editor_delivery_date,
      maxDeliveryDate: row.max_delivery_date,
      deadline: row.deadline,
      actualDeliveryDate: row.actual_delivery_date,
      notes: row.notes,
      styleIds: row.style_ids || [],
      videos: row.videos || [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };

    res.json(order);
  } catch (error) {
    console.error('Get order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create order
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    console.log('[createOrder] Received body:', JSON.stringify(req.body, null, 2));
    const data = createOrderSchema.parse(req.body);

    const order = await transaction(async (client) => {
      // Insert order
      const orderResult = await client.query(
        `INSERT INTO orders (
          order_number, client_name, client_logo, fiverr_username, sale_date, order_date,
          account_id, video_quantity, sale_made_by_id, level_id, price, assigned_editor_id,
          status, start_date, editor_delivery_date, max_delivery_date, deadline,
          actual_delivery_date, notes
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
        RETURNING *`,
        [
          data.orderNumber,
          data.clientName,
          data.clientLogo || null,
          data.fiverrUsername || null,
          data.saleDate,
          data.orderDate,
          (data.accountId && uuidRe.test(data.accountId)) ? data.accountId : null,
          data.videoQuantity,
          (data.saleMadeById && uuidRe.test(data.saleMadeById)) ? data.saleMadeById : null,
          (data.levelId && uuidRe.test(data.levelId)) ? data.levelId : null,
          data.price,
          (data.assignedEditorId && uuidRe.test(data.assignedEditorId)) ? data.assignedEditorId : null,
          data.status,
          data.startDate,
          data.editorDeliveryDate,
          data.maxDeliveryDate,
          data.deadline,
          data.actualDeliveryDate || null,
          data.notes || null,
        ]
      );

      const order = orderResult.rows[0];

      // Insert order styles (valid UUIDs only)
      const validOrderStyleIds = (data.styleIds ?? []).filter((id) => uuidRe.test(id));
      if (validOrderStyleIds.length > 0) {
        await client.query(
          `INSERT INTO order_video_styles (order_id, style_id)
           SELECT $1, unnest($2::uuid[])`,
          [order.id, validOrderStyleIds]
        );
      }

      // Insert videos
      if (data.videos && data.videos.length > 0) {
        for (const video of data.videos) {
          const videoResult = await client.query(
            `INSERT INTO order_videos (
              order_id, video_number, status, assigned_editor_id,
              start_editing_date, editor_delivery_date, max_delivery_date,
              delivery_file_link, requirements_file_link, video_note
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
            RETURNING id`,
            [
              order.id,
              video.videoNumber,
              video.status,
              uuidRe.test(video.assignedEditorId ?? '') ? video.assignedEditorId : null,
              video.startEditingDate || null,
              video.editorDeliveryDate || null,
              video.maxDeliveryDate || null,
              video.deliveryFileLink || null,
              video.requirementsFileLink || null,
              video.videoNote || null,
            ]
          );

          const videoId = videoResult.rows[0].id;

          // Insert video styles (valid UUIDs only)
          const validVideoStyleIds = (video.styleIds ?? []).filter((id) => uuidRe.test(id));
          if (validVideoStyleIds.length > 0) {
            await client.query(
              `INSERT INTO order_video_video_styles (video_id, style_id)
               SELECT $1, unnest($2::uuid[])`,
              [videoId, validVideoStyleIds]
            );
          }
        }
      }

      return order;
    });

    res.status(201).json({ id: order.id, orderNumber: order.order_number, order_number: order.order_number });
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('[createOrder] Validation errors:', JSON.stringify(error.errors, null, 2));
      return res.status(400).json({ error: error.errors });
    }
    if ((error as any).code === '23505') {
      return res.status(400).json({ error: 'Order number already exists' });
    }
    console.error('Create order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update order
router.patch('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const data = updateOrderSchema.parse(req.body);

    // Editor role can only update their assigned orders
    if (req.user!.role === 'editor') {
      const checkResult = await query(
        'SELECT id FROM orders WHERE id = $1 AND (assigned_editor_id = $2 OR EXISTS (SELECT 1 FROM order_videos WHERE order_id = $1 AND assigned_editor_id = $2))',
        [id, req.user!.id]
      );

      if (checkResult.rows.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }
    }

    const order = await transaction(async (client) => {
      // Update order
      const fields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      Object.entries(data).forEach(([key, value]) => {
        if (key !== 'styleIds' && key !== 'videos' && value !== undefined) {
          const dbKey = key.replace(/([A-Z])/g, '_$1').toLowerCase();
          fields.push(`${dbKey} = $${paramIndex}`);
          values.push(value);
          paramIndex++;
        }
      });

      if (fields.length > 0) {
        fields.push('updated_at = CURRENT_TIMESTAMP');
        values.push(id);

        await client.query(
          `UPDATE orders SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
          values
        );
      }

      // Update styles
      if (data.styleIds !== undefined) {
        await client.query('DELETE FROM order_video_styles WHERE order_id = $1', [id]);

        if (data.styleIds && data.styleIds.length > 0) {
          await client.query(
            `INSERT INTO order_video_styles (order_id, style_id)
             SELECT $1, unnest($2::uuid[])`,
            [id, data.styleIds]
          );
        }
      }

      // Update videos
      if (data.videos !== undefined) {
        await client.query('DELETE FROM order_videos WHERE order_id = $1', [id]);

        if (data.videos && data.videos.length > 0) {
          for (const video of data.videos) {
            const videoResult = await client.query(
              `INSERT INTO order_videos (
                order_id, video_number, status, assigned_editor_id,
                start_editing_date, editor_delivery_date, max_delivery_date,
                delivery_file_link, requirements_file_link, video_note
              ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
              RETURNING id`,
              [
                id,
                video.videoNumber,
                video.status,
                video.assignedEditorId || null,
                video.startEditingDate || null,
                video.editorDeliveryDate || null,
                video.maxDeliveryDate || null,
                video.deliveryFileLink || null,
                video.requirementsFileLink || null,
                video.videoNote || null,
              ]
            );

            const videoId = videoResult.rows[0].id;

            if (video.styleIds && video.styleIds.length > 0) {
              await client.query(
                `INSERT INTO order_video_video_styles (video_id, style_id)
                 SELECT $1, unnest($2::uuid[])`,
                [videoId, video.styleIds]
              );
            }
          }
        }
      }

      const result = await client.query('SELECT * FROM orders WHERE id = $1', [id]);
      return result.rows[0];
    });

    res.json({ id: order.id, orderNumber: order.order_number });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    console.error('Update order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete order
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    // Only admin can delete orders
    if (req.user!.role !== 'admin') {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const result = await query('DELETE FROM orders WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.status(204).send();
  } catch (error) {
    console.error('Delete order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
