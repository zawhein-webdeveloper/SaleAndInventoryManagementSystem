import { FormButton, FormModal, DataTable, createSortableHeader } from '@/components/common';
import { useTranslation } from '@/hooks/useTranslation';
import brandService, { Brand } from '@/lib/brandService';
import { toast } from '@/lib/toast';
import { Award, Edit, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { BrandForm, BrandFormRef } from './BrandForm';
import { usePermissions } from '@/hooks/usePermissions';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
export function BrandList() {
    const { t } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Brand | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const formRef = useRef<BrandFormRef>(null);
    const { hasPermission } = usePermissions();
    const canCreate = hasPermission("brands.create");
    const canEdit = hasPermission("brands.edit");
    const canDelete = hasPermission("brands.delete");
    const hasAnyActionPermission = canEdit || canDelete;

    const apiDataSource: ApiDataSource<Brand> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await brandService.list({
                page,
                per_page: pageSize,
                search: searchTerm,
                sort_by: sortBy || 'name',
                sort_order: sortOrder || 'asc',
                with_products_count: true,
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
            throw new Error('Failed to fetch brands');
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey]);

    const handleCreate = () => {
        setEditingBrand(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((brand: Brand) => {
        setEditingBrand(brand);
        setIsModalOpen(true);
    }, []);

    const handleDelete = async (brand: Brand) => {
        setIsDeleting(true);
        try {
            const response = await brandService.delete(brand.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete brand:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete brand',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingBrand(null);
        setRefreshKey(prev => prev + 1);
    };

    const columns: ColumnDef<Brand>[] = useMemo(() => {
        const cols: ColumnDef<Brand>[] = [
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
                accessorKey: 'image',
                header: ({ column }) => t('brands.image'),
                cell: ({ row }) => {
                    const brand = row.original;
                    return (
                        <div className="flex items-center gap-3">
                            {brand.image ? (
                                <img
                                    src={brand.image}
                                    alt={brand.name}
                                    className="h-10 w-10 rounded-lg border object-cover"
                                />
                            ) : (
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
                                    <Award className="h-5 w-5 text-amber-500" />
                                </div>
                            )}
                        </div>
                    );
                },
                meta: {
                    disableSearch: true,
                },
            },
            {
                accessorKey: 'name',
                header: ({ column }) => createSortableHeader(t('brands.name'), column),
                cell: ({ row }) => {
                    const brand = row.original;
                    return (
                        <span className="font-medium text-foreground">{brand.name}</span>
                    );
                },
            },
            {
                accessorKey: 'code',
                header: ({ column }) => createSortableHeader(t('brands.code'), column),
                cell: ({ getValue }) => (
                    getValue() === null ?
                        <span className="text-muted-foreground">—</span>
                        :
                        <span className="rounded bg-muted px-2 py-1 font-mono text-xs">
                            {getValue() as string}
                        </span>
                ),
            },
            {
                accessorKey: 'products_count',
                header: ({ column }) => createSortableHeader(t('brands.products'), column),
                cell: ({ getValue }) => {
                    const count = getValue() as number | undefined;
                    return (
                        <span className="text-sm text-muted-foreground">
                            {count ?? 0} {t('products.title')}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) => createSortableHeader(t('common.created'), column),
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
                                title={t('common.edit')}
                                aria-label={`Edit brand #${row.original.id}`}
                                className="bg-blue-600 text-white hover:bg-blue-500"
                                onClick={() => handleEdit(row.original)}
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={t('common.delete')}
                                aria-label={`Delete brand #${row.original.id}`}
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
            <div>
                <h1 className="text-3xl mb-3 font-bold">{t('brands.title')}</h1>
                <p className="text-muted-foreground">
                    {t('brands.subtitle', 'Manage product brands')}
                </p>
            </div>

            {/* Data Table */}
            <Card>
                <CardContent>
                    <div className="mb-4 flex justify-end">
                        {canCreate && <Button
                            size="lg"
                            onClick={handleCreate}
                        >
                            <Plus className="h-4 w-4 mr-2" />
                            {t('brands.add')}
                        </Button>}

                    </div>
                    <DataTable
                        key={refreshKey}
                        columns={columns}
                        apiDataSource={apiDataSource}
                        searchKey="name"
                        searchPlaceholder={t('brands.searchBrands', 'Search brands...')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('brands.empty', 'No brands found')}
                    />
                </CardContent>
            </Card>
            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={editingBrand ? t('brands.edit') : t('brands.create')}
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
                <BrandForm
                    ref={formRef}
                    brand={editingBrand}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setIsModalOpen(false)}
                />
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('brands.delete')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('brands.deleteConfirm', 'Are you sure you want to delete')}{' '}
                    <strong>{deleteConfirm?.name}</strong>?
                </p>
                {deleteConfirm?.products_count && deleteConfirm.products_count > 0 && (
                    <p className="mt-2 text-sm text-destructive">
                        {t('brands.deleteWarning', 'This brand has associated products and cannot be deleted.')}
                    </p>
                )}
            </FormModal>
        </div>
    );
}

