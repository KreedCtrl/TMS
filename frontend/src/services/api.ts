const API_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(`${API_URL}${path}`, init);

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        throw new Error(JSON.stringify(errorBody.detail || errorBody || `Request failed: ${response.status}`, null, 2));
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

    deleteResource: (category: string, itemId: number) => {
        return request<any>(`/${category}/${itemId}`, {
            method: 'DELETE',
        });
    },

    updateOrder: async (orderId: number, payload: any) => {
        return request<any>(`/orders/${orderId}`, {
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
            const { id, ...dataToSend } = payload;
            
            return request<any>(`/${category}/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dataToSend),
            });
        } 
        else {
            return request<any>(`/${category}/${payload.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
        }
    },
    
    assignOrderToUnit: (orderId: number, puId: number) => {
        return request<any>(`/orders/${orderId}/assign/${puId}`, { method: 'PUT' });
    },
    unassignOrder: (orderId: number) => {
        return request<any>(`/orders/${orderId}/unassign`, { method: 'PUT' });
    },
};

