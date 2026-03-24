import api from './axios';

export interface Role {
    id: number;
    name: string;
    guard_name?: string;
    permissions?: Array<{ id: number; name: string }>;
}

export interface Permission {
    id: number;
    name: string;
    guard_name?: string;
}

export interface RoleListResponse {
    success: boolean;
    data: Role[] | {
        data: Role[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
    };
    meta?: {
        current_page: number;
        from: number;
        last_page: number;
        per_page: number;
        to: number;
        total: number;
    };
    message?: string;
}

export interface RoleResponse {
    success: boolean;
    data?: Role;
    message?: string;
}

class RoleService {
    /**
     * Get all roles (for dropdowns)
     */
    async all(): Promise<{ success: boolean; data: Role[] }> {
        try {
            const response = await api.get('/roles', {
                params: { per_page: 100 },
            });
            if (response.data.success && response.data.data) {
                return {
                    success: true,
                    data: response.data.data.data || response.data.data,
                };
            }
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch roles',
                }
            );
        }
    }

    /**
     * List roles with pagination
     */
    async list(params?: {
        page?: number;
        per_page?: number;
        search?: string;
        with_permissions?: boolean;
        sort_by?: string;
        sort_order?: 'asc' | 'desc';
    }): Promise<RoleListResponse> {
        try {
            const response = await api.get('/roles', { params });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch roles',
                }
            );
        }
    }

    /**
     * Get a single role
     */
    async get(id: number): Promise<RoleResponse> {
        try {
            const response = await api.get(`/roles/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch role',
                }
            );
        }
    }

    /**
     * Create a new role
     */
    async create(data: {
        name: string;
        guard_name?: string;
        permissions?: number[];
    }): Promise<RoleResponse> {
        try {
            const response = await api.post('/roles', data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to create role',
                }
            );
        }
    }

    /**
     * Update a role
     */
    async update(
        id: number,
        data: {
            name?: string;
            guard_name?: string;
            permissions?: number[];
        },
    ): Promise<RoleResponse> {
        try {
            const response = await api.put(`/roles/${id}`, data);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to update role',
                }
            );
        }
    }

    /**
     * Delete a role
     */
    async delete(id: number): Promise<{ success: boolean; message: string }> {
        try {
            const response = await api.delete(`/roles/${id}`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to delete role',
                }
            );
        }
    }

    /**
     * Get role permissions
     */
    async getRolePermissions(roleId: number): Promise<{
        success: boolean;
        data: Permission[];
    }> {
        try {
            const response = await api.get(`/roles/${roleId}/permissions`);
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch role permissions',
                }
            );
        }
    }

    /**
     * Assign permissions to a role
     */
    async assignPermissions(
        roleId: number,
        permissionIds: number[],
    ): Promise<RoleResponse> {
        try {
            const response = await api.post(`/roles/${roleId}/permissions`, {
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

    /**
     * Get all permissions (for dropdowns)
     */
    async allPermissions(): Promise<{ success: boolean; data: Permission[] }> {
        try {
            const response = await api.get('/permissions', {
                params: { per_page: 100 },
            });
            if (response.data.success && response.data.data) {
                return {
                    success: true,
                    data: response.data.data.data || response.data.data,
                };
            }
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch permissions',
                }
            );
        }
    }

    /**
     * List permissions with pagination
     */
    async listPermissions(params?: {
        page?: number;
        per_page?: number;
        search?: string;
    }): Promise<{ success: boolean; data: any }> {
        try {
            const response = await api.get('/permissions', { params });
            return response.data;
        } catch (error: any) {
            throw (
                error.response?.data || {
                    success: false,
                    message: 'Failed to fetch permissions',
                }
            );
        }
    }
}

export default new RoleService();
