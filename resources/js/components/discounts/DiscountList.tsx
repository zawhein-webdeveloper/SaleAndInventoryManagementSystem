import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { useTranslation } from '@/hooks/useTranslation';
import discountCampaignService, { DiscountCampaign } from '@/lib/discountCampaignService';
import { toast } from '@/lib/toast';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { DiscountForm, DiscountFormRef } from './DiscountForm';
import { usePermissions } from '@/hooks/usePermissions';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatCurrency } from '@/lib/utils';

export function DiscountList() {
    const { t } = useTranslation();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCampaign, setEditingCampaign] = useState<DiscountCampaign | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<DiscountCampaign | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const formRef = useRef<DiscountFormRef>(null);
    const { hasPermission } = usePermissions();
    const canCreate = hasPermission('products.edit');
    const canEdit = hasPermission('products.edit');
    const canDelete = hasPermission('products.edit');
    const hasAnyActionPermission = canEdit || canDelete;

    const apiDataSource: ApiDataSource<DiscountCampaign> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await discountCampaignService.list({
                page,
                per_page: pageSize,
                search: searchTerm,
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
            throw new Error(t('discounts.fetchFailed'));
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey, t]);

    const handleCreate = () => {
        setEditingCampaign(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback((campaign: DiscountCampaign) => {
        setEditingCampaign(campaign);
        setIsModalOpen(true);
    }, []);

    const handleDelete = async (campaign: DiscountCampaign) => {
        setIsDeleting(true);
        try {
            const response = await discountCampaignService.delete(campaign.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
                toast({
                    title: t('common.success'),
                    description: t('discounts.deletedSuccess'),
                    variant: 'success',
                });
            }
        } catch (error: any) {
            console.error('Failed to delete discount campaign:', error);
            toast({
                title: t('common.error'),
                description:
                    error.message || t('discounts.deleteFailed'),
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingCampaign(null);
        setRefreshKey(prev => prev + 1);
    };

    const handleModalSubmit = async () => {
        if (formRef.current) {
            setIsSaving(true);
            try {
                const success = await formRef.current.submit();
                if (success) {
                    handleFormSuccess();
                }
            } finally {
                setIsSaving(false);
            }
        }
    };

    const isCampaignActive = useCallback((campaign: DiscountCampaign): boolean => {
        if (!campaign.is_active) return false;
        const now = new Date();
        const start = new Date(campaign.start_time);
        const end = new Date(campaign.end_time);
        return now >= start && now <= end;
    }, []);

    const columns: ColumnDef<DiscountCampaign>[] = useMemo(() => {
        const cols: ColumnDef<DiscountCampaign>[] = [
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
                accessorKey: 'title',
                header: ({ column }) =>
                    createSortableHeader(t('discounts.columnTitle'), column),
                cell: ({ row }) => {
                    const campaign = row.original;
                    const isActive = isCampaignActive(campaign);
                    return (
                        <div className="flex items-center gap-2">
                            <span className="font-medium">{campaign.title}</span>
                            {isActive && (
                                <Badge variant="default" className="bg-green-600">
                                    {t('discounts.activeNow')}
                                </Badge>
                            )}
                            {!campaign.is_active && (
                                <Badge variant="secondary">
                                    {t('discounts.inactive')}
                                </Badge>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'discount',
                header: () => t('discounts.columnDiscount'),
                cell: ({ row }) => {
                    const campaign = row.original;
                    if (campaign.discount_percent > 0) {
                        return <span>{campaign.discount_percent}%</span>;
                    }
                    return <span>{formatCurrency(campaign.discount_amount)}</span>;
                },
            },
            {
                accessorKey: 'start_time',
                header: ({ column }) => createSortableHeader('Start Time', column),
                cell: ({ getValue }) => {
                    const value = getValue() as string;
                    if (!value) return <span className="text-muted-foreground">—</span>;
                    return <span className="text-sm">{new Date(value).toLocaleString()}</span>;
                },
            },
            {
                accessorKey: 'end_time',
                header: ({ column }) =>
                    createSortableHeader(t('discounts.endTime'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string;
                    if (!value) return <span className="text-muted-foreground">—</span>;
                    return <span className="text-sm">{new Date(value).toLocaleString()}</span>;
                },
            },
            {
                accessorKey: 'products',
                header: () => t('discounts.products'),
                cell: ({ row }) => {
                    const products = row.original.products || [];
                    return (
                        <span className="text-sm">
                            {t('discounts.productCount', {
                                count: products.length,
                            })}
                        </span>
                    );
                },
            },
        ];

        if (hasAnyActionPermission) {
            cols.push({
                id: "action",
                header: () => (
                    <div className="text-center">{t('discounts.action')}</div>
                ),
                cell: ({ row }) => (
                    <div className="flex gap-2 justify-center">
                        {canEdit && (
                            <Button
                                size="sm"
                                title={t('discounts.editTooltip')}
                                variant="outline"
                                onClick={() => handleEdit(row.original)}
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={t('discounts.deleteTooltip')}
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
    }, [
        t,
        canEdit,
        canDelete,
        hasAnyActionPermission,
        handleEdit,
        isCampaignActive,
    ]);

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">
                        {t('discounts.title')}
                    </h1>
                    <p className="text-muted-foreground">
                        {t('discounts.subtitle')}
                    </p>
                </div>
                {canCreate && (
                    <Button
                        size="lg"
                        onClick={handleCreate}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        {t('discounts.addCampaign')}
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
                        searchKey="title"
                        searchPlaceholder={t('discounts.searchCampaigns')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('discounts.noCampaigns')}
                    />
                </CardContent>
            </Card>

            {/* Create/Edit Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                title={
                    editingCampaign
                        ? t('discounts.editCampaign')
                        : t('discounts.createCampaign')
                }
                width="md:min-w-[900px] lg:min-w-[1200px]"
                loading={isSaving}
                onSubmit={handleModalSubmit}
            >
                <DiscountForm
                    ref={formRef}
                    campaign={editingCampaign}
                    onSuccess={handleFormSuccess}
                    onCancel={() => setIsModalOpen(false)}
                />
            </FormModal>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('discounts.deleteCampaign')}
                width="md:min-w-[400px]"
                isDelete
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
                submitText={t('common.delete')}
            >
                <p className="text-sm text-muted-foreground">
                    {t('discounts.deleteConfirm', {
                        title: deleteConfirm?.title ?? '',
                    })}
                </p>
            </FormModal>
        </div>
    );
}
