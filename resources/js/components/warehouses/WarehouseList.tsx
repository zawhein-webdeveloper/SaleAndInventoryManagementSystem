import { DataTable, FormModal, createSortableHeader } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { ApiDataSource } from '@/interface/DataTable';
import warehouseService, { Warehouse } from '@/lib/warehouseService';
import { toast } from '@/lib/toast';
import { ColumnDef } from '@tanstack/react-table';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { WarehouseForm, WarehouseFormRef } from './WarehouseForm';
import { useTranslation } from '@/hooks/useTranslation';

export function WarehouseList() {
    const { t } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(
        null,
    );
    const [deleteConfirm, setDeleteConfirm] = useState<Warehouse | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSavingWarehouse, setIsSavingWarehouse] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const warehouseFormRef = useRef<WarehouseFormRef>(null);

    const apiDataSource: ApiDataSource<Warehouse> = useMemo(
        () => ({
            fetchFunction: async (
                page: number,
                pageSize: number,
                sortBy?: string,
                sortOrder?: 'asc' | 'desc',
                searchTerm?: string,
            ) => {
                const response = await warehouseService.list({
                    page,
                    per_page: pageSize,
                    search: searchTerm,
                    sort_by: sortBy || 'created_at',
                    sort_order: sortOrder || 'desc',
                });

                if (response.success && response.data) {
                    return {
                        data: response.data.data || [],
                        totalCount: response.data.total ?? response.data.data.length,
                    };
                }

                throw new Error(t('warehouses.fetchFailed'));
            },
            pageSize: 10,
            cache: true,
        }),
        [refreshKey, t],
    );

    const handleCreate = () => {
        setEditingWarehouse(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((warehouse: Warehouse) => {
        setEditingWarehouse(warehouse);
        setIsModalOpen(true);
    }, []);

    const handleDelete = async (warehouse: Warehouse) => {
        setIsDeleting(true);
        try {
            const response = await warehouseService.delete(warehouse.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey((prev) => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete warehouse:', error);
            toast({
                title: t('common.error'),
                description:
                    error.message || t('warehouses.deleteFailed'),
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingWarehouse(null);
        setRefreshKey((prev) => prev + 1);
    };

    const columns: ColumnDef<Warehouse>[] = useMemo(() => {
        const cols: ColumnDef<Warehouse>[] = [
            {
                id: 'no',
                header: () => (
                    <div className="text-center">{t('warehouses.rowNo')}</div>
                ),
                cell: ({ row }) => (
                    <div className="text-center text-sm font-medium text-muted-foreground">
                        {row.index + 1}
                    </div>
                ),
            },
            {
                accessorKey: 'name',
                header: ({ column }) =>
                    createSortableHeader(t('warehouses.name'), column),
                cell: ({ row }) => {
                    const warehouse = row.original;
                    return (
                        <span className="font-medium text-foreground">
                            {warehouse.name}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'phone',
                header: ({ column }) =>
                    createSortableHeader(t('warehouses.phone'), column),
                cell: ({ getValue }) => (
                    <span className="text-sm text-muted-foreground">
                        {(getValue() as string) || '-'}
                    </span>
                ),
            },
            {
                accessorKey: 'address',
                header: ({ column }) =>
                    createSortableHeader(t('warehouses.address'), column),
                cell: ({ getValue }) => {
                    const value = (getValue() as string) || '';
                    return (
                        <span className="block max-w-xs truncate text-sm" title={value}>
                            {value || '-'}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) =>
                    createSortableHeader(t('warehouses.created'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string;
                    if (!value) {
                        return <span className="text-muted-foreground">—</span>;
                    }
                    return (
                        <span className="text-sm text-muted-foreground">
                            {new Date(value).toLocaleDateString()}
                        </span>
                    );
                },
            },
        ];

        cols.push({
            id: 'action',
            header: () => (
                <div className="text-center">{t('warehouses.action')}</div>
            ),
            cell: ({ row }) => (
                <div className="flex justify-center gap-2">
                    <Button
                        size="sm"
                        title={t('warehouses.editWarehouseTooltip')}
                        aria-label={`${t('warehouses.editWarehouseTooltip')} #${row.original.id}`}
                        className="bg-blue-600 text-white hover:bg-blue-500"
                        onClick={() => handleEdit(row.original)}
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        size="sm"
                        title={t('warehouses.deleteWarehouseTooltip')}
                        aria-label={`${t('warehouses.deleteWarehouseTooltip')} #${row.original.id}`}
                        variant="destructive"
                        onClick={() => setDeleteConfirm(row.original)}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ),
        });

        return cols;
    }, [handleEdit]);

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center">
                <div>
                    <h1 className="mb-3 text-3xl font-bold">
                        {t('warehouses.title')}
                    </h1>
                    <p className="text-muted-foreground">
                        {t('warehouses.subtitle')}
                    </p>
                </div>
                <Button size="lg" onClick={handleCreate}>
                    <Plus className="mr-2 h-4 w-4" />
                    {t('warehouses.addWarehouse')}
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
                        searchPlaceholder={t('warehouses.searchWarehouses')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('warehouses.noWarehouses')}
                    />
                </CardContent>
            </Card>

            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingWarehouse ? 'Edit Warehouse' : 'Create Warehouse'}
                width="md:min-w-6xl"
                loading={isSavingWarehouse}
                onSubmit={async () => {
                    if (warehouseFormRef.current) {
                        setIsSavingWarehouse(true);
                        try {
                            await warehouseFormRef.current.submit();
                        } finally {
                            setIsSavingWarehouse(false);
                        }
                    }
                }}
            >
                <WarehouseForm
                    ref={warehouseFormRef}
                    warehouse={editingWarehouse}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setIsModalOpen(false)}
                />
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('warehouses.deleteWarehouse')}
                isDelete={true}
                loading={isDeleting}
                submitText={t('common.delete')}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('warehouses.deleteConfirm')}{' '}
                    <strong>{deleteConfirm?.name}</strong>?{' '}
                    {t('warehouses.deleteWarning')}
                </p>
                {deleteConfirm && (
                    <p className="mt-2 text-sm text-muted-foreground">
                        {t('warehouses.deleteNote')}
                    </p>
                )}
            </FormModal>
        </div>
    );
}
