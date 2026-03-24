import api from './axios';

export interface Supplier {
    id: number;
    name: string;
    phone: string;
    company_name?: string | null;
    address?: string | null;
    payable_balance?: number;
    purchases_count?: number;
    created_at?: string;
    updated_at?: string;
}

export interface SupplierListResponse {
    success: boolean;
    data: Supplier[] | {
        data: Supplier[];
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

export interface SupplierResponse {
    success: boolean;
    message?: string;
    data?: Supplier;
    errors?: Record<string, string[]>;
}

export interface SupplierAllResponse {
    success: boolean;
    data: Supplier[];
}

class SupplierService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
        with_purchases_count?: boolean;
    }): Promise<SupplierListResponse> {
        try {
            const response = await api.get<SupplierListResponse>('/suppliers', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch suppliers',
                }
            );
        }
    }

    async all(): Promise<SupplierAllResponse> {
        try {
            const response = await api.get<SupplierAllResponse>('/suppliers/all');
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch suppliers',
                }
            );
        }
    }

    async get(
        id: number,
        params?: {
            with_purchases?: boolean;
            with_purchases_count?: boolean;
        }
    ): Promise<SupplierResponse> {
        try {
            const response = await api.get<SupplierResponse>(`/suppliers/${id}`, {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch supplier',
                }
            );
        }
    }

    async create(data: {
        name: string;
        phone: string;
        company_name?: string;
        address?: string;
        payable_balance?: number;
    }): Promise<SupplierResponse> {
        try {
            const response = await api.post<SupplierResponse>('/suppliers', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create supplier',
                }
            );
        }
    }

    async update(
        id: number,
        data: {
            name: string;
            phone: string;
            company_name?: string;
            address?: string;
            payable_balance?: number;
        }
    ): Promise<SupplierResponse> {
        try {
            const response = await api.put<SupplierResponse>(`/suppliers/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update supplier',
                }
            );
        }
    }

    async delete(id: number): Promise<SupplierResponse> {
        try {
            const response = await api.delete<SupplierResponse>(`/suppliers/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete supplier',
                }
            );
        }
    }
}

const supplierService = new SupplierService();
export default supplierService;

