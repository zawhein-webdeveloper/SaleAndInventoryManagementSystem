import api from './axios';

export interface Category {
    id: number;
    name: string;
    code: string;
    image?: string | null;
    products_count?: number;
    created_at?: string;
    updated_at?: string;
}

export interface CategoryListResponse {
    success: boolean;
    data: Category[] | {
        data: Category[];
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

export interface CategoryResponse {
    success: boolean;
    message?: string;
    data?: Category;
    errors?: Record<string, string[]>;
}

export interface CategoryAllResponse {
    success: boolean;
    data: Category[];
}

class CategoryService {
    /**
     * Get paginated list of categories
     */
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
        with_products_count?: boolean;
    }): Promise<CategoryListResponse> {
        try {
            const response = await api.get<CategoryListResponse>('/categories', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch categories',
                }
            );
        }
    }

    /**
     * Get all categories for dropdowns
     */
    async all(): Promise<CategoryAllResponse> {
        try {
            const response = await api.get<CategoryAllResponse>('/categories/all');
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch categories',
                }
            );
        }
    }

    /**
     * Get single category by ID
     */
    async get(
        id: number,
        params?: {
            with_products?: boolean;
            with_products_count?: boolean;
        }
    ): Promise<CategoryResponse> {
        try {
            const response = await api.get<CategoryResponse>(`/categories/${id}`, {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch category',
                }
            );
        }
    }

    /**
     * Create a new category
     */
    async create(data: {
        name: string;
        code: string;
        image?: string;
    }): Promise<CategoryResponse> {
        try {
            const response = await api.post<CategoryResponse>('/categories', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create category',
                }
            );
        }
    }

    /**
     * Update an existing category
     */
    async update(
        id: number,
        data: {
            name: string;
            code: string;
            image?: string;
        }
    ): Promise<CategoryResponse> {
        try {
            const response = await api.put<CategoryResponse>(`/categories/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update category',
                }
            );
        }
    }

    /**
     * Delete a category
     */
    async delete(id: number): Promise<CategoryResponse> {
        try {
            const response = await api.delete<CategoryResponse>(`/categories/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete category',
                }
            );
        }
    }
}

const categoryService = new CategoryService();
export default categoryService;

