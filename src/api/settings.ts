/**
 * Settings API module - manages statuses, styles, accounts, closers, levels, categories
 */
import { apiFetch } from './client';
import { snakeToCamel, camelToSnake } from './_map';
import type { OrderStatusConfig, OrderStyle, OrderLevel } from '../types';

export type SettingResource =
  | 'statuses'
  | 'styles'
  | 'accounts'
  | 'closers'
  | 'levels'
  | 'expenseCategories'
  | 'incomeCategories';

export interface FiverrAccount {
  id: string;
  name: string;
  username: string;
  createdAt: string;
}

export interface SalesCloser {
  id: string;
  name: string;
  createdAt: string;
}

export interface ExpenseCategory {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface IncomeCategory {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

function getResourcePath(resource: SettingResource, id?: string): string {
  const basePaths: Record<SettingResource, string> = {
    statuses: '/api/settings/statuses',
    styles: '/api/settings/styles',
    accounts: '/api/settings/accounts',
    closers: '/api/settings/closers',
    levels: '/api/settings/levels',
    expenseCategories: '/api/settings/expense-categories',
    incomeCategories: '/api/settings/income-categories',
  };
  
  const basePath = basePaths[resource];
  return id ? `${basePath}/${id}` : basePath;
}

export async function list<T>(resource: SettingResource): Promise<T[]> {
  const response = await apiFetch<any[]>(getResourcePath(resource));
  return response.map(item => snakeToCamel(item)) as T[];
}

export async function create<T extends { id: string; createdAt: string }>(
  resource: SettingResource,
  payload: Omit<T, 'id' | 'createdAt'>
): Promise<T> {
  const response = await apiFetch<any>(getResourcePath(resource), {
    method: 'POST',
    body: camelToSnake(payload),
  });
  return snakeToCamel(response) as T;
}

export async function update<T extends { id: string; createdAt: string }>(
  resource: SettingResource,
  id: string,
  patch: Partial<T>
): Promise<T> {
  const response = await apiFetch<any>(getResourcePath(resource, id), {
    method: 'PATCH',
    body: camelToSnake(patch),
  });
  return snakeToCamel(response) as T;
}

export async function remove(resource: SettingResource, id: string): Promise<void> {
  await apiFetch(getResourcePath(resource, id), {
    method: 'DELETE',
  });
}

// Type-specific helpers
export const statuses = {
  list: () => list<OrderStatusConfig>('statuses'),
  create: (payload: Omit<OrderStatusConfig, 'id' | 'createdAt'>) => create<OrderStatusConfig>('statuses', payload),
  update: (id: string, patch: Partial<OrderStatusConfig>) => update<OrderStatusConfig>('statuses', id, patch),
  remove: (id: string) => remove('statuses', id),
};

export const styles = {
  list: () => list<OrderStyle>('styles'),
  create: (payload: Omit<OrderStyle, 'id' | 'createdAt'>) => create<OrderStyle>('styles', payload),
  update: (id: string, patch: Partial<OrderStyle>) => update<OrderStyle>('styles', id, patch),
  remove: (id: string) => remove('styles', id),
};

export const accounts = {
  list: () => list<FiverrAccount>('accounts'),
  create: (payload: Omit<FiverrAccount, 'id' | 'createdAt'>) => create<FiverrAccount>('accounts', payload),
  update: (id: string, patch: Partial<FiverrAccount>) => update<FiverrAccount>('accounts', id, patch),
  remove: (id: string) => remove('accounts', id),
};

export const closers = {
  list: () => list<SalesCloser>('closers'),
  create: (payload: Omit<SalesCloser, 'id' | 'createdAt'>) => create<SalesCloser>('closers', payload),
  update: (id: string, patch: Partial<SalesCloser>) => update<SalesCloser>('closers', id, patch),
  remove: (id: string) => remove('closers', id),
};

export const levels = {
  list: () => list<OrderLevel>('levels'),
  create: (payload: Omit<OrderLevel, 'id' | 'createdAt'>) => create<OrderLevel>('levels', payload),
  update: (id: string, patch: Partial<OrderLevel>) => update<OrderLevel>('levels', id, patch),
  remove: (id: string) => remove('levels', id),
};

export const expenseCategories = {
  list: () => list<ExpenseCategory>('expenseCategories'),
  create: (payload: Omit<ExpenseCategory, 'id' | 'createdAt'>) => create<ExpenseCategory>('expenseCategories', payload),
  update: (id: string, patch: Partial<ExpenseCategory>) => update<ExpenseCategory>('expenseCategories', id, patch),
  remove: (id: string) => remove('expenseCategories', id),
};

export const incomeCategories = {
  list: () => list<IncomeCategory>('incomeCategories'),
  create: (payload: Omit<IncomeCategory, 'id' | 'createdAt'>) => create<IncomeCategory>('incomeCategories', payload),
  update: (id: string, patch: Partial<IncomeCategory>) => update<IncomeCategory>('incomeCategories', id, patch),
  remove: (id: string) => remove('incomeCategories', id),
};
