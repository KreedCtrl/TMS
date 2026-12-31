import { askConfirm } from '../utils/feedback';

const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export interface OrderLogItem {
    id: number;
    orderId: number;
    user: string;
    userRole?: string;
    category: string;
    action: string;
    details: string;
    timestamp: string;
}

export interface PostalLookupResult {
    found: boolean;
    country: string;
    postalCode: string;
    city?: string | null;
    latitude?: number | null;
    longitude?: number | null;
}

export function parseApiError(err: unknown): string {
    if (err instanceof Error) {
        try {
            const parsed = JSON.parse(err.message);
            if (typeof parsed === 'string') return parsed;
            if (Array.isArray(parsed)) {
                return parsed.map((e: { msg?: string }) => e.msg || String(e)).join('; ');
            }
        } catch {
            return err.message;
        }
        return err.message;
    }
    return String(err);
}

export class ApiError extends Error {
    code?: string;

    constructor(message: string, code?: string) {
        super(message);
        this.code = code;
    }
}

/** Cere confirmare la suprapunerea orelor. Întoarce null dacă dispecerul renunță. */
export async function confirmOverlap<T>(send: (force: boolean) => Promise<T>): Promise<T | null> {
    try {
        return await send(false);
    } catch (err) {
        if (!(err instanceof ApiError) || err.code !== 'SCHEDULE_OVERLAP') throw err;
        const accepted = await askConfirm({
            title: 'Truck is already booked',
            message: err.message,
            confirmLabel: 'Assign anyway',
        });
        if (!accepted) return null;
        return send(true);
    }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, init);

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const detail = errorBody.detail ?? errorBody;
        const message =
            typeof detail === 'string'
                ? detail
                : Array.isArray(detail)
                  ? detail
                        .map((e: { msg?: string; loc?: unknown[] }) =>
                            [e.loc?.[e.loc.length - 1], e.msg].filter(Boolean).join(': ')
                        )
                        .join('; ')
                  : detail?.message || `Request failed: ${response.status}`;
        throw new ApiError(message, detail?.code);
    }

    return response.json();
}

export const api = {
    getHealth: () => request<{ status: string }>('/health'),
    getCustomers: () => request<any[]>('/customers/'),
    getDispatchers: () => request<any[]>('/dispatchers/'),
    getEquipmentTypes: () => request<any[]>('/equipment_types/'),
    getEquipment: () => request<any[]>('/equipment_types/'),
    getFreightTypes: () => request<any[]>('/freight_types/'),
    getLocations: (q = '', limit = 50) => {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        params.set('limit', String(limit));
        return request<any[]>(`/locations/?${params.toString()}`);
    },
    lookupPostalCode: (country: string, postalCode: string) => {
        const params = new URLSearchParams({
            country: country.trim().toUpperCase(),
            postal_code: postalCode.trim(),
        });
        return request<PostalLookupResult>(`/postal_lookup/?${params.toString()}`);
    },

    getOrders: (params?: Record<string, string>) => {
        const cleanParams: Record<string, string> = {};
        if (params) {
            for (const [k, v] of Object.entries(params)) {
                if (v !== undefined && v !== null && String(v).trim() !== '') {
                    cleanParams[k] = String(v).trim();
                }
            }
        }
        const qs = new URLSearchParams(cleanParams).toString();
        return request<any[]>(`/orders/${qs ? `?${qs}` : ''}`);
    },

    getOrder: (orderId: number) => request<any>(`/orders/${orderId}`),

    getOrderLogs: (orderId: number) => request<OrderLogItem[]>(`/orders/${orderId}/logs`),

    createOrder: async (payload: any, force = false) => {
        return request<any>(`/orders/${force ? '?force=true' : ''}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
    },

    updateOrder: async (orderId: number, payload: any, force = false) => {
        return request<any>(`/orders/${orderId}${force ? '?force=true' : ''}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
    },

    getResourceList: (category: string) => {
        return request<any[]>(`/${category}/`);
    },

    saveResource: async (category: string, payload: any) => {
        if (!payload.id || payload.id === -1) {
            const { id: _unusedId, ...dataToSend } = payload;
            return request<any>(`/${category}/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSend),
            });
        }
        return request<any>(`/${category}/${payload.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
    },

    deleteResource: (category: string, itemId: number) => {
        return request<any>(`/${category}/${itemId}`, {
            method: 'DELETE',
        });
    },

    assignOrderToUnit: (orderId: number, puId: number, force = false) => {
        return request<any>(`/orders/${orderId}/assign/${puId}${force ? '?force=true' : ''}`, { method: 'PUT' });
    },

    dispatchOrder: (orderId: number) => {
        return request<any>(`/orders/${orderId}/dispatch`, { method: 'PUT' });
    },

    unassignOrder: (orderId: number) => {
        return request<any>(`/orders/${orderId}/unassign`, { method: 'PUT' });
    },

    updateStopActuals: (stopId: number, actualIn: string | null, actualOut: string | null) => {
        return request<any>(`/stops/${stopId}/actuals`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                actual_in: actualIn?.trim() ? actualIn.trim() : null,
                actual_out: actualOut?.trim() ? actualOut.trim() : null,
            }),
        });
    },
};
