import api from './axios';

export interface Brand {
    id: number;
    name: string;
    code: string;
    image?: string | null;
    products_count?: number;
    created_at?: string;
    updated_at?: string;
}

export interface BrandListResponse {
    success: boolean;
    data: Brand[] | {
        data: Brand[];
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

export interface BrandResponse {
    success: boolean;
    message?: string;
    data?: Brand;
    errors?: Record<string, string[]>;
}

export interface BrandAllResponse {
    success: boolean;
    data: Brand[];
}

class BrandService {
    /**
     * Get paginated list of brands
     */
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
        with_products_count?: boolean;
    }): Promise<BrandListResponse> {
        try {
            const response = await api.get<BrandListResponse>('/brands', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch brands',
                }
            );
        }
    }

    /**
     * Get all brands for dropdowns
     */
    async all(): Promise<BrandAllResponse> {
        try {
            const response = await api.get<BrandAllResponse>('/brands/all');
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch brands',
                }
            );
        }
    }

    /**
     * Get single brand by ID
     */
    async get(
        id: number,
        params?: {
            with_products?: boolean;
            with_products_count?: boolean;
        }
    ): Promise<BrandResponse> {
        try {
            const response = await api.get<BrandResponse>(`/brands/${id}`, {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch brand',
                }
            );
        }
    }

    /**
     * Create a new brand
     */
    async create(data: {
        name: string;
        code: string;
        image?: string;
    }): Promise<BrandResponse> {
        try {
            const response = await api.post<BrandResponse>('/brands', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create brand',
                }
            );
        }
    }

    /**
     * Update an existing brand
     */
    async update(
        id: number,
        data: {
            name: string;
            code: string;
            image?: string;
        }
    ): Promise<BrandResponse> {
        try {
            const response = await api.put<BrandResponse>(`/brands/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update brand',
                }
            );
        }
    }

    /**
     * Delete a brand
     */
    async delete(id: number): Promise<BrandResponse> {
        try {
            const response = await api.delete<BrandResponse>(`/brands/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete brand',
                }
            );
        }
    }
}

const brandService = new BrandService();
export default brandService;

