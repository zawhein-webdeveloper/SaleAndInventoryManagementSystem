import api from './axios';

export interface Expense {
    id: number;
    warehouse_id: number;
    expense_category_id: number;
    user_id: number;
    amount: number;
    date: string;
    note?: string | null;
    warehouse?: {
        id: number;
        name: string;
    };
    expense_category?: {
        id: number;
        name: string;
        code?: string | null;
    };
    user?: {
        id: number;
        name: string;
    };
    created_at?: string;
    updated_at?: string;
}

export interface ExpenseListResponse {
    success: boolean;
    data: Expense[] | {
        data: Expense[];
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

export interface ExpenseResponse {
    success: boolean;
    message?: string;
    data?: Expense;
    errors?: Record<string, string[]>;
}

export interface CreateExpenseData {
    warehouse_id: number;
    expense_category_id: number;
    amount: number;
    date: string;
    note?: string;
}

class ExpenseService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        warehouse_id?: number;
        expense_category_id?: number;
        date_from?: string;
        date_to?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<ExpenseListResponse> {
        try {
            const response = await api.get<ExpenseListResponse>('/expenses', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch expenses',
                }
            );
        }
    }

    async get(id: number): Promise<ExpenseResponse> {
        try {
            const response = await api.get<ExpenseResponse>(`/expenses/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch expense',
                }
            );
        }
    }

    async create(data: CreateExpenseData): Promise<ExpenseResponse> {
        try {
            const response = await api.post<ExpenseResponse>('/expenses', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create expense',
                }
            );
        }
    }

    async update(id: number, data: CreateExpenseData): Promise<ExpenseResponse> {
        try {
            const response = await api.put<ExpenseResponse>(`/expenses/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update expense',
                }
            );
        }
    }

    async delete(id: number): Promise<ExpenseResponse> {
        try {
            const response = await api.delete<ExpenseResponse>(`/expenses/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete expense',
                }
            );
        }
    }
}

const expenseService = new ExpenseService();
export default expenseService;

