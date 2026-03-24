import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import supplierService, { Supplier } from '@/lib/supplierService';
import { toast } from '@/lib/toast';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { SupplierForm, SupplierFormRef } from './SupplierForm';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';

export function SupplierList() {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Supplier | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const formRef = useRef<SupplierFormRef>(null);
    const canCreate = hasPermission('suppliers.create');
    const canEdit = hasPermission('suppliers.edit');
    const canDelete = hasPermission('suppliers.delete');
    const hasAnyActionPermission = canEdit || canDelete;

    const apiDataSource: ApiDataSource<Supplier> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await supplierService.list({
                page,
                per_page: pageSize,
                search: searchTerm,
                with_purchases_count: true,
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
            throw new Error('Failed to fetch suppliers');
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey]);

    const handleCreate = () => {
        setEditingSupplier(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((supplier: Supplier) => {
        setEditingSupplier(supplier);
        setIsModalOpen(true);
    }, []);

    const handleDelete = async (supplier: Supplier) => {
        setIsDeleting(true);
        try {
            const response = await supplierService.delete(supplier.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete supplier:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete supplier',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingSupplier(null);
        setRefreshKey(prev => prev + 1);
    };

    const columns: ColumnDef<Supplier>[] = useMemo(() => {
        const cols: ColumnDef<Supplier>[] = [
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
                header: ({ column }) => createSortableHeader(t('suppliers.name'), column),
                cell: ({ row }) => {
                    const supplier = row.original;
                    return (
                        <span className="font-medium text-foreground">{supplier.name}</span>
                    );
                },
            },
            {
                accessorKey: 'phone',
                header: ({ column }) => createSortableHeader(t('suppliers.phone'), column),
                cell: ({ getValue }) => (
                    <span className="text-sm text-foreground">
                        {getValue() as string}
                    </span>
                ),
            },
            {
                accessorKey: 'company_name',
                header: ({ column }) => createSortableHeader(t('suppliers.companyName'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string | null | undefined;
                    return (
                        <span className="text-sm text-foreground">
                            {value || '—'}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'payable_balance',
                header: ({ column }) => createSortableHeader(t('suppliers.payableBalance'), column),
                cell: ({ getValue }) => {
                    const balance = (getValue() as number) ?? 0;
                    return (
                        <span className={balance > 0 ? 'text-destructive font-semibold' : 'text-muted-foreground'}>
                            {formatCurrency(balance)}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'purchases_count',
                header: ({ column }) => createSortableHeader(t('suppliers.purchasesCount'), column),
                cell: ({ getValue }) => {
                    const count = getValue() as number | undefined;
                    return (
                        <span className="text-sm text-muted-foreground">
                            {count ?? 0} {t('suppliers.count')}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) => createSortableHeader(t('suppliers.created'), column),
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
                                title={t('suppliers.editSupplier')}
                                aria-label={`Edit supplier #${row.original.id}`}
                                className="bg-blue-600 text-white hover:bg-blue-500"
                                onClick={() => handleEdit(row.original)}
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={t('suppliers.deleteSupplier')}
                                aria-label={`Delete supplier #${row.original.id}`}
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
    }, [t, canEdit, canDelete, hasAnyActionPermission, handleEdit]);

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">{t('suppliers.title')}</h1>
                    <p className="text-muted-foreground">
                        {t('suppliers.subtitle')}
                    </p>
                </div>
                {canCreate && (
                    <Button
                        size="lg"
                        onClick={handleCreate}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        {t('suppliers.addSupplier')}
                    </Button>
                )}
            </div>

            {/* Data Table */}
            <Card>
                <CardContent>
                    <DataTable
                        key={refreshKey}
                        columns={columns}
                        apiDataSource={apiDataSource}
                        searchKey="name"
                        searchPlaceholder={t('suppliers.searchSuppliers')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('suppliers.noSuppliers')}
                    />
                </CardContent>
            </Card>

            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingSupplier ? t('suppliers.editSupplier') : t('suppliers.createSupplier')}
                width="md:min-w-[600px]"
                loading={isSaving}
                onSubmit={async () => {
                    if (formRef.current) {
                        setIsSaving(true);
                        try {
                            await formRef.current.submit();
                        } finally {
                            setIsSaving(false);
                        }
                    }
                }}
            >
                <SupplierForm
                    ref={formRef}
                    supplier={editingSupplier}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setIsModalOpen(false)}
                />
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('suppliers.deleteSupplier')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('suppliers.deleteConfirm')} <strong>{deleteConfirm?.name}</strong>?{' '}
                    {t('suppliers.deleteWarning')}
                </p>
            </FormModal>
        </div>
    );
}

