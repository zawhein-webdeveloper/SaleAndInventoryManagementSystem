import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { useTranslation } from '@/hooks/useTranslation';
import userService, { User } from '@/lib/userService';
import { toast } from '@/lib/toast';
import { Edit, Plus, Shield, Trash2 } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { UserForm, UserFormRef } from './UserForm';
import {
    UserRolePermissionForm,
    UserRolePermissionFormRef,
} from './UserRolePermissionForm';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function UserList() {
    const { t } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<User | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const userFormRef = useRef<UserFormRef>(null);
    const userRoleFormRef = useRef<UserRolePermissionFormRef>(null);
    const [isSavingUser, setIsSavingUser] = useState(false);
    const [isSavingRoles, setIsSavingRoles] = useState(false);

    const apiDataSource: ApiDataSource<User> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await userService.list({
                page,
                per_page: pageSize,
                search: searchTerm,
                with_roles: true,
                with_warehouses: true,
                sort_by: sortBy || 'created_at',
                sort_order: sortOrder || 'desc',
            });

            if (response.success && response.data) {
                if (response.meta) {
                    const dataArray = Array.isArray(response.data) ? response.data : [];
                    return {
                        data: dataArray,
                        totalCount: response.meta.total,
                    };
                }
                return {
                    data: Array.isArray(response.data) ? response.data : [],
                    totalCount: Array.isArray(response.data) ? response.data.length : 0,
                };
            }
            throw new Error('Failed to fetch users');
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey]);

    const handleCreate = () => {
        setEditingUser(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((user: User) => {
        setEditingUser(user);
        setIsModalOpen(true);
    }, []);

    const handleManageRoles = useCallback((user: User) => {
        setEditingUser(user);
        setIsRoleModalOpen(true);
    }, []);

    const handleDelete = async (user: User) => {
        setIsDeleting(true);
        try {
            const response = await userService.delete(user.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete user:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete user',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingUser(null);
        setRefreshKey(prev => prev + 1);
    };

    const handleRoleFormSuccess = () => {
        setIsRoleModalOpen(false);
        setEditingUser(null);
        setRefreshKey(prev => prev + 1);
    };

    const columns: ColumnDef<User>[] = useMemo(() => {
        const cols: ColumnDef<User>[] = [
            {
                id: "no",
                header: () => <div className="text-center">No.</div>,
                cell: ({ row }) => (
                    <div className="text-sm font-medium text-muted-foreground text-center">
                        {row.index + 1}
                    </div>
                ),
            },
            {
                accessorKey: 'name',
                header: ({ column }) => createSortableHeader(t('users.name'), column),
                cell: ({ row }) => {
                    const user = row.original;
                    return (
                        <span className="font-medium text-foreground">{user.name}</span>
                    );
                },
            },
            {
                accessorKey: 'email',
                header: ({ column }) => createSortableHeader(t('users.email'), column),
                cell: ({ getValue }) => (
                    <span className="text-sm text-foreground">
                        {getValue() as string}
                    </span>
                ),
            },
            {
                accessorKey: 'is_active',
                header: () => t('users.status'),
                cell: ({ getValue }) => {
                    const value = getValue() as boolean;
                    return (
                        <span
                            className={
                                value
                                    ? 'rounded bg-green-100 px-2 py-1 text-xs font-semibold text-green-800'
                                    : 'rounded bg-red-100 px-2 py-1 text-xs font-semibold text-red-800'
                            }
                        >
                            {value ? t('common.active') : t('common.inactive')}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'roles',
                header: () => t('users.roles'),
                cell: ({ row }) => {
                    const roles = row.original.roles;
                    if (!roles || roles.length === 0) return <span className="text-muted-foreground">—</span>;
                    return (
                        <div className="flex flex-wrap gap-1">
                            {roles.map((role: { id: number; name: string }) => (
                                <span
                                    key={role.id}
                                    className="rounded bg-primary/10 px-2 py-1 text-xs text-primary"
                                >
                                    {role.name}
                                </span>
                            ))}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'warehouses',
                header: () => t('users.branches'),
                cell: ({ row }) => {
                    const user = row.original;
                    if (!user.warehouses || user.warehouses.length === 0) {
                        return (
                            <span className="text-xs text-muted-foreground">
                                {t('users.noBranches')}
                            </span>
                        );
                    }

                    return (
                        <div className="flex flex-wrap gap-1">
                            {user.warehouses.map((warehouse) => {
                                const isDefault =
                                    user.default_warehouse_id === warehouse.id;
                                return (
                                    <span
                                        key={warehouse.id}
                                        className={`rounded border px-2 py-1 text-xs ${isDefault
                                            ? 'border-blue-200 bg-blue-50 font-semibold text-blue-800'
                                            : 'border-border bg-muted text-muted-foreground'
                                            }`}
                                    >
                                        {warehouse.name}
                                        {isDefault && (
                                            <span className="ml-1 text-[10px] text-blue-700 uppercase">
                                                {t('users.defaultShort')}
                                            </span>
                                        )}
                                    </span>
                                );
                            })}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) => createSortableHeader(t('users.created'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string;
                    if (!value) return <span className="text-muted-foreground">—</span>;
                    return (
                        <span className="text-sm text-muted-foreground">
                            {new Date(value).toLocaleDateString()}
                        </span>
                    );
                },
            },
            {
                id: "action",
                header: () => <div className="text-center">Action</div>,
                cell: ({ row }) => (
                    <div className="flex gap-2 justify-center">
                        <Button
                            size="sm"
                            title="Edit User"
                            aria-label={`Edit user #${row.original.id}`}
                            className="bg-blue-600 text-white hover:bg-blue-500"
                            onClick={() => handleEdit(row.original)}
                        >
                            <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                            size="sm"
                            title="Manage Roles & Permissions"
                            aria-label={`Manage roles for user #${row.original.id}`}
                            variant="outline"
                            onClick={() => handleManageRoles(row.original)}
                        >
                            <Shield className="h-4 w-4" />
                        </Button>
                        <Button
                            size="sm"
                            title="Delete User"
                            aria-label={`Delete user #${row.original.id}`}
                            variant="destructive"
                            onClick={() => setDeleteConfirm(row.original)}
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                ),
            },
        ];

        return cols;
    }, [t, handleEdit, handleManageRoles]);

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">{t('users.title')}</h1>
                    <p className="text-muted-foreground">
                        {t('users.subtitle')}
                    </p>
                </div>
                <Button
                    size="lg"
                    onClick={handleCreate}
                >
                    <Plus className="h-4 w-4 mr-2" />
                    {t('users.addUser')}
                </Button>
            </div>

            {/* Data Table */}
            <Card>
                <CardContent>
                    <DataTable
                        key={refreshKey}
                        columns={columns}
                        apiDataSource={apiDataSource}
                        searchKey="name"
                        searchPlaceholder={t('users.searchUsers')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('users.noUsers')}
                    />
                </CardContent>
            </Card>

            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={
                    editingUser ? t('users.editUser') : t('users.createUser')
                }
                width="md:min-w-6xl"
                loading={isSavingUser}
                onSubmit={async () => {
                    if (userFormRef.current) {
                        setIsSavingUser(true);
                        try {
                            await userFormRef.current.submit();
                        } finally {
                            setIsSavingUser(false);
                        }
                    }
                }}
            >
                <UserForm
                    ref={userFormRef}
                    user={editingUser}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setIsModalOpen(false)}
                />
            </FormModal>

            {/* Role & Permission Modal */}
            <FormModal
                open={isRoleModalOpen}
                onClose={() => setIsRoleModalOpen(false)}
                title={t('users.manageRoles')}
                width="md:min-w-6xl"
                loading={isSavingRoles}
                onSubmit={async () => {
                    if (userRoleFormRef.current) {
                        setIsSavingRoles(true);
                        try {
                            await userRoleFormRef.current.submit();
                        } finally {
                            setIsSavingRoles(false);
                        }
                    }
                }}
            >
                {editingUser && (
                    <UserRolePermissionForm
                        ref={userRoleFormRef}
                        user={editingUser}
                        onSuccess={handleRoleFormSuccess}
                        onCancel={() => setIsRoleModalOpen(false)}
                    />
                )}
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('users.deleteUser')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('users.deleteConfirm')}{' '}
                    <strong>{deleteConfirm?.name}</strong>?{' '}
                    {t('users.deleteWarning')}
                </p>
                {deleteConfirm && (
                    <p className="mt-2 text-sm text-muted-foreground">
                        {t('users.cannotDeleteOwn')}
                    </p>
                )}
            </FormModal>
        </div>
    );
}
