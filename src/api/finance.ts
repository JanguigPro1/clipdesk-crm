/**
 * Finance API module - expenses and incomes
 */
import { apiFetch } from './client';
import { snakeToCamel, camelToSnake } from './_map';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  categoryId: string | null;
  category: { id: string; name: string; color: string } | null;
  date: string;
  notes: string | null;
  createdAt: string;
}

export interface Income {
  id: string;
  title: string;
  amount: number;
  categoryId: string | null;
  category: { id: string; name: string; color: string } | null;
  date: string;
  notes: string | null;
  createdAt: string;
}

export interface ListFinanceParams {
  startDate?: string;
  endDate?: string;
  categoryId?: string;
}

async function list<T>(
  endpoint: string,
  params?: ListFinanceParams
): Promise<T[]> {
  const searchParams = new URLSearchParams();
  
  if (params?.startDate) searchParams.set('startDate', params.startDate);
  if (params?.endDate) searchParams.set('endDate', params.endDate);
  if (params?.categoryId) searchParams.set('categoryId', params.categoryId);
  
  const queryString = searchParams.toString();
  const path = `${endpoint}${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiFetch<any[]>(path);
  return response.map(item => snakeToCamel(item)) as T[];
}

async function create<T extends { id: string; createdAt: string }>(
  endpoint: string,
  payload: Omit<T, 'id' | 'createdAt' | 'category'>
): Promise<T> {
  const response = await apiFetch<any>(endpoint, {
    method: 'POST',
    body: camelToSnake(payload),
  });
  return snakeToCamel(response) as T;
}

async function update<T extends { id: string; createdAt: string }>(
  endpoint: string,
  id: string,
  patch: Partial<T>
): Promise<T> {
  const response = await apiFetch<any>(`${endpoint}/${id}`, {
    method: 'PATCH',
    body: camelToSnake(patch),
  });
  return snakeToCamel(response) as T;
}

async function remove(endpoint: string, id: string): Promise<void> {
  await apiFetch(`${endpoint}/${id}`, {
    method: 'DELETE',
  });
}

// Expenses
export const expenses = {
  list: (params?: ListFinanceParams) => list<Expense>('/api/expenses', params),
  create: (payload: Omit<Expense, 'id' | 'createdAt' | 'category'>) =>
    create<Expense>('/api/expenses', payload),
  update: (id: string, patch: Partial<Expense>) =>
    update<Expense>('/api/expenses', id, patch),
  remove: (id: string) => remove('/api/expenses', id),
};

// Incomes
export const incomes = {
  list: (params?: ListFinanceParams) => list<Income>('/api/incomes', params),
  create: (payload: Omit<Income, 'id' | 'createdAt' | 'category'>) =>
    create<Income>('/api/incomes', payload),
  update: (id: string, patch: Partial<Income>) =>
    update<Income>('/api/incomes', id, patch),
  remove: (id: string) => remove('/api/incomes', id),
};

// Category helpers (reuse settings module)
export { expenseCategories, incomeCategories } from './settings';
