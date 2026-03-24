import api from './axios';

export interface ItemExpense {
    expense_category_id: number;
    amount: number;
    note?: string;
}

export interface PurchaseItem {
    id?: number;
    product_id: number;
    quantity: number;
    net_unit_cost: number;
    sale_price?: number | null;
    total?: number;
    allocated_expense?: number;
    expenses?: ItemExpense[];
    product?: {
        id: number;
        name: string;
        code: string;
        cost_price?: number;
        sale_price?: number;
        unit?: {
            id: number;
            name: string;
            short_name: string;
        };
    };
}

export interface PurchaseExpense {
    expense_category_id: number;
    amount: number;
    note?: string;
    product_id?: number;
}

export interface Purchase {
    id: number;
    warehouse_id: number;
    supplier_id: number;
    user_id: number;
    date: string;
    reference_no: string;
    total_amount: number;
    discount: number;
    grand_total: number;
    paid_amount: number;
    payment_status: number;
    status: number;
    note?: string | null;
    items?: PurchaseItem[];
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
    expenses?: Array<{
        id: number;
        expense_category_id: number;
        amount: number;
        note?: string | null;
        product_id?: number | null;
        expense_category?: { id: number; name: string; code?: string | null };
    }>;
    include_expenses_in_product_cost?: boolean;
    created_at?: string;
    updated_at?: string;
}

export interface PurchaseListResponse {
    success: boolean;
    data: Purchase[] | {
        data: Purchase[];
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

export interface PurchaseResponse {
    success: boolean;
    message?: string;
    data?: Purchase;
    /** Product id → qty already returned against this purchase (purchase-linked returns). */
    returned_quantities?: Record<string, number>;
    errors?: Record<string, string[]>;
}

export interface CreatePurchaseData {
    warehouse_id: number;
    supplier_id: number;
    date: string;
    reference_no?: string;
    discount?: number;
    paid_amount?: number;
    status?: number;
    note?: string;
    items: PurchaseItem[];
    expense_allocation_method?: 'all' | 'product';
    expenses?: PurchaseExpense[];
    include_expenses_in_product_cost?: boolean;
}

class PurchaseService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        warehouse_id?: number;
        supplier_id?: number;
        payment_status?: number;
        status?: number;
        date_from?: string;
        date_to?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<PurchaseListResponse> {
        try {
            const response = await api.get<PurchaseListResponse>('/purchases', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch purchases',
                }
            );
        }
    }

    async get(id: number): Promise<PurchaseResponse> {
        try {
            const response = await api.get<PurchaseResponse>(`/purchases/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch purchase',
                }
            );
        }
    }

    async create(data: CreatePurchaseData): Promise<PurchaseResponse> {
        try {
            const response = await api.post<PurchaseResponse>('/purchases', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create purchase',
                }
            );
        }
    }

    async update(id: number, data: CreatePurchaseData): Promise<PurchaseResponse> {
        try {
            const response = await api.put<PurchaseResponse>(`/purchases/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update purchase',
                }
            );
        }
    }

    async delete(id: number): Promise<PurchaseResponse> {
        try {
            const response = await api.delete<PurchaseResponse>(`/purchases/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete purchase',
                }
            );
        }
    }
}

const purchaseService = new PurchaseService();
export default purchaseService;

