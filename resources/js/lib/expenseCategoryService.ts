import api from './axios';

export interface ExpenseCategory {
    id: number;
    name: string;
    code?: string | null;
    expenses_count?: number;
    created_at?: string;
    updated_at?: string;
}

export interface ExpenseCategoryListResponse {
    success: boolean;
    data: ExpenseCategory[] | {
        data: ExpenseCategory[];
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

export interface ExpenseCategoryAllResponse {
    success: boolean;
    data: ExpenseCategory[];
}

export interface ExpenseCategoryResponse {
    success: boolean;
    message?: string;
    data?: ExpenseCategory;
    errors?: Record<string, string[]>;
}

class ExpenseCategoryService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
        with_expenses_count?: boolean;
    }): Promise<ExpenseCategoryListResponse> {
        try {
            const response = await api.get<ExpenseCategoryListResponse>('/expense-categories', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch expense categories',
                }
            );
        }
    }

    async all(): Promise<ExpenseCategoryAllResponse> {
        try {
            const response = await api.get<ExpenseCategoryAllResponse>('/expense-categories/all');
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch expense categories',
                }
            );
        }
    }

    async get(id: number): Promise<ExpenseCategoryResponse> {
        try {
            const response = await api.get<ExpenseCategoryResponse>(`/expense-categories/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch expense category',
                }
            );
        }
    }

    async create(data: { name: string; code?: string }): Promise<ExpenseCategoryResponse> {
        try {
            const response = await api.post<ExpenseCategoryResponse>('/expense-categories', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create expense category',
                }
            );
        }
    }

    async update(id: number, data: { name: string; code?: string }): Promise<ExpenseCategoryResponse> {
        try {
            const response = await api.put<ExpenseCategoryResponse>(`/expense-categories/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update expense category',
                }
            );
        }
    }

    async delete(id: number): Promise<ExpenseCategoryResponse> {
        try {
            const response = await api.delete<ExpenseCategoryResponse>(`/expense-categories/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete expense category',
                }
            );
        }
    }
}

const expenseCategoryService = new ExpenseCategoryService();
export default expenseCategoryService;

