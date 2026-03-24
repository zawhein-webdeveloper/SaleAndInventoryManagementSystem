import {
    DataTable,
    FormModal,
    createSortableHeader,
} from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import { formatCurrency } from '@/lib/utils';
import type { ApiDataSource } from '@/interface/DataTable';
import saleReturnService, { SaleReturn } from '@/lib/saleReturnService';
import { toast } from '@/lib/toast';
import { ColumnDef } from '@tanstack/react-table';
import { Link } from '@inertiajs/react';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

export function SaleReturnList() {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [deleteConfirm, setDeleteConfirm] = useState<SaleReturn | null>(null);
    const [viewReturn, setViewReturn] = useState<SaleReturn | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);

    const canCreate = hasPermission('sale-return.create');
    const canView = hasPermission('sale-return.view');
    const canDelete = hasPermission('sale-return.delete');

    const apiDataSource: ApiDataSource<SaleReturn> = useMemo(
        () => ({
            fetchFunction: async (
                page: number,
                pageSize: number,
                sortBy?: string,
                sortOrder?: 'asc' | 'desc',
                searchTerm?: string,
            ) => {
                const response = await saleReturnService.list({
                    page,
                    per_page: pageSize,
                    search: searchTerm,
                    sort_by: sortBy || 'created_at',
                    sort_order: sortOrder || 'desc',
                });

                if (response.success && response.data) {
                    const items = Array.isArray(response.data)
                        ? response.data
                        : [];
                    return {
                        data: items,
                        totalCount: response.data.total ?? items.length,
                    };
                }

                throw new Error('Failed to fetch sale returns');
            },
            pageSize: 10,
            cache: true,
        }),
        [refreshKey],
    );

    const handleView = useCallback(async (returnTransaction: SaleReturn) => {
        try {
            const response = await saleReturnService.get(returnTransaction.id);
            if (response.success && response.data) {
                setViewReturn(response.data);
            }
        } catch (error: unknown) {
            console.error('Failed to load sale return details:', error);
        }
    }, []);

    const handleDelete = async (returnTransaction: SaleReturn) => {
        setIsDeleting(true);
        try {
            const response = await saleReturnService.delete(
                returnTransaction.id,
            );
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey((prev) => prev + 1);
            }
        } catch (error: unknown) {
            const msg =
                error &&
                typeof error === 'object' &&
                'message' in error &&
                typeof (error as { message: string }).message === 'string'
                    ? (error as { message: string }).message
                    : 'Failed to delete sale return';
            console.error('Failed to delete sale return:', error);
            toast({
                title: 'Error',
                description: msg,
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const columns: ColumnDef<SaleReturn>[] = useMemo(() => {
        const cols: ColumnDef<SaleReturn>[] = [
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
                accessorKey: 'reference_no',
                header: ({ column }) =>
                    createSortableHeader(
                        t('saleReturns.reference', 'Reference'),
                        column,
                    ),
                cell: ({ getValue }) => (
                    <span className="font-mono text-sm text-foreground">
                        {getValue() as string}
                    </span>
                ),
            },
            {
                id: 'source_sale',
                header: () =>
                    t('saleReturns.sourceSale', 'Original sale'),
                cell: ({ row }) => (
                    <span className="text-sm text-muted-foreground">
                        {row.original.sale?.reference_no ?? '—'}
                    </span>
                ),
            },
            {
                accessorKey: 'created_at',
                header: ({ column }) =>
                    createSortableHeader(t('common.date', 'Date'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as string;
                    if (!value) {
                        return <span className="text-muted-foreground">—</span>;
                    }
                    return (
                        <span className="text-sm text-foreground">
                            {new Date(value).toLocaleDateString()}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'customer',
                header: () => t('saleReturns.customer', 'Customer'),
                cell: ({ row }) => (
                    <span className="text-sm text-foreground">
                        {row.original.customer?.name || (
                            <span className="text-muted-foreground">—</span>
                        )}
                    </span>
                ),
            },
            {
                accessorKey: 'warehouse',
                header: () => t('saleReturns.warehouse', 'Warehouse'),
                cell: ({ row }) => (
                    <span className="text-sm text-foreground">
                        {row.original.warehouse?.name || (
                            <span className="text-muted-foreground">—</span>
                        )}
                    </span>
                ),
            },
            {
                accessorKey: 'grand_total',
                header: ({ column }) =>
                    createSortableHeader(
                        t('saleReturns.grandTotal', 'Grand Total'),
                        column,
                    ),
                cell: ({ getValue }) => {
                    const value = (getValue() as number) || 0;
                    return (
                        <span className="font-medium text-foreground">
                            {formatCurrency(value)}
                        </span>
                    );
                },
            },
        ];
        if (canView || canDelete) {
            cols.push({
                id: 'action',
                header: () => <div className="text-center">Action</div>,
                cell: ({ row }) => (
                    <div className="flex justify-center gap-2">
                        {canView && (
                            <Button
                                size="sm"
                                variant="outline"
                                title={t(
                                    'saleReturns.viewReturn',
                                    'View Return',
                                )}
                                aria-label={`View sale return #${row.original.id}`}
                                onClick={() => handleView(row.original)}
                            >
                                <Eye className="h-4 w-4" />
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                variant="destructive"
                                title={t(
                                    'saleReturns.deleteReturn',
                                    'Delete Return',
                                )}
                                aria-label={`Delete sale return #${row.original.id}`}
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
    }, [t, canView, canDelete, handleView]);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-3">
                <div>
                    <h1 className="mb-3 text-3xl font-bold">
                        {t('saleReturns.title', 'Sale Returns')}
                    </h1>
                    <p className="text-muted-foreground">
                        {t(
                            'saleReturns.subtitle',
                            'Manage sale return transactions',
                        )}
                    </p>
                </div>
                {canCreate && (
                    <Button size="lg" asChild>
                        <Link href="/sale-returns/create">
                            <Plus className="mr-2 h-4 w-4" />
                            {t('saleReturns.addReturn', 'Add Return')}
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
                        searchPlaceholder={t(
                            'saleReturns.searchReturns',
                            'Search sale returns...',
                        )}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t(
                            'saleReturns.noReturns',
                            'No sale returns found',
                        )}
                    />
                </CardContent>
            </Card>

            <Dialog
                open={!!viewReturn}
                onOpenChange={() => setViewReturn(null)}
            >
                <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>
                            {t('saleReturns.detailsTitle', { reference: viewReturn?.reference_no ?? '' })}
                        </DialogTitle>
                    </DialogHeader>
                    {viewReturn && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <strong>{t('saleReturns.detailsDate')}:</strong>{' '}
                                    {new Date(
                                        viewReturn.created_at || '',
                                    ).toLocaleDateString()}
                                </div>
                                <div>
                                    <strong>{t('saleReturns.detailsCustomer')}:</strong>{' '}
                                    {viewReturn.customer?.name ?? '—'}
                                </div>
                                <div>
                                    <strong>{t('saleReturns.detailsWarehouse')}:</strong>{' '}
                                    {viewReturn.warehouse?.name}
                                </div>
                                <div>
                                    <strong>
                                        {t(
                                            'saleReturns.sourceSale',
                                            'Original sale',
                                        )}
                                        :
                                    </strong>{' '}
                                    {viewReturn.sale?.reference_no ?? '—'}
                                </div>
                            </div>
                            {viewReturn.items &&
                                viewReturn.items.length > 0 && (
                                    <div>
                                        <strong>{t('saleReturns.detailsItems')}:</strong>
                                        <table className="mt-2 w-full">
                                            <thead>
                                                <tr className="border-b">
                                                    <th className="p-2 text-left">
                                                        {t('saleReturns.detailsProduct')}
                                                    </th>
                                                    <th className="p-2 text-right">
                                                        {t('saleReturns.quantity')}
                                                    </th>
                                                    <th className="p-2 text-right">
                                                        {t('saleReturns.detailsTotal')}
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {viewReturn.items.map(
                                                    (item, index) => (
                                                        <tr
                                                            key={index}
                                                            className="border-b"
                                                        >
                                                            <td className="p-2">
                                                                {item.product
                                                                    ?.name ||
                                                                    t('saleReturns.na')}
                                                            </td>
                                                            <td className="p-2 text-right">
                                                                {item.quantity}
                                                            </td>
                                                            <td className="p-2 text-right">
                                                                {formatCurrency(item.total)}
                                                            </td>
                                                        </tr>
                                                    ),
                                                )}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            <div className="space-y-2 border-t pt-4">
                                <div className="flex justify-between text-lg font-bold">
                                    <strong>{t('saleReturns.detailsGrandTotalLabel')}:</strong>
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
                title={t('saleReturns.deleteReturn', 'Delete Sale Return')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t(
                        'saleReturns.deleteConfirm',
                        'Are you sure you want to delete sale return',
                    )}{' '}
                    <strong>{deleteConfirm?.reference_no}</strong>?{' '}
                    {t(
                        'saleReturns.deleteWarning',
                        'This action will reverse stock changes and customer balance updates.',
                    )}
                </p>
            </FormModal>
        </div>
    );
}
