# ClipDesk CRM Backend

Video Editing Agency CRM Backend API built with Node.js, Express, and PostgreSQL.

## Prerequisites

- Node.js 18+ 
- PostgreSQL 14+
- npm or yarn

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy the example environment file and update the values:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
PORT=3000
NODE_ENV=development

DATABASE_URL=postgresql://postgres:password@localhost:5432/clipdesk_crm

JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_EXPIRES_IN=7d

FRONTEND_URL=http://localhost:5173
```

### 3. Create database

```bash
createdb clipdesk_crm
```

### 4. Run migrations

```bash
npm run migrate
```

This will create all necessary tables and insert default data:
- Users table
- Orders, order videos, order styles
- Expenses and income categories
- Video styles
- Order statuses
- Brand settings

### 5. Start the server

Development mode (with hot reload):
```bash
npm run dev
```

Production mode:
```bash
npm run build
npm start
```

## API Endpoints

### Authentication

- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/users` - Create user (admin only)
- `GET /api/auth/users` - Get all users (admin/manager)
- `PATCH /api/auth/users/:id` - Update user
- `DELETE /api/auth/users/:id` - Delete user (admin only)

### Orders

- `GET /api/orders` - Get all orders (with filtering)
- `GET /api/orders/:id` - Get single order
- `POST /api/orders` - Create order
- `PATCH /api/orders/:id` - Update order
- `DELETE /api/orders/:id` - Delete order (admin only)

Query parameters for GET /api/orders:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 50)
- `status` - Filter by status
- `editorId` - Filter by assigned editor
- `startDate` - Filter by sale date start
- `endDate` - Filter by sale date end
- `search` - Search by order number or client name

### Expenses

- `GET /api/expenses` - Get all expenses
- `POST /api/expenses` - Create expense (admin/manager)
- `PATCH /api/expenses/:id` - Update expense (admin/manager)
- `DELETE /api/expenses/:id` - Delete expense (admin/manager)
- `GET /api/expenses/categories` - Get expense categories
- `POST /api/expenses/categories` - Create category (admin/manager)
- `PATCH /api/expenses/categories/:id` - Update category (admin/manager)
- `DELETE /api/expenses/categories/:id` - Delete category (admin/manager)

### Incomes

- `GET /api/incomes` - Get all incomes
- `POST /api/incomes` - Create income (admin/manager)
- `PATCH /api/incomes/:id` - Update income (admin/manager)
- `DELETE /api/incomes/:id` - Delete income (admin/manager)
- `GET /api/incomes/categories` - Get income categories
- `POST /api/incomes/categories` - Create category (admin/manager)
- `PATCH /api/incomes/categories/:id` - Update category (admin/manager)
- `DELETE /api/incomes/categories/:id` - Delete category (admin/manager)

## Authentication

All endpoints (except login) require a JWT token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## Role-based Access Control

- **admin**: Full access to all resources
- **manager**: Can manage orders, expenses, incomes (cannot delete users)
- **editor**: Can only view/edit their assigned orders

## Default Data

After running migrations, the database will include:

### Default Users
You need to create users via the API or frontend. No default admin user is created for security.

### Default Order Statuses
- Pending
- Editing
- Delivering
- Revision
- Complete
- Lead
- Canceled

### Default Expense Categories
- Software
- Freelancers
- Subscriptions
- Marketing
- Assets

### Default Income Categories
- Fiverr Orders
- Upsells
- Retainers
- Direct Clients
- Other

### Default Video Styles
- YouTube Long-form
- TikTok / Reels
- Cinematic Wedding
- Podcast Edit
- Gaming Highlights
- Real Estate Tour
- Product Promo
- Talking Head
- Documentary
- Music Video
- Course Lecture
- VSL / Sales Video

### Default Order Levels
- Level 1-4: Video Editing
- Level 5: Motion Graphics
- Level 6: AI UGC
- Level 7: AI Storytelling
- Level 8: AI Branding
- Level 9: AI Content Ads

## Development

### Project Structure

```
backend/
├── src/
│   ├── db/
│   │   ├── index.ts          # Database connection
│   │   └── migrate.ts        # Database migrations
│   ├── middleware/
│   │   └── auth.ts           # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.ts           # Authentication routes
│   │   ├── orders.ts         # Orders routes
│   │   ├── expenses.ts       # Expenses routes
│   │   └── incomes.ts        # Incomes routes
│   └── server.ts             # Main server file
├── .env                      # Environment variables
├── .env.example              # Example environment file
├── package.json
└── tsconfig.json
```

### Testing

Test the API using curl or tools like Postman/Insomnia.

Example login request:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@clipdesk.io","password":"admin123"}'
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Use a strong `JWT_SECRET`
3. Configure PostgreSQL connection with SSL
4. Set appropriate CORS origins
5. Use a process manager like PM2

```bash
npm install -g pm2
pm2 start dist/server.js --name clipdesk-api
```

## License

MIT
