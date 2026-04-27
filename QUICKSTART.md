# ClipDesk CRM - Quick Start Guide

## Overview

ClipDesk is a complete CRM system for video editing agencies with:
- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Node.js + Express + PostgreSQL
- **Features**: Orders, Expenses, Incomes, Calendar, Analytics, User Management

---

## Backend Setup

### 1. Navigate to backend folder

```bash
cd backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create PostgreSQL database

```bash
createdb clipdesk_crm
```

Or using psql:
```sql
CREATE DATABASE clipdesk_crm;
```

### 4. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your database credentials:
```env
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/clipdesk_crm
JWT_SECRET=your-super-secret-key-change-this
```

### 5. Run migrations

```bash
npm run migrate
```

### 6. Seed default data

```bash
npm run seed
```

This creates:
- Admin user: `admin@clipdesk.io` / `admin123`
- Manager user: `manager@clipdesk.io` / `manager123`
- Editor users: `youssef@`, `othman@`, `saad@`, `mohamed@`, `adam@` / `editor123`
- All default categories, statuses, styles, and levels

### 7. Start the server

```bash
npm run dev
```

Server will run on: `http://localhost:3000`

---

## Frontend Setup

### 1. Navigate to project root (if in backend folder)

```bash
cd ..
```

### 2. Install dependencies (if not already installed)

```bash
npm install
```

### 3. Update frontend API configuration

Create or update `frontend/.env`:
```env
VITE_API_URL=http://localhost:3000/api
```

### 4. Start the frontend

```bash
npm run dev
```

Frontend will run on: `http://localhost:5173`

---

## Testing the API

### Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@clipdesk.io","password":"admin123"}'
```

### Get Orders (with token)

```bash
curl http://localhost:3000/api/orders \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@clipdesk.io | admin123 |
| Manager | manager@clipdesk.io | manager123 |
| Editor | youssef@clipdesk.io | editor123 |
| Editor | othman@clipdesk.io | editor123 |
| Editor | saad@clipdesk.io | editor123 |
| Editor | mohamed@clipdesk.io | editor123 |
| Editor | adam@clipdesk.io | editor123 |
| Manager | saad.manager@clipdesk.io | manager123 |
| Manager | bilal@clipdesk.io | manager123 |
| Manager | badr@clipdesk.io | manager123 |

---

## API Documentation

See `backend/README.md` for complete API documentation.

### Key Endpoints

- **Auth**: `/api/auth/*`
- **Orders**: `/api/orders/*`
- **Expenses**: `/api/expenses/*`
- **Incomes**: `/api/incomes/*`

---

## Troubleshooting

### Database connection error

Make sure PostgreSQL is running:
```bash
# macOS
brew services start postgresql

# Linux
sudo systemctl start postgresql

# Windows
net start postgresql
```

### Port already in use

Change the port in `backend/.env`:
```env
PORT=3001
```

### Migration errors

Drop and recreate the database:
```bash
dropdb clipdesk_crm
createdb clipdesk_crm
npm run migrate
npm run seed
```

---

## Next Steps

1. Login to the frontend with admin credentials
2. Create additional users from Settings
3. Start creating orders, expenses, and incomes
4. Customize brand settings from Settings page
5. Configure your team's day-off schedule

---

## Production Deployment

### Backend

1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET`
3. Configure PostgreSQL with SSL
4. Use PM2 or similar process manager

```bash
npm install -g pm2
npm run build
pm2 start dist/server.js --name clipdesk-api
```

### Frontend

1. Update `VITE_API_URL` to production API URL
2. Build the frontend

```bash
npm run build
```

3. Serve the `dist` folder with nginx, Vercel, Netlify, etc.

---

## Support

For issues or questions, check:
- `backend/README.md` - Backend documentation
- `backend/src/routes/*` - API implementation
- `src/pages/*` - Frontend pages
