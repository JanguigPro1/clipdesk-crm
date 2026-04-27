/**
 * API Client for ClipDesk Backend
 * Handles authentication, error handling, and base URL configuration
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const TOKEN_KEY = 'clipdesk:token';

export function apiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${API_URL}${cleanPath}`;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  data?: { error: string };
  
  constructor(message: string, status: number, data?: { error: string }) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    auth?: boolean;
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  const token = getToken();
  if (auth && token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const response = await fetch(apiUrl(path), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  
  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }
  
  // Handle errors
  if (!response.ok) {
    let data;
    try {
      data = await response.json();
    } catch {
      data = { error: response.statusText };
    }
    
    // Handle 401 Unauthorized - clear token and dispatch event
    if (response.status === 401) {
      setToken(null);
      window.dispatchEvent(new CustomEvent('clipdesk:unauthorized'));
    }
    
    throw new ApiError(data.error || 'Request failed', response.status, data);
  }
  
  return response.json();
}

// Listen for unauthorized events
window.addEventListener('clipdesk:unauthorized', () => {
  console.log('Unauthorized - token cleared');
});
