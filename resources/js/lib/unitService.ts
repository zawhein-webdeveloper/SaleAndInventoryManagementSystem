import api from './axios';

export interface Unit {
    id: number;
    name: string;
    short_name: string;
    products_count?: number;
    created_at?: string;
    updated_at?: string;
}

export interface UnitListResponse {
    success: boolean;
    data: {
        data: Unit[];
        current_page: number;
        per_page: number;
        total: number;
        last_page: number;
    };
}

export interface UnitResponse {
    success: boolean;
    message?: string;
    data?: Unit;
    errors?: Record<string, string[]>;
}

export interface UnitAllResponse {
    success: boolean;
    data: Unit[];
}

class UnitService {
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
        with_products_count?: boolean;
    }): Promise<UnitListResponse> {
        try {
            const response = await api.get<UnitListResponse>('/units', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch units',
                }
            );
        }
    }

    async all(): Promise<UnitAllResponse> {
        try {
            const response = await api.get<UnitAllResponse>('/units/all');
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch units',
                }
            );
        }
    }

    async get(
        id: number,
        params?: {
            with_products_count?: boolean;
        }
    ): Promise<UnitResponse> {
        try {
            const response = await api.get<UnitResponse>(`/units/${id}`, {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch unit',
                }
            );
        }
    }

    async create(data: {
        name: string;
        short_name: string;
    }): Promise<UnitResponse> {
        try {
            const response = await api.post<UnitResponse>('/units', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create unit',
                }
            );
        }
    }

    async update(
        id: number,
        data: {
            name: string;
            short_name: string;
        }
    ): Promise<UnitResponse> {
        try {
            const response = await api.put<UnitResponse>(`/units/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update unit',
                }
            );
        }
    }

    async delete(id: number): Promise<UnitResponse> {
        try {
            const response = await api.delete<UnitResponse>(`/units/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete unit',
                }
            );
        }
    }
}

const unitService = new UnitService();
export default unitService;

