import api from './axios';

export interface ProductPriceHistory {
    id: number;
    product_id: number;
    old_cost_price: number | null;
    new_cost_price: number | null;
    old_sale_price: number | null;
    new_sale_price: number | null;
    changed_by: number | null;
    change_reason: string | null;
    created_at: string;
    updated_at: string;
    changed_by_user?: {
        id: number;
        name: string;
    } | null;
}

export interface ProductPriceHistoryResponse {
    success: boolean;
    data: ProductPriceHistory[];
    meta?: {
        current_page: number;
        from: number;
        last_page: number;
        per_page: number;
        to: number;
        total: number;
    };
}

export interface Product {
    id: number;
    name: string;
    code: string;
    barcode?: string | null;
    category_id: number;
    brand_id?: number | null;
    unit_id: number;
    cost_price: number;
    sale_price: number;
    alert_quantity: number;
    image?: string | null;
    description?: string | null;
    category?: {
        id: number;
        name: string;
    };
    brand?: {
        id: number;
        name: string;
    } | null;
    unit?: {
        id: number;
        name: string;
        short_name: string;
    };
    warehouses?: Array<{
        id: number;
        name: string;
        quantity: number;
    }>;
    created_at?: string;
    updated_at?: string;
}

export interface ProductListResponse {
    success: boolean;
    data:
    | Product[]
    | {
        data: Product[];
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

export interface ProductResponse {
    success: boolean;
    message?: string;
    data?: Product;
    errors?: Record<string, string[]>;
}

export interface ProductAllResponse {
    success: boolean;
    data: Product[];
}

class ProductService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        category_id?: number;
        brand_id?: number;
        low_stock?: boolean;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
        with_warehouses?: boolean;
    }): Promise<ProductListResponse> {
        try {
            const response = await api.get<ProductListResponse>('/products', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch products',
                }
            );
        }
    }

    async all(params?: {
        page?: number;
        per_page?: number;
        search?: string;
    }): Promise<
        ProductAllResponse & {
            data?:
            | Product[]
            | {
                data: Product[];
            };
            meta?: {
                current_page: number;
                per_page: number;
                total: number;
                last_page: number;
                has_more: boolean;
            };
        }
    > {
        try {
            const response = await api.get<
                ProductAllResponse & {
                    data?:
                    | Product[]
                    | {
                        data: Product[];
                    };
                    meta?: {
                        current_page: number;
                        per_page: number;
                        total: number;
                        last_page: number;
                        has_more: boolean;
                    };
                }
            >('/products/all', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch products',
                }
            );
        }
    }

    async getByBarcode(
        barcode: string,
        warehouseId?: number,
    ): Promise<ProductResponse & { available_stock?: number }> {
        try {
            const response = await api.get<
                ProductResponse & { available_stock?: number }
            >('/sales/product-by-barcode', {
                params: { barcode, warehouse_id: warehouseId },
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

    async get(
        id: number,
        params?: {
            with_warehouses?: boolean;
        },
    ): Promise<ProductResponse> {
        try {
            const response = await api.get<ProductResponse>(`/products/${id}`, {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch product',
                }
            );
        }
    }

    async create(data: {
        name: string;
        code: string;
        barcode?: string;
        category_id: number;
        brand_id?: number;
        unit_id: number;
        cost_price: number;
        sale_price: number;
        alert_quantity?: number;
        image?: string | null;
        description?: string;
    }): Promise<ProductResponse> {
        try {
            const response = await api.post<ProductResponse>('/products', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create product',
                }
            );
        }
    }

    async update(
        id: number,
        data: {
            name: string;
            code: string;
            barcode?: string;
            category_id: number;
            brand_id?: number;
            unit_id: number;
            cost_price: number;
            sale_price: number;
            price_change_reason?: string;
            alert_quantity?: number;
            image?: string | null;
            description?: string;
        },
    ): Promise<ProductResponse> {
        try {
            const response = await api.put<ProductResponse>(
                `/products/${id}`,
                data,
            );
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update product',
                }
            );
        }
    }

    async delete(id: number): Promise<ProductResponse> {
        try {
            const response = await api.delete<ProductResponse>(
                `/products/${id}`,
            );
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete product',
                }
            );
        }
    }

    async export(): Promise<Blob> {
        try {
            const response = await api.get('/products/export', {
                responseType: 'blob',
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to export products',
                }
            );
        }
    }

    async import(file: File): Promise<{
        success: boolean;
        message?: string;
        data?: {
            imported: number;
            failed: number;
            errors: string[];
            created_categories?: string[];
            created_brands?: string[];
            created_units?: string[];
        };
    }> {
        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await api.post('/products/import', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to import products',
                }
            );
        }
    }

    async getPriceHistory(
        productId: number,
        params?: {
            page?: number;
            per_page?: number;
        }
    ): Promise<ProductPriceHistoryResponse> {
        try {
            const response = await api.get<ProductPriceHistoryResponse>(
                `/products/${productId}/price-history`,
                { params }
            );
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch price history',
                }
            );
        }
    }

    async exportPriceUpdate(filters?: Record<string, any>): Promise<Blob> {
        try {
            const response = await api.get('/products/export-price-update', {
                params: filters,
                responseType: 'blob',
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to export price update template',
                }
            );
        }
    }

    async importPriceUpdate(file: File): Promise<{
        success: boolean;
        message?: string;
        data?: {
            updated: number;
            failed: number;
            errors: string[];
        };
    }> {
        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await api.post('/products/import-price-update', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to import price updates',
                }
            );
        }
    }
}

const productService = new ProductService();
export default productService;
