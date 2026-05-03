const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, init);
    if (!response.ok) {
        const maybeJson = await response.json().catch(() => ({}));
        throw new Error(maybeJson.detail || `Request failed: ${response.status}`);
    }
    return response.json();
}

export const api = {
    getHealth: () => request<{ status: string }>('/health'),
    getCustomers: () => request<any[]>('/customers/'),
    getDispatchers: () => request<any[]>('/dispatchers/'),
    getEquipment: () => request<any[]>('/equipment/'),
    getFreightTypes: () => request<any[]>('/freight_types/'),
    getAssets: () => request<any[]>('/assets/'),
    getLocations: () => request<any[]>('/locations/'),
    getOrders: (params?: Record<string, string>) => {
        const query = params ? `?${new URLSearchParams(params).toString()}` : '';
        return request<any[]>(`/orders/${query}`);
    },
    getOrder: (orderId: number) => request<any>(`/orders/${orderId}`),

    createOrder: async (payload: any) => {
        return request<any>('/orders/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
    },

    updateOrder: async (orderId: number, payload: any) => {
        return request<any>(`/orders/${orderId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });
    },
};