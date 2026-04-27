/**
 * Analytics API module
 */
import { apiFetch } from './client';

export interface DashboardMetrics {
  monthlyRevenue: number;
  weeklyRevenue: number;
  totalSales: number;
  monthCompleted: number;
  monthCanceled: number;
  monthExpenses: number;
  monthIncomes: number;
  totalExpenses: number;
  totalIncomes: number;
  total: number;
  active: number;
  delayed: number;
  completed: number;
  expectedMonthlyProfit: number;
  monthCompletedRevenue: number;
}

export async function dashboard(month?: string): Promise<DashboardMetrics> {
  const searchParams = new URLSearchParams();
  if (month) searchParams.set('month', month);
  
  const queryString = searchParams.toString();
  const path = `/api/analytics/dashboard${queryString ? `?${queryString}` : ''}`;
  
  return apiFetch<DashboardMetrics>(path);
}
