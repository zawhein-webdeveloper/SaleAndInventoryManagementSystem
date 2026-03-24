import api from './axios';

export interface SaleItem {
    id?: number;
    product_id: number;
    quantity: number;
    unit_price: number;
    sub_total?: number;
    product?: {
        id: number;
        name: string;
        code: string;
        barcode?: string | null;
        unit?: {
            id: number;
            name: string;
            short_name: string;
        };
    };
}

export interface Sale {
    id: number;
    warehouse_id: number;
    customer_id?: number | null;
    user_id: number;
    date: string;
    reference_no: string;
    total_amount: number;
    discount: number;
    voucher_code?: string | null;
    voucher_discount?: number;
    grand_total: number;
    paid_amount: number;
    payment_status: number;
    payment_method?: number | null;
    note?: string | null;
    profit?: number;
    items?: SaleItem[];
    payments?: SalePayment[];
    warehouse?: {
        id: number;
        name: string;
    };
    customer?: {
        id: number;
        name: string;
    } | null;
    user?: {
        id: number;
        name: string;
    };
    created_at?: string;
    updated_at?: string;
}

export interface SalePayment {
    id: number;
    sale_id: number;
    payment_method: number;
    amount: number;
    created_at?: string;
}

export interface SaleListResponse {
    success: boolean;
    data: Sale[] | {
        data: Sale[];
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

export interface SaleResponse {
    success: boolean;
    message?: string;
    data?: Sale;
    /** Product id → qty already returned against this sale (sale-linked returns). */
    returned_quantities?: Record<string, number>;
    errors?: Record<string, string[]>;
}

export interface StockResponse {
    success: boolean;
    data?: {
        product_id: number;
        warehouse_id: number;
        available_stock: number;
        discount_amount: number;
        discount_percent: number;
    };
}

export interface BatchStockResponse {
    success: boolean;
    data?: Array<{
        product_id: number;
        warehouse_id: number;
        available_stock: number;
        discount_amount: number;
        discount_percent: number;
    }>;
}

export interface ProductByBarcodeResponse {
    success: boolean;
    data?: {
        id: number;
        name: string;
        code: string;
        barcode?: string | null;
        sale_price: number;
        available_stock: number;
        discount_amount: number;
        discount_percent: number;
    };
    message?: string;
}

export interface CreateSaleData {
    warehouse_id: number;
    customer_id?: number | null;
    date: string;
    reference_no?: string;
    discount?: number;
    voucher_code?: string;
    voucher_discount?: number;
    paid_amount?: number;
    payment_method?: number | null;
    note?: string;
    items: SaleItem[];
}

export interface RepaySaleData {
    amount: number;
    payment_method: number;
}

class SaleService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        warehouse_id?: number;
        customer_id?: number;
        payment_status?: number;
        payment_method?: number;
        date_from?: string;
        date_to?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<SaleListResponse> {
        try {
            const response = await api.get<SaleListResponse>('/sales', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch sales',
                }
            );
        }
    }

    async get(id: number): Promise<SaleResponse> {
        try {
            const response = await api.get<SaleResponse>(`/sales/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch sale',
                }
            );
        }
    }

    async getStock(productId: number, warehouseId: number): Promise<StockResponse> {
        try {
            const response = await api.get<StockResponse>('/sales/stock', {
                params: {
                    product_id: productId,
                    warehouse_id: warehouseId,
                },
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch stock',
                }
            );
        }
    }

    async getBatchStock(productIds: number[], warehouseId: number): Promise<BatchStockResponse> {
        try {
            const response = await api.get<BatchStockResponse>('/sales/stock/batch', {
                params: {
                    product_ids: productIds.join(','),
                    warehouse_id: warehouseId,
                },
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch batch stock',
                }
            );
        }
    }

    async getProductByBarcode(barcode: string, warehouseId?: number): Promise<ProductByBarcodeResponse> {
        try {
            const response = await api.get<ProductByBarcodeResponse>('/sales/product-by-barcode', {
                params: {
                    barcode,
                    warehouse_id: warehouseId,
                },
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch product by barcode',
                }
            );
        }
    }

    async create(data: CreateSaleData): Promise<SaleResponse> {
        try {
            const response = await api.post<SaleResponse>('/sales', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create sale',
                }
            );
        }
    }

    async repay(saleId: number, data: RepaySaleData): Promise<SaleResponse> {
        try {
            const response = await api.post<SaleResponse>(`/sales/${saleId}/repay`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to repay due',
                }
            );
        }
    }

    async delete(id: number): Promise<SaleResponse> {
        try {
            const response = await api.delete<SaleResponse>(`/sales/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete sale',
                }
            );
        }
    }
}

const saleService = new SaleService();
export default saleService;
