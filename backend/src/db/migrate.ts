import pool from './index';

const migrations = [
  // Users table
  `CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'manager', 'editor')),
    avatar_color VARCHAR(50),
    day_off VARCHAR(20),
    working_hours VARCHAR(50),
    deleted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  `ALTER TABLE users ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE`,


  // Expense categories table
  `CREATE TABLE IF NOT EXISTS expense_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    color VARCHAR(7) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Income categories table
  `CREATE TABLE IF NOT EXISTS income_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    color VARCHAR(7) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Expenses table
  `CREATE TABLE IF NOT EXISTS expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    category_id UUID REFERENCES expense_categories(id) ON DELETE SET NULL,
    date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Incomes table
  `CREATE TABLE IF NOT EXISTS incomes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    category_id UUID REFERENCES income_categories(id) ON DELETE SET NULL,
    date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Fiverr accounts table
  `CREATE TABLE IF NOT EXISTS fiverr_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    username VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Sales closers table
  `CREATE TABLE IF NOT EXISTS sales_closers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Order levels table
  `CREATE TABLE IF NOT EXISTS order_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Video styles table
  `CREATE TABLE IF NOT EXISTS video_styles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    color VARCHAR(7) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Order statuses table
  `CREATE TABLE IF NOT EXISTS order_statuses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL UNIQUE,
    color VARCHAR(7) NOT NULL,
    tone VARCHAR(50) NOT NULL,
    is_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Orders table
  `CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    client_name VARCHAR(255) NOT NULL,
    client_logo TEXT,
    fiverr_username VARCHAR(255),
    sale_date DATE NOT NULL,
    order_date DATE NOT NULL,
    account_id UUID REFERENCES fiverr_accounts(id) ON DELETE SET NULL,
    video_quantity INTEGER DEFAULT 1,
    sale_made_by_id UUID REFERENCES sales_closers(id) ON DELETE SET NULL,
    level_id UUID REFERENCES order_levels(id) ON DELETE SET NULL,
    price DECIMAL(10, 2) NOT NULL,
    assigned_editor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(255) NOT NULL,
    start_date DATE NOT NULL,
    editor_delivery_date DATE NOT NULL,
    max_delivery_date DATE NOT NULL,
    deadline DATE NOT NULL,
    actual_delivery_date DATE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Order video styles junction table
  `CREATE TABLE IF NOT EXISTS order_video_styles (
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    style_id UUID REFERENCES video_styles(id) ON DELETE CASCADE,
    PRIMARY KEY (order_id, style_id)
  )`,

  // Order videos table
  `CREATE TABLE IF NOT EXISTS order_videos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    video_number VARCHAR(20) NOT NULL,
    status VARCHAR(255) NOT NULL,
    assigned_editor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    start_editing_date DATE,
    editor_delivery_date DATE,
    max_delivery_date DATE,
    delivery_file_link TEXT,
    requirements_file_link TEXT,
    video_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Order video styles junction table
  `CREATE TABLE IF NOT EXISTS order_video_video_styles (
    video_id UUID REFERENCES order_videos(id) ON DELETE CASCADE,
    style_id UUID REFERENCES video_styles(id) ON DELETE CASCADE,
    PRIMARY KEY (video_id, style_id)
  )`,

  // Brand settings table
  `CREATE TABLE IF NOT EXISTS brand_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL DEFAULT 'ClipDesk',
    subtitle VARCHAR(255) NOT NULL DEFAULT 'Agency CRM',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
  )`,

  // Create indexes for better performance
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_sale_date ON orders(sale_date)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_assigned_editor ON orders(assigned_editor_id)`,
  `CREATE INDEX IF NOT EXISTS idx_order_videos_order_id ON order_videos(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_order_videos_assigned_editor ON order_videos(assigned_editor_id)`,
  `CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date)`,
  `CREATE INDEX IF NOT EXISTS idx_incomes_date ON incomes(date)`,

  // Insert default brand settings
  `INSERT INTO brand_settings (name, subtitle) 
   VALUES ('ClipDesk', 'Agency CRM')
   ON CONFLICT DO NOTHING`,

  // Insert order statuses
  `INSERT INTO order_statuses (name, color, tone, is_completed) VALUES
    ('New Order',    '#3b82f6', 'blue',   false),
    ('In Progress',  '#f59e0b', 'yellow', false),
    ('Delivery',     '#f97316', 'yellow', false),
    ('Completed',    '#10b981', 'green',  true),
    ('Revision',     '#ef4444', 'red',    false),
    ('Canceled',     '#64748b', 'gray',   false)
    ON CONFLICT (name) DO NOTHING`,

  // Insert default expense categories
  `INSERT INTO expense_categories (name, color) VALUES
    ('Software', '#3b82f6'),
    ('Freelancers', '#8b5cf6'),
    ('Subscriptions', '#10b981'),
    ('Marketing', '#f97316'),
    ('Assets', '#ec4899')
    ON CONFLICT (name) DO NOTHING`,

  // Insert default income categories
  `INSERT INTO income_categories (name, color) VALUES
    ('Fiverr Orders', '#10b981'),
    ('Upsells', '#3b82f6'),
    ('Retainers', '#8b5cf6'),
    ('Direct Clients', '#f97316'),
    ('Other', '#64748b')
    ON CONFLICT (name) DO NOTHING`,

  // Insert order styles (Video + Image)
  `INSERT INTO video_styles (name, color, description) VALUES
    ('Video', '#3b82f6', 'Video editing and production'),
    ('Image', '#10b981', 'Image editing and design')
    ON CONFLICT (name) DO NOTHING`,

  // Insert order levels
  `INSERT INTO order_levels (name, category) VALUES
    ('Level 1', 'Video Editing'),
    ('Level 2', 'Video Editing'),
    ('Level 3', 'Video Editing'),
    ('Level 4', 'Video Editing'),
    ('Level 5', 'Motion Graphic'),
    ('Level 6', 'Ai UGC'),
    ('Level 7', 'Ai Story telling'),
    ('Level 8', 'Ai Branding'),
    ('Level 9', 'Ai Content')
    ON CONFLICT DO NOTHING`,

  // Insert Fiverr accounts
  `INSERT INTO fiverr_accounts (name, username) VALUES
    ('Limitless', 'limitless'),
    ('AFlution',  'aflution')
    ON CONFLICT DO NOTHING`,

  // Insert sales closers
  `INSERT INTO sales_closers (name) VALUES
    ('Janguig'),
    ('Bilal'),
    ('Saad')
    ON CONFLICT DO NOTHING`,
];

async function runMigrations() {
  console.log('🚀 Starting database migrations...');
  
  try {
    for (let i = 0; i < migrations.length; i++) {
      await pool.query(migrations[i]);
      console.log(`✅ Migration ${i + 1}/${migrations.length} completed`);
    }
    
    console.log('🎉 All migrations completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

runMigrations();
