import api from './axios';

export interface PurchaseReturnItem {
    id?: number;
    product_id: number;
    quantity: number;
    total: number;
    product?: {
        id: number;
        name: string;
        code: string;
        unit?: {
            id: number;
            name: string;
            short_name: string;
        };
    };
}

export interface PurchaseReturn {
    id: number;
    warehouse_id: number;
    supplier_id: number;
    purchase_id?: number | null;
    purchase?: {
        id: number;
        reference_no: string;
    } | null;
    user_id: number;
    type: number;
    reference_no: string;
    grand_total: number;
    note?: string | null;
    items?: PurchaseReturnItem[];
    warehouse?: {
        id: number;
        name: string;
    };
    supplier?: {
        id: number;
        name: string;
    };
    user?: {
        id: number;
        name: string;
    };
    created_at?: string;
    updated_at?: string;
}

export interface PurchaseReturnListResponse {
    success: boolean;
    data: PurchaseReturn[] | {
        data: PurchaseReturn[];
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
    meta?: {
        current_page: number;
        from: number;
        last_page: number;
        per_page: number;
        to: number;
        total: number;
    };
}

export interface PurchaseReturnResponse {
    success: boolean;
    message?: string;
    data?: PurchaseReturn;
    errors?: Record<string, string[]>;
}

export interface CreatePurchaseReturnData {
    purchase_id?: number | null;
    warehouse_id: number;
    supplier_id: number;
    reference_no?: string;
    note?: string;
    items: PurchaseReturnItem[];
}

class PurchaseReturnService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        warehouse_id?: number;
        supplier_id?: number;
        date_from?: string;
        date_to?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<PurchaseReturnListResponse> {
        try {
            const response = await api.get<PurchaseReturnListResponse>('/purchase-returns', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch purchase returns',
                }
            );
        }
    }

    async get(id: number): Promise<PurchaseReturnResponse> {
        try {
            const response = await api.get<PurchaseReturnResponse>(`/purchase-returns/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch purchase return',
                }
            );
        }
    }

    async create(data: CreatePurchaseReturnData): Promise<PurchaseReturnResponse> {
        try {
            const response = await api.post<PurchaseReturnResponse>('/purchase-returns', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create purchase return',
                }
            );
        }
    }

    async delete(id: number): Promise<PurchaseReturnResponse> {
        try {
            const response = await api.delete<PurchaseReturnResponse>(`/purchase-returns/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete purchase return',
                }
            );
        }
    }
}

const purchaseReturnService = new PurchaseReturnService();
export default purchaseReturnService;

