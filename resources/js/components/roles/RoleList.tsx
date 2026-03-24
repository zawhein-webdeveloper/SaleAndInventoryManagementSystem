import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import roleService, { Role } from '@/lib/roleService';
import { toast } from '@/lib/toast';
import { Edit, Plus, Shield, Trash2 } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { RoleForm } from './RoleForm';
import {
    RolePermissionForm,
    RolePermissionFormRef,
} from './RolePermissionForm';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function RoleList() {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPermissionModalOpen, setIsPermissionModalOpen] = useState(false);
    const [editingRole, setEditingRole] = useState<Role | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Role | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const permissionFormRef = useRef<RolePermissionFormRef>(null);
    const [isSavingPermissions, setIsSavingPermissions] = useState(false);
    const [permissionCount, setPermissionCount] = useState(0);

    const canCreate = hasPermission('roles.create');
    const canEdit = hasPermission('roles.edit');
    const canDelete = hasPermission('roles.delete');
    const canView = hasPermission('roles.view');
    const hasAnyActionPermission = canEdit || canDelete;

    const apiDataSource: ApiDataSource<Role> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await roleService.list({
                page,
                per_page: pageSize,
                search: searchTerm,
                with_permissions: true,
                sort_by: sortBy,
                sort_order: sortOrder,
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
            throw new Error('Failed to fetch roles');
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey]);

    const handleCreate = () => {
        setEditingRole(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((role: Role) => {
        setEditingRole(role);
        setIsModalOpen(true);
    }, []);

    const handleManagePermissions = useCallback((role: Role) => {
        setEditingRole(role);
        setIsPermissionModalOpen(true);
    }, []);

    const handleDelete = async (role: Role) => {
        setIsDeleting(true);
        try {
            const response = await roleService.delete(role.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete role:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete role',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingRole(null);
        setRefreshKey(prev => prev + 1);
    };

    const handlePermissionFormSuccess = () => {
        setIsPermissionModalOpen(false);
        setEditingRole(null);
        setRefreshKey(prev => prev + 1);
    };

    const getPermissionBadgeStyle = (permissionName: string) => {
        const parts = permissionName.split('.');
        const action = parts[parts.length - 1].toLowerCase();

        switch (action) {
            case 'view':
                return 'rounded bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800 border border-blue-200';
            case 'create':
                return 'rounded bg-green-100 px-2 py-1 text-xs font-medium text-green-800 border border-green-200';
            case 'edit':
            case 'update':
                return 'rounded bg-yellow-100 px-2 py-1 text-xs font-medium text-yellow-800 border border-yellow-200';
            case 'delete':
                return 'rounded bg-red-100 px-2 py-1 text-xs font-medium text-red-800 border border-red-200';
            default:
                return 'rounded bg-primary/10 px-2 py-1 text-xs text-primary border border-primary/20';
        }
    };

    const columns: ColumnDef<Role>[] = useMemo(() => {
        const cols: ColumnDef<Role>[] = [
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
                header: ({ column }) => createSortableHeader(t('navigation.roles'), column),
                cell: ({ row }) => {
                    const role = row.original;
                    return (
                        <span className="font-medium text-foreground">{role.name}</span>
                    );
                },
        },
        {
                accessorKey: 'permissions',
                header: () => t('navigation.permissions'),
                cell: ({ row }) => {
                    const permissions = row.original.permissions;
                    if (!permissions || permissions.length === 0) {
                        return <span className="text-muted-foreground">—</span>;
                    }

                    // Group permissions by module (e.g., "user.create" -> "user")
                    const groupedPermissions = permissions.reduce((acc: Record<string, Array<{ id: number; name: string }>>, perm: { id: number; name: string }) => {
                        const parts = perm.name.split('.');
                        const module = parts.length > 1 ? parts[0] : 'other';
                        if (!acc[module]) {
                            acc[module] = [];
                        }
                        acc[module].push(perm);
                        return acc;
                    }, {});

                return (
                        <div className="space-y-2">
                            {Object.entries(groupedPermissions).map(([module, perms]) => (
                                <div key={module} className="flex items-center gap-2 flex-wrap">
                                    <span className="font-semibold text-sm text-foreground min-w-[80px]">
                                        {module.charAt(0).toUpperCase() + module.slice(1)}:
                                    </span>
                    <div className="flex flex-wrap gap-1">
                                        {perms.map((perm: { id: number; name: string }) => {
                                            const parts = perm.name.split('.');
                                            const action = parts[parts.length - 1];
                                            return (
                            <span
                                key={perm.id}
                                                    className={getPermissionBadgeStyle(perm.name)}
                                                    title={perm.name}
                            >
                                                    {action}
                            </span>
                                            );
                                        })}
                                    </div>
                                </div>
                        ))}
                    </div>
                );
            },
        },
        ];

        if (hasAnyActionPermission) {
            cols.push({
                id: "action",
                header: () => <div className="text-center">Action</div>,
                cell: ({ row }) => (
                    <div className="flex gap-2 justify-center">
                        {canEdit && (
                            <Button
                                size="sm"
                                title={`${t('common.edit')} ${t('navigation.roles')}`}
                                aria-label={`Edit role #${row.original.id}`}
                                className="bg-blue-600 text-white hover:bg-blue-500"
                                onClick={() => handleEdit(row.original)}
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {canEdit && (
                            <Button
                                size="sm"
                                title={`${t('common.manage')} ${t('navigation.permissions')}`}
                                aria-label={`Manage permissions for role #${row.original.id}`}
                                variant="outline"
                                onClick={() => handleManagePermissions(row.original)}
                            >
                                <Shield className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={`${t('common.delete')} ${t('navigation.roles')}`}
                                aria-label={`Delete role #${row.original.id}`}
                                variant="destructive"
                                onClick={() => setDeleteConfirm(row.original)}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                ),
            });
        }

        return cols;
    }, [t, canEdit, canDelete, hasAnyActionPermission, handleEdit, handleManagePermissions]);

    if (!canView) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <p className="text-muted-foreground">
                    {t('messages.error.unauthorized')}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">
                        {t('navigation.roles')}
                    </h1>
                    <p className="text-muted-foreground">
                        {t('navigation.permissions')}
                    </p>
                </div>
                {canCreate && (
                    <Button
                        size="lg"
                        onClick={handleCreate}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        {t('common.add')} {t('navigation.roles')}
                    </Button>
                )}
            </div>

            {/* Data Table */}
            <Card>
                <CardContent>
                    <DataTable
                        key={refreshKey}
                columns={columns}
                        enableSearch={false}
                        apiDataSource={apiDataSource}
                        searchKey="name"
                        searchPlaceholder={`Search ${t('navigation.roles').toLowerCase()}...`}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                emptyMessage={`No ${t('navigation.roles').toLowerCase()} found`}
            />
                </CardContent>
            </Card>

            {/* Create/Edit Modal */}
            {canCreate && (
                <FormModal
                    open={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    title={
                        editingRole
                            ? `${t('common.edit')} ${t('navigation.roles')}`
                            : `${t('common.create')} ${t('navigation.roles')}`
                    }
                    width="md:min-w-6xl"
                >
                    <RoleForm
                        role={editingRole}
                        onSuccess={handleFormSuccess}
                        onCancel={() => setIsModalOpen(false)}
                    />
                </FormModal>
            )}

            {/* Permission Management Modal */}
            {canEdit && (
                <FormModal
                    open={isPermissionModalOpen}
                    onClose={() => setIsPermissionModalOpen(false)}
                    title={`${t('common.manage')} ${t('navigation.permissions')}`}
                    width="md:min-w-6xl"
                    loading={isSavingPermissions}
                    onSubmit={async () => {
                        if (permissionFormRef.current) {
                            setIsSavingPermissions(true);
                            try {
                                await permissionFormRef.current.submit();
                            } finally {
                                setIsSavingPermissions(false);
                            }
                        }
                    }}
                    submitText={
                        permissionCount > 0
                            ? `${t('common.save')} (${permissionCount})`
                            : t('common.save')
                    }
                >
                    {editingRole && (
                        <RolePermissionForm
                            ref={permissionFormRef}
                            role={editingRole}
                            onSuccess={handlePermissionFormSuccess}
                            onCancel={() => setIsPermissionModalOpen(false)}
                            onSelectionChange={(count) =>
                                setPermissionCount(count)
                            }
                        />
                    )}
                </FormModal>
            )}

            {/* Delete Confirmation Modal */}
            {canDelete && (
                <FormModal
                    open={!!deleteConfirm}
                    onClose={() => setDeleteConfirm(null)}
                    title={`${t('common.delete')} ${t('navigation.roles')}`}
                    isDelete={true}
                    loading={isDeleting}
                    onSubmit={() =>
                        deleteConfirm && handleDelete(deleteConfirm)
                    }
                >
                    <p>
                        {t('common.deleteConfirm')}{' '}
                        <strong>{deleteConfirm?.name}</strong>?{' '}
                        {t('common.deleteWarning')}
                    </p>
                </FormModal>
            )}
        </div>
    );
}
