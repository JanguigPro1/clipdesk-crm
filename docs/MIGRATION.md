# Frontend to Backend Migration Guide

## Status: PARTIAL - API Client Ready, Context Migration In Progress

This document describes the migration from localStorage-based frontend to backend API integration.

## What's Done ✅

1. **API Client Modules** (`src/api/`):
   - `client.ts` - Base HTTP client with JWT auth, error handling, 401 interceptor
   - `auth.ts` - Login, user CRUD
   - `orders.ts` - Orders CRUD with videos
   - `settings.ts` - Statuses, styles, accounts, closers, levels, categories
   - `finance.ts` - Expenses and incomes
   - `analytics.ts` - Dashboard metrics
   - `_map.ts` - snake_case ↔ camelCase mapping utilities

2. **Type Updates**:
   - Removed `password` field from `User` interface
   - All types aligned with backend schema

3. **Local Preferences** (`src/store/prefs.ts`):
   - Theme (light/dark)
   - Brand name and tagline
   - These remain in localStorage (UI preferences per user/browser)

4. **Environment**:
   - `.env.example` with `VITE_API_URL`
   - `src/vite-env.d.ts` for TypeScript support

## What's In Progress 🚧

**AppContext Refactor** (`src/store/AppContext.tsx`):
- ✅ API imports and type definitions
- ✅ Bootstrap function to load data after login
- ✅ Token-based auth flow
- ✅ Unauthorized event handling
- ⚠️ Some mutations need async/await fixes
- ⚠️ Components using old API signatures need updates

## What Needs Manual Migration ⚠️

### Components That Need Updates:

1. **`src/components/Layout.tsx`**:
   - Remove `notifications`, `markAllRead` (notifications are client-side only)
   - Remove `brandName`, `brandTagline` (use prefs.ts instead)
   - Fix type errors on line 41, 264

2. **`src/components/OrderForm.tsx`**:
   - Update `createOrder` call to use `orderNumber` field
   - Handle async result properly (await the promise)

3. **`src/pages/Settings.tsx`**:
   - Remove `import { db } from '../store/db'`
   - Import `getBrandName`, `setBrandName`, etc. from `prefs.ts`
   - Update `createUser` to include `avatarColor`
   - Fix async mutations (await promises)

4. **`src/pages/OrderDetails.tsx`** and **`src/pages/Orders.tsx`**:
   - Replace `updateVideoStatus` with `updateVideo`
   - Update to use new API signature

5. **`src/pages/Expenses.tsx`** and **`src/pages/Incomes.tsx`**:
   - Fix category ID null handling (line 265, 166)

### Steps to Complete Migration:

1. **Update vite.config.ts**:
   ```ts
   // REMOVE viteSingleFile() from plugins array
   // This allows proper multi-file build for deployment
   ```

2. **Update package.json**:
   ```json
   // REMOVE from devDependencies:
   "vite-plugin-singlefile": "^2.3.0"
   ```

3. **Fix AppContext mutations**:
   - All `createXxx`, `updateXxx`, `deleteXxx` should be async
   - Components calling them should await or handle promises

4. **Update each component** listed above

5. **Test flow**:
   ```bash
   # Terminal 1 - Backend
   cd backend
   npm install
   createdb clipdesk
   psql clipdesk < db/schema.sql
   psql clipdesk < db/seed.sql
   cp .env.example .env
   # Edit .env with JWT_SECRET
   npm run dev
   
   # Terminal 2 - Frontend
   cp .env.example .env
   npm install
   npm run dev
   ```

6. **Verify**:
   - Login with `admin@clipdesk.io` / `admin123`
   - Orders load from API
   - Create order → appears in database
   - Logout → token cleared
   - Refresh → stays logged in (JWT persistence)

## API Endpoints Reference

Base URL: `http://localhost:4000/api`

### Auth
- `POST /auth/login` - `{ email, password }` → `{ token, user }`
- `GET /auth/me` - Current user
- `GET /auth/users` - List users (admin/manager)
- `POST /auth/users` - Create user
- `PATCH /auth/users/:id` - Update user

### Orders
- `GET /orders` - List (with filters: page, limit, status, editorId, search, startDate, endDate)
- `GET /orders/:id` - Get single
- `POST /orders` - Create
- `PATCH /orders/:id` - Update
- `PATCH /orders/:orderId/videos/:videoId` - Update video
- `DELETE /orders/:id` - Delete (admin only)

### Settings
- `GET /settings/:resource` - List (statuses, styles, accounts, closers, levels, expense-categories, income-categories)
- `POST /settings/:resource` - Create
- `PATCH /settings/:resource/:id` - Update
- `DELETE /settings/:resource/:id` - Delete

### Finance
- `GET /expenses` - List (with filters)
- `POST /expenses` - Create
- `PATCH /expenses/:id` - Update
- `DELETE /expenses/:id` - Delete
- Same for `/incomes`

### Analytics
- `GET /analytics/dashboard?month=YYYY-MM` - Dashboard metrics

## Known Limitations

1. **DELETE user** - Backend endpoint not implemented yet
2. **Notifications** - Remain client-side only (not persisted across devices)
3. **Theme/Brand** - Remain in localStorage (per-user UI preferences)
4. **Analytics** - Currently calculated client-side (can switch to `/api/analytics/dashboard`)

## Rollback Plan

If issues occur, the old localStorage-based code is still functional. To rollback:
1. Restore `src/store/db.ts` from git
2. Revert `src/store/AppContext.tsx` to localStorage version
3. Remove `src/api/` directory
4. Restore `src/data/seed.ts`

## Next Steps

1. Complete AppContext mutation fixes
2. Update all components to use new async API
3. Test all CRUD operations
4. Deploy frontend and backend separately
5. Configure production environment variables
