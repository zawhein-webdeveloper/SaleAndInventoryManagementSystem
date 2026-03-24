import api from './axios';

export interface Customer {
    id: number;
    name: string;
    phone?: string | null;
    email?: string | null;
    company_name?: string | null;
    address?: string | null;
    balance?: number;
    sales_count?: number;
    created_at?: string;
    updated_at?: string;
}

export interface CustomerListResponse {
    success: boolean;
    data: {
        data: Customer[];
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
}

export interface CustomerResponse {
    success: boolean;
    message?: string;
    data?: Customer;
    errors?: Record<string, string[]>;
}

export interface CustomerAllResponse {
    success: boolean;
    data: Customer[];
}

class CustomerService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
        with_sales_count?: boolean;
    }): Promise<CustomerListResponse> {
        try {
            const response = await api.get<CustomerListResponse>('/customers', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch customers',
                }
            );
        }
    }

    async all(params?: {
        page?: number;
        per_page?: number;
        search?: string;
    }): Promise<CustomerAllResponse | CustomerListResponse> {
        try {
            const response = await api.get<CustomerAllResponse | CustomerListResponse>('/customers/all', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch customers',
                }
            );
        }
    }

    async get(
        id: number,
        params?: {
            with_sales?: boolean;
            with_sales_count?: boolean;
        }
    ): Promise<CustomerResponse> {
        try {
            const response = await api.get<CustomerResponse>(`/customers/${id}`, {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch customer',
                }
            );
        }
    }

    async create(data: {
        name: string;
        phone?: string;
        email?: string;
        company_name?: string;
        address?: string;
        balance?: number;
    }): Promise<CustomerResponse> {
        try {
            const response = await api.post<CustomerResponse>('/customers', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create customer',
                }
            );
        }
    }

    async update(
        id: number,
        data: {
            name: string;
            phone?: string;
            email?: string;
            company_name?: string;
            address?: string;
            balance?: number;
        }
    ): Promise<CustomerResponse> {
        try {
            const response = await api.put<CustomerResponse>(`/customers/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update customer',
                }
            );
        }
    }

    async delete(id: number): Promise<CustomerResponse> {
        try {
            const response = await api.delete<CustomerResponse>(`/customers/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete customer',
                }
            );
        }
    }
}

const customerService = new CustomerService();
export default customerService;

