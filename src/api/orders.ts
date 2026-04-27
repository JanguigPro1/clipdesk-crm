/**
 * Orders API module
 */
import { apiFetch } from './client';
import type { Order } from '../types';

export interface ListOrdersParams {
  page?: number;
  limit?: number;
  status?: string;
  editorId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface ListOrdersResponse {
  orders: Order[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface CreateOrderRequest extends Omit<Order, 'id' | 'createdAt' | 'updatedAt'> {
  orderNumber: string;
}

export async function list(params?: ListOrdersParams): Promise<ListOrdersResponse> {
  const searchParams = new URLSearchParams();
  
  if (params?.page) searchParams.set('page', params.page.toString());
  if (params?.limit) searchParams.set('limit', params.limit.toString());
  if (params?.status) searchParams.set('status', params.status);
  if (params?.editorId) searchParams.set('editorId', params.editorId);
  if (params?.startDate) searchParams.set('startDate', params.startDate);
  if (params?.endDate) searchParams.set('endDate', params.endDate);
  if (params?.search) searchParams.set('search', params.search);
  
  const queryString = searchParams.toString();
  const path = `/api/orders${queryString ? `?${queryString}` : ''}`;
  
  const response = await apiFetch<any>(path);
  
  return {
    orders: response.orders as Order[],
    pagination: response.pagination,
  };
}

export async function get(id: string): Promise<Order> {
  const response = await apiFetch<any>(`/api/orders/${id}`);
  return response as Order;
}

export async function create(request: CreateOrderRequest): Promise<{ id: string; orderNumber: string }> {
  // Backend Zod schema expects camelCase directly — do NOT convert to snake_case here.
  // Strip video IDs so backend generates UUIDs.
  const payload = {
    ...request,
    // Guarantee orderNumber is always present (form stores it as `id`)
    orderNumber: request.orderNumber || (request as any).id,
    videos: request.videos?.map(v => {
      const { id: _id, ...rest } = v as any;
      return rest;
    }),
  };

  const response = await apiFetch<any>('/api/orders', {
    method: 'POST',
    body: payload,
  });

  // Backend returns { id: uuid, orderNumber: string }
  return {
    id: response.id ?? response.order_number ?? request.orderNumber,
    orderNumber: response.orderNumber ?? response.order_number ?? request.orderNumber,
  };
}

export async function update(
  id: string,
  patch: Partial<Omit<Order, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<{ id: string; orderNumber: string }> {
  // Backend Zod schema is partial of createOrderSchema — expects camelCase.
  const payload = {
    ...patch,
    videos: patch.videos?.map(v => {
      const { id: _id, ...rest } = v as any;
      return rest;
    }),
  };

  const response = await apiFetch<any>(`/api/orders/${id}`, {
    method: 'PATCH',
    body: payload,
  });

  return {
    id: response?.id ?? id,
    orderNumber: response?.orderNumber ?? response?.order_number ?? id,
  };
}

export async function updateVideo(
  orderId: string,
  videoId: string,
  patch: Partial<{
    status: string;
    assignedEditorId: string | null;
    startEditingDate: string | null;
    editorDeliveryDate: string | null;
    maxDeliveryDate: string | null;
    deliveryFileLink: string | null;
    requirementsFileLink: string | null;
    videoNote: string | null;
  }>
): Promise<void> {
  // Send camelCase directly (backend video patch route also expects camelCase)
  await apiFetch(`/api/orders/${orderId}/videos/${videoId}`, {
    method: 'PATCH',
    body: patch,
  });
}

export async function remove(id: string): Promise<void> {
  await apiFetch(`/api/orders/${id}`, {
    method: 'DELETE',
  });
}
