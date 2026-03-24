import api from './axios';

export interface SaleReturnItem {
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

export interface SaleReturn {
    id: number;
    warehouse_id: number;
    customer_id: number | null;
    sale_id?: number | null;
    sale?: {
        id: number;
        reference_no: string;
    } | null;
    user_id: number;
    type: number;
    reference_no: string;
    grand_total: number;
    note?: string | null;
    items?: SaleReturnItem[];
    warehouse?: {
        id: number;
        name: string;
    };
    customer?: {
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

export interface SaleReturnListResponse {
    success: boolean;
    data: {
        data: SaleReturn[];
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
}

export interface SaleReturnResponse {
    success: boolean;
    message?: string;
    data?: SaleReturn;
    errors?: Record<string, string[]>;
}

export interface CreateSaleReturnData {
    sale_id?: number | null;
    warehouse_id: number;
    /** Use null for walk-in when returning against a sale; otherwise set customer id. */
    customer_id: number | null;
    reference_no?: string;
    note?: string;
    items: SaleReturnItem[];
}

class SaleReturnService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        warehouse_id?: number;
        customer_id?: number;
        date_from?: string;
        date_to?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<SaleReturnListResponse> {
        try {
            const response = await api.get<SaleReturnListResponse>('/sale-returns', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch sale returns',
                }
            );
        }
    }

    async get(id: number): Promise<SaleReturnResponse> {
        try {
            const response = await api.get<SaleReturnResponse>(`/sale-returns/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch sale return',
                }
            );
        }
    }

    async create(data: CreateSaleReturnData): Promise<SaleReturnResponse> {
        try {
            const response = await api.post<SaleReturnResponse>('/sale-returns', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create sale return',
                }
            );
        }
    }

    async delete(id: number): Promise<SaleReturnResponse> {
        try {
            const response = await api.delete<SaleReturnResponse>(`/sale-returns/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete sale return',
                }
            );
        }
    }
}

const saleReturnService = new SaleReturnService();
export default saleReturnService;

