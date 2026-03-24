import {
    DataTable,
    FormModal,
    createSortableHeader,
} from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import type { ApiDataSource } from '@/interface/DataTable';
import unitService, { Unit } from '@/lib/unitService';
import { toast } from '@/lib/toast';
import { ColumnDef } from '@tanstack/react-table';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { UnitForm, UnitFormRef } from './UnitForm';

export function UnitList() {
    const { t } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Unit | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const formRef = useRef<UnitFormRef>(null);
    const { hasPermission } = usePermissions();
    const canCreate = hasPermission('units.create');
    const canEdit = hasPermission('units.edit');
    const canDelete = hasPermission('units.delete');
    const hasAnyActionPermission = canEdit || canDelete;

    const apiDataSource: ApiDataSource<Unit> = useMemo(
        () => ({
            fetchFunction: async (
                page: number,
                pageSize: number,
                sortBy?: string,
                sortOrder?: 'asc' | 'desc',
                searchTerm?: string,
            ) => {
                const response = await unitService.list({
                    page,
                    per_page: pageSize,
                    search: searchTerm,
                    sort_by: sortBy || 'name',
                    sort_order: sortOrder || 'asc',
                    with_products_count: true,
                });

                if (response.success && response.data) {
                    if (response.data.total !== undefined) {
                        return {
                            data: response.data.data || [],
                            totalCount: response.data.total,
                        };
                    }
                    return {
                        data: Array.isArray(response.data.data)
                            ? response.data.data
                            : [],
                        totalCount: Array.isArray(response.data.data)
                            ? response.data.data.length
                            : 0,
                    };
                }
                throw new Error('Failed to fetch units');
            },
            pageSize: 10,
            cache: true,
        }),
        [refreshKey],
    );

    const handleCreate = () => {
        setEditingUnit(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((unit: Unit) => {
        setEditingUnit(unit);
        setIsModalOpen(true);
    }, []);

    const handleDelete = async (unit: Unit) => {
        setIsDeleting(true);
        try {
            const response = await unitService.delete(unit.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey((prev) => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete unit:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete unit',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingUnit(null);
        setRefreshKey((prev) => prev + 1);
    };

    const columns: ColumnDef<Unit>[] = useMemo(() => {
        const cols: ColumnDef<Unit>[] = [
            {
                id: 'no',
                header: () => <div className="text-center">No.</div>,
                cell: ({ row }) => (
                    <div className="text-center text-sm font-medium text-muted-foreground">
                        {row.index + 1}
                    </div>
                ),
            },
            {
                accessorKey: 'name',
                header: ({ column }) =>
                    createSortableHeader(t('units.name'), column),
                cell: ({ row }) => {
                    const unit = row.original;
                    return (
                        <span className="font-medium text-foreground">
                            {unit.name}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'short_name',
                header: ({ column }) => <div className='text-center'>{createSortableHeader(t('units.shortName'), column)}</div>,
                cell: ({ getValue }) => (
                    <div className='text-center'>
                        <span className="rounded bg-muted px-2 py-1 font-mono text-xs ">
                            {getValue() as string}
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'products_count',
                header: ({ column }) => <div className='text-center'>{createSortableHeader(t('units.productsCount'), column)}</div>,
                cell: ({ getValue }) => {
                    const count = getValue() as number | undefined;
                    return (
                        <div className="text-sm text-muted-foreground text-center">
                            {count ?? 0}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) =>
                    createSortableHeader(t('units.created'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string;
                    if (!value)
                        return <span className="text-muted-foreground">—</span>;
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
                id: 'action',
                header: () => <div className="text-center">Action</div>,
                cell: ({ row }) => (
                    <div className="flex justify-center gap-2">
                        {canEdit && (
                            <Button
                                size="sm"
                                title={t('units.editUnit')}
                                aria-label={`Edit unit #${row.original.id}`}
                                className="bg-blue-600 text-white hover:bg-blue-500"
                                onClick={() => handleEdit(row.original)}
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={t('units.deleteUnit')}
                                aria-label={`Delete unit #${row.original.id}`}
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
            <div className="flex justify-between flex-wrap items-center gap-2">
                <div>
                    <h1 className="mb-3 text-3xl font-bold">{t('units.title')}</h1>
                    <p className="text-muted-foreground">{t('units.subtitle')}</p>
                </div>
                {canCreate && (
                    <Button size="lg" onClick={handleCreate}>
                        <Plus className="mr-2 h-4 w-4" />
                        {t('units.addUnit')}
                    </Button>
                )}
            </div>
            {/* Data Table */}
            <Card>
                <CardContent>
                    <div className="mb-4 flex justify-end">

                    </div>
                    <DataTable
                        key={refreshKey}
                        columns={columns}
                        apiDataSource={apiDataSource}
                        searchKey="name"
                        searchPlaceholder={t('units.searchUnits')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('units.noUnits')}
                    />
                </CardContent>
            </Card>

            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={
                    editingUnit ? t('units.editUnit') : t('units.createUnit')
                }
                width="md:min-w-lg"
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
                <UnitForm
                    ref={formRef}
                    unit={editingUnit}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setIsModalOpen(false)}
                />
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('units.deleteUnit')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('units.deleteConfirm')}{' '}
                    <strong>{deleteConfirm?.name}</strong>?
                </p>
                {deleteConfirm?.products_count &&
                    deleteConfirm.products_count > 0 && (
                        <p className="mt-2 text-sm text-destructive">
                            {t('units.deleteWarning')}
                        </p>
                    )}
            </FormModal>
        </div>
    );
}
