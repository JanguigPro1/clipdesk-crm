/**
 * Authentication API module
 */
import { apiFetch } from './client';
import { snakeToCamel, camelToSnake } from './_map';
import type { User, Role } from '../types';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  role: Role;
  avatarColor?: string;
  dayOff?: string;
  workingHours?: string;
}

export async function login(request: LoginRequest): Promise<LoginResponse> {
  const response = await apiFetch<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: request,
    auth: false,
  });
  
  return {
    token: response.token,
    user: snakeToCamel(response.user) as User,
  };
}

export async function me(): Promise<User> {
  // Backend returns the user object directly, not nested under { user: ... }
  const response = await apiFetch<any>('/api/auth/me');
  // Handle both { user: {...} } and direct object shapes
  const raw = response?.user ?? response;
  return snakeToCamel(raw) as User;
}

export async function listUsers(): Promise<User[]> {
  const response = await apiFetch<any[]>('/api/auth/users');
  return response.map(user => snakeToCamel(user)) as User[];
}

export async function createUser(request: CreateUserRequest): Promise<User> {
  const response = await apiFetch<any>('/api/auth/users', {
    method: 'POST',
    body: camelToSnake(request),
  });
  return snakeToCamel(response) as User;
}

export async function updateUser(
  id: string,
  patch: Partial<Omit<User, 'id' | 'email' | 'role' | 'createdAt'>>
): Promise<User> {
  const response = await apiFetch<any>(`/api/auth/users/${id}`, {
    method: 'PATCH',
    body: camelToSnake(patch),
  });
  return snakeToCamel(response) as User;
}

export async function deleteUser(id: string): Promise<void> {
  await apiFetch(`/api/auth/users/${id}`, { method: 'DELETE' });
}
