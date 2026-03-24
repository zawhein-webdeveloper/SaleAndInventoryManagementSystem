import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import purchaseReturnService, { PurchaseReturn } from '@/lib/purchaseReturnService';
import { toast } from '@/lib/toast';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { useState, useMemo, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import { Link } from '@inertiajs/react';

export function PurchaseReturnList() {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [deleteConfirm, setDeleteConfirm] = useState<PurchaseReturn | null>(null);
    const [viewReturn, setViewReturn] = useState<PurchaseReturn | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const canCreate = hasPermission('purchase-returns.create');
    const canView = hasPermission('purchase-returns.view');
    const canDelete = hasPermission('purchase-returns.delete');
    const hasAnyActionPermission = canView || canDelete;

    const apiDataSource: ApiDataSource<PurchaseReturn> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await purchaseReturnService.list({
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
            throw new Error('Failed to fetch purchase returns');
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey]);

    const handleView = useCallback(async (returnTransaction: PurchaseReturn) => {
        try {
            const response = await purchaseReturnService.get(returnTransaction.id);
            if (response.success && response.data) {
                setViewReturn(response.data);
            }
        } catch (error: unknown) {
            console.error('Failed to load purchase return details:', error);
        }
    }, []);

    const handleDelete = async (returnTransaction: PurchaseReturn) => {
        setIsDeleting(true);
        try {
            const response = await purchaseReturnService.delete(returnTransaction.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: unknown) {
            const msg =
                error &&
                typeof error === 'object' &&
                'message' in error &&
                typeof (error as { message: string }).message === 'string'
                    ? (error as { message: string }).message
                    : 'Failed to delete purchase return';
            console.error('Failed to delete purchase return:', error);
            toast({
                title: 'Error',
                description: msg,
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const columns: ColumnDef<PurchaseReturn>[] = useMemo(() => {
        const cols: ColumnDef<PurchaseReturn>[] = [
            {
                id: "no",
                header: () => <div className="text-center">{t('purchases.no', 'No.')}</div>,
                cell: ({ row }) => (
                    <div className="text-sm font-medium text-muted-foreground text-center">
                        {row.index + 1}
                    </div>
                ),
            },
            {
                accessorKey: 'reference_no',
                header: ({ column }) => createSortableHeader(t('purchaseReturns.reference', 'Reference'), column),
                cell: ({ row }) => {
                    const returnTransaction = row.original;
                    return (
                        <span className="font-medium text-foreground">{returnTransaction.reference_no}</span>
                    );
                },
            },
            {
                id: 'source_purchase',
                header: () => t('purchaseReturns.sourcePurchase', 'Original purchase'),
                cell: ({ row }) => (
                    <span className="text-sm text-muted-foreground">
                        {row.original.purchase?.reference_no ?? '—'}
                    </span>
                ),
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) => createSortableHeader(t('purchaseReturns.date', 'Date'), column),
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
                accessorKey: 'supplier',
                header: () => t('purchaseReturns.supplier', 'Supplier'),
                cell: ({ row }) => {
                    const returnTransaction = row.original;
                    return (
                        <span className="text-sm text-foreground">
                            {returnTransaction.supplier?.name || '—'}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'warehouse',
                header: () => t('purchaseReturns.warehouse', 'Warehouse'),
                cell: ({ row }) => {
                    const returnTransaction = row.original;
                    return (
                        <span className="text-sm text-foreground">
                            {returnTransaction.warehouse?.name || '—'}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'grand_total',
                header: ({ column }) => createSortableHeader(t('purchaseReturns.grandTotal', 'Grand Total'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as number;
                    return (
                        <span className="text-sm font-medium">
                            {formatCurrency(value || 0)}
                        </span>
                    );
                },
            },
        ];

        if (hasAnyActionPermission) {
            cols.push({
                id: "action",
                header: () => <div className="text-center">{t('purchases.action', 'Action')}</div>,
                cell: ({ row }) => (
                    <div className="flex gap-2 justify-center">
                        {canView && (
                            <Button
                                size="sm"
                                title={t('purchaseReturns.viewReturn', 'View Return')}
                                aria-label={`View purchase return #${row.original.id}`}
                                variant="outline"
                                onClick={() => handleView(row.original)}
                            >
                                <Eye className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={t('purchaseReturns.deleteReturnTooltip')}
                                aria-label={`Delete purchase return #${row.original.id}`}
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
    }, [t, canView, canDelete, hasAnyActionPermission, handleView]);

    return (
        <div className="space-y-4">
            <div className="flex justify-between flex-wrap items-center gap-3">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">{t('purchaseReturns.title', 'Purchase Returns')}</h1>
                    <p className="text-muted-foreground">
                        {t('purchaseReturns.subtitle', 'Manage purchase return transactions')}
                    </p>
                </div>
                {canCreate && (
                    <Button size="lg" asChild>
                        <Link href="/purchase-returns/create">
                            <Plus className="h-4 w-4 mr-2" />
                            {t('purchaseReturns.addReturn', 'Add Return')}
                        </Link>
                    </Button>
                )}
            </div>
            <Card>
                <CardContent>
                    <DataTable
                        key={refreshKey}
                        columns={columns}
                        apiDataSource={apiDataSource}
                        searchKey="reference_no"
                        searchPlaceholder={t('purchaseReturns.searchReturns', 'Search purchase returns...')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('purchaseReturns.noReturns', 'No purchase returns found')}
                    />
                </CardContent>
            </Card>

            <Dialog open={!!viewReturn} onOpenChange={() => setViewReturn(null)}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {t('purchaseReturns.detailsTitle', { reference: viewReturn?.reference_no ?? '' })}
                        </DialogTitle>
                    </DialogHeader>
                    {viewReturn && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <strong>{t('purchaseReturns.detailsDate')}:</strong>{' '}
                                    {new Date(viewReturn.created_at || '').toLocaleDateString()}
                                </div>
                                <div>
                                    <strong>{t('purchaseReturns.detailsSupplier')}:</strong> {viewReturn.supplier?.name}
                                </div>
                                <div>
                                    <strong>{t('purchaseReturns.detailsWarehouse')}:</strong> {viewReturn.warehouse?.name}
                                </div>
                                <div>
                                    <strong>{t('purchaseReturns.sourcePurchase', 'Original purchase')}:</strong>{' '}
                                    {viewReturn.purchase?.reference_no ?? '—'}
                                </div>
                            </div>
                            {viewReturn.items && viewReturn.items.length > 0 && (
                                <div>
                                    <strong>{t('purchaseReturns.detailsItems')}:</strong>
                                    <table className="w-full mt-2">
                                        <thead>
                                            <tr className="border-b">
                                                <th className="text-left p-2">{t('purchaseReturns.detailsProduct')}</th>
                                                <th className="text-right p-2">{t('purchaseReturns.quantity')}</th>
                                                <th className="text-right p-2">{t('purchaseReturns.detailsTotal')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {viewReturn.items.map((item, index) => (
                                                <tr key={index} className="border-b">
                                                    <td className="p-2">{item.product?.name || t('purchaseReturns.na')}</td>
                                                    <td className="text-right p-2">{item.quantity}</td>
                                                    <td className="text-right p-2">
                                                        {formatCurrency(item.total)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            <div className="space-y-2 pt-4 border-t">
                                <div className="flex justify-between font-bold text-lg">
                                    <strong>{t('purchaseReturns.detailsGrandTotalLabel')}:</strong>
                                    <span>
                                        {formatCurrency(viewReturn.grand_total)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('purchaseReturns.deleteReturn', 'Delete Purchase Return')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('purchaseReturns.deleteConfirm', 'Are you sure you want to delete purchase return')} <strong>{deleteConfirm?.reference_no}</strong>?{' '}
                    {t('purchaseReturns.deleteWarning', 'This action will reverse stock changes and supplier balance updates.')}
                </p>
            </FormModal>
        </div>
    );
}
