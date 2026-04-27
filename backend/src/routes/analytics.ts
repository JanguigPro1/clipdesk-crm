import { Router, Response } from 'express';
import { query } from '../db/index.js';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', authenticate, requireRole('admin', 'manager'), async (req: AuthRequest, res: Response) => {
  try {
    const monthParam = String(req.query.month || '');
    const now = new Date();
    const target = /^\d{4}-\d{2}$/.test(monthParam)
      ? new Date(`${monthParam}-01T00:00:00`)
      : new Date(now.getFullYear(), now.getMonth(), 1);

    const monthStart = new Date(target.getFullYear(), target.getMonth(), 1);
    const nextMonthStart = new Date(target.getFullYear(), target.getMonth() + 1, 1);

    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const nextWeekStart = new Date(weekStart);
    nextWeekStart.setDate(weekStart.getDate() + 7);

    const ordersResult = await query('SELECT price, status, sale_date, created_at, actual_delivery_date, deadline FROM orders');
    const expensesResult = await query('SELECT amount, date FROM expenses');
    const incomesResult = await query('SELECT amount, date FROM incomes');

    const orders = ordersResult.rows.map((row) => ({
      price: parseFloat(row.price),
      status: String(row.status),
      saleDate: row.sale_date ? new Date(row.sale_date) : new Date(row.created_at),
      deadline: row.deadline ? new Date(row.deadline) : null,
      actualDeliveryDate: row.actual_delivery_date ? new Date(row.actual_delivery_date) : null,
    }));

    const expenses = expensesResult.rows.map((row) => ({ amount: parseFloat(row.amount), date: new Date(row.date) }));
    const incomes = incomesResult.rows.map((row) => ({ amount: parseFloat(row.amount), date: new Date(row.date) }));

    const isCanceled = (status: string) => status.toLowerCase().includes('cancel');
    const isCompleted = (status: string) => status.toLowerCase() === 'complete' || status.toLowerCase() === 'completed';
    const isDelayed = (order: typeof orders[number]) => {
      if (isCanceled(order.status) || isCompleted(order.status)) return false;
      if (!order.deadline) return false;
      return !order.actualDeliveryDate && new Date() > order.deadline;
    };
    const inMonth = (date: Date) => date >= monthStart && date < nextMonthStart;
    const inWeek = (date: Date) => date >= weekStart && date < nextWeekStart;

    const monthSalesOrders = orders.filter((o) => inMonth(o.saleDate));
    const weekSalesOrders = orders.filter((o) => inWeek(o.saleDate));

    const monthlyRevenue = monthSalesOrders.filter((o) => !isCanceled(o.status)).reduce((s, o) => s + o.price, 0);
    const monthCompletedRevenue = monthSalesOrders.filter((o) => isCompleted(o.status) && !isCanceled(o.status)).reduce((s, o) => s + o.price, 0);
    const weeklyRevenue = weekSalesOrders.filter((o) => !isCanceled(o.status)).reduce((s, o) => s + o.price, 0);

    const monthExpenses = expenses.filter((e) => inMonth(e.date)).reduce((s, e) => s + e.amount, 0);
    const monthIncomes = incomes.filter((i) => inMonth(i.date)).reduce((s, i) => s + i.amount, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const totalIncomes = incomes.reduce((s, i) => s + i.amount, 0);

    const totalSales = orders.filter((o) => !isCanceled(o.status)).length;
    const total = orders.length;
    const active = orders.filter((o) => !isCompleted(o.status) && !isCanceled(o.status)).length;
    const completed = orders.filter((o) => isCompleted(o.status)).length;
    const delayed = orders.filter((o) => isDelayed(o)).length;
    const monthCompleted = monthSalesOrders.filter((o) => isCompleted(o.status)).length;
    const monthCanceled = monthSalesOrders.filter((o) => isCanceled(o.status)).length;

    res.json({
      monthlyRevenue,
      weeklyRevenue,
      totalSales,
      monthCompleted,
      monthCanceled,
      monthExpenses,
      monthIncomes,
      totalExpenses,
      totalIncomes,
      total,
      active,
      delayed,
      completed,
      expectedMonthlyProfit: monthCompletedRevenue * 0.335,
      monthCompletedRevenue,
    });
  } catch (error) {
    console.error('Analytics dashboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
