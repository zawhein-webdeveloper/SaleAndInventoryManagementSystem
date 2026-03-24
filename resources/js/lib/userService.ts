import api from './axios';
import type { Warehouse } from './warehouseService';

export interface User {
    id: number;
    name: string;
    email: string;
    language?: string;
    is_active?: boolean;
    created_at?: string;
    updated_at?: string;
    roles?: Array<{ id: number; name: string }>;
    permissions?: Array<{ id: number; name: string }>;
    warehouses?: Warehouse[];
    default_warehouse_id?: number | null;
    defaultWarehouse?: Warehouse | null;
}

export interface Role {
    id: number;
    name: string;
    guard_name?: string;
}

export interface Permission {
    id: number;
    name: string;
    guard_name?: string;
}

export interface UserListResponse {
    success: boolean;
    data: {
        data: User[];
    };
    meta: {
        current_page: number;
        from: number;
        last_page: number;
        per_page: number;
        to: number;
        total: number;
    };
}

export interface UserResponse {
    success: boolean;
    message?: string;
    data?: User | { user: User; roles: Role[]; permissions: Permission[] };
    errors?: Record<string, string[]>;
}

class UserService {
    /**
     * Get paginated list of users
     */
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        is_active?: boolean;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
        with_roles?: boolean;
        with_permissions?: boolean;
        with_warehouses?: boolean;
    }): Promise<UserListResponse> {
        try {
            const response = await api.get<UserListResponse>('/users', {
                params,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch users',
                }
            );
        }
    }

    /**
     * Get single user by ID
     */
    async get(id: number): Promise<UserResponse> {
        try {
            const response = await api.get<UserResponse>(`/users/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch user',
                }
            );
        }
    }

    /**
     * Create new user
     */
    async create(data: {
        name: string;
        email: string;
        password: string;
        password_confirmation: string;
        language?: string;
        is_active?: boolean;
        roles?: number[];
        warehouses?: number[];
        default_warehouse_id?: number | null;
    }): Promise<UserResponse> {
        try {
            const response = await api.post<UserResponse>('/users', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create user',
                    errors: error.response?.data?.errors,
                }
            );
        }
    }

    /**
     * Update user
     */
    async update(
        id: number,
        data: {
            name?: string;
            email?: string;
            password?: string;
            password_confirmation?: string;
            language?: string;
            is_active?: boolean;
            roles?: number[];
            warehouses?: number[];
            default_warehouse_id?: number | null;
        },
    ): Promise<UserResponse> {
        try {
            const response = await api.put<UserResponse>(`/users/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update user',
                    errors: error.response?.data?.errors,
                }
            );
        }
    }

    /**
     * Delete user
     */
    async delete(id: number): Promise<{ success: boolean; message: string }> {
        try {
            const response = await api.delete(`/users/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete user',
                }
            );
        }
    }

    /**
     * Get all roles for a user
     */
    async getUserRoles(
        userId: number,
    ): Promise<{ success: boolean; data: Role[] }> {
        try {
            const response = await api.get(`/users/${userId}/roles`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch user roles',
                }
            );
        }
    }

    /**
     * Assign roles to a user
     */
    async assignRoles(
        userId: number,
        roleIds: number[],
    ): Promise<{ success: boolean; message: string; data: any }> {
        try {
            const response = await api.post(`/users/${userId}/roles`, {
                roles: roleIds,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to assign roles',
                }
            );
        }
    }

    /**
     * Get all permissions for a user
     */
    async getUserPermissions(
        userId: number,
    ): Promise<{ success: boolean; data: Permission[] }> {
        try {
            const response = await api.get(`/users/${userId}/permissions`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch user permissions',
                }
            );
        }
    }

    /**
     * Assign permissions to a user
     */
    async assignPermissions(
        userId: number,
        permissionIds: number[],
    ): Promise<{ success: boolean; message: string; data: any }> {
        try {
            const response = await api.post(`/users/${userId}/permissions`, {
                permissions: permissionIds,
            });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to assign permissions',
                }
            );
        }
    }
}

export default new UserService();
