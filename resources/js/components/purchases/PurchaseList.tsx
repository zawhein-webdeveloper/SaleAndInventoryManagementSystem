import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import purchaseService, { Purchase } from '@/lib/purchaseService';
import { toast } from '@/lib/toast';
import { Link } from '@inertiajs/react';
import { Eye, Plus, Trash2, Edit, Undo2 } from 'lucide-react';
import { useRef, useState, useMemo, useCallback } from 'react';
import { PurchaseForm, PurchaseFormRef } from './PurchaseForm';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';

export function PurchaseList() {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<Purchase | null>(null);
    const [viewPurchase, setViewPurchase] = useState<Purchase | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [refreshKey, setRefreshKey] = useState(0);
    const formRef = useRef<PurchaseFormRef>(null);
    const canCreate = hasPermission('purchases.create');
    const canEdit = hasPermission('purchases.edit');
    const canDelete = hasPermission('purchases.delete');
    const canCreatePurchaseReturn = hasPermission('purchase-returns.create');
    const hasAnyActionPermission = canEdit || canDelete || canCreatePurchaseReturn;

    const apiDataSource: ApiDataSource<Purchase> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const response = await purchaseService.list({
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
            throw new Error('Failed to fetch purchases');
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey]);

    const handleCreate = () => {
        setEditingPurchase(null);
        setIsModalOpen(true);
    };

    const handleEdit = useCallback(async (purchase: Purchase) => {
        try {
            const response = await purchaseService.get(purchase.id);
            if (response.success && response.data) {
                setEditingPurchase(response.data);
                setIsModalOpen(true);
            }
        } catch (error: any) {
            toast({
                title: 'Error',
                description: error.message || 'Failed to load purchase',
                variant: 'destructive',
            });
        }
    }, []);

    const handleView = useCallback(async (purchase: Purchase) => {
        try {
            const response = await purchaseService.get(purchase.id);
            if (response.success && response.data) {
                setViewPurchase(response.data);
            }
        } catch (error: any) {
            console.error('Failed to load purchase details:', error);
        }
    }, []);

    const handleDelete = async (purchase: Purchase) => {
        setIsDeleting(true);
        try {
            const response = await purchaseService.delete(purchase.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete purchase:', error);
            toast({
                title: 'Error',
                description: error.message || 'Failed to delete purchase',
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleFormSuccess = () => {
        setIsModalOpen(false);
        setEditingPurchase(null);
        setRefreshKey(prev => prev + 1);
    };

    const getPaymentStatusBadge = (status: number) => {
        const statusMap: Record<number, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
            0: { label: t('purchases.paymentStatusPending', 'Pending'), variant: 'outline' },
            1: { label: t('purchases.paymentStatusPartial', 'Partial'), variant: 'secondary' },
            2: { label: t('purchases.paymentStatusPaid', 'Paid'), variant: 'default' },
            3: { label: t('purchases.paymentStatusDue', 'Due'), variant: 'destructive' },
        };

        const statusInfo = statusMap[status] || { label: t('purchases.unknown', 'Unknown'), variant: 'outline' };
        return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
    };

    const getStatusBadge = (status: number) => {
        const statusMap: Record<number, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
            1: { label: t('purchases.statusReceived', 'Received'), variant: 'default' },
            2: { label: t('purchases.statusPending', 'Pending'), variant: 'secondary' },
        };

        const statusInfo = statusMap[status] || { label: t('purchases.unknown', 'Unknown'), variant: 'outline' };
        return <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>;
    };

    const columns: ColumnDef<Purchase>[] = useMemo(() => {
        const cols: ColumnDef<Purchase>[] = [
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
                header: ({ column }) => createSortableHeader(t('purchases.reference', 'Reference'), column),
                cell: ({ row }) => {
                    const purchase = row.original;
                    return (
                        <span className="font-medium text-foreground">{purchase.reference_no}</span>
                    );
                },
            },
            {
                accessorKey: 'date',
                header: ({ column }) => createSortableHeader(t('purchases.date', 'Date'), column),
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
                header: () => t('purchases.supplier', 'Supplier'),
                cell: ({ row }) => {
                    const purchase = row.original;
                    return (
                        <span className="text-sm text-foreground">
                            {purchase.supplier?.name || '—'}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'warehouse',
                header: () => t('purchases.warehouse', 'Warehouse'),
                cell: ({ row }) => {
                    const purchase = row.original;
                    return (
                        <span className="text-sm text-foreground">
                            {purchase.warehouse?.name || '—'}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'grand_total',
                header: ({ column }) => createSortableHeader(t('purchases.grandTotal', 'Grand Total'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as number;
                    return (
                        <span className="text-sm font-medium">
                            {formatCurrency(value || 0)}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'paid_amount',
                header: ({ column }) => createSortableHeader(t('purchases.paid', 'Paid'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as number;
                    return (
                        <span className="text-sm">
                            {formatCurrency(value || 0)}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'payment_status',
                header: ({ column }) => createSortableHeader(t('purchases.paymentStatus', 'Payment Status'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as number;
                    return getPaymentStatusBadge(value);
                },
            },
            {
                accessorKey: 'status',
                header: ({ column }) => createSortableHeader(t('purchases.status', 'Status'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as number;
                    return getStatusBadge(value);
                },
            },
        ];

        if (hasAnyActionPermission) {
            cols.push({
                id: "action",
                header: () => <div className="text-center">{t('purchases.action', 'Action')}</div>,
                cell: ({ row }) => (
                    <div className="flex gap-2 justify-center">
                        <Button
                            size="sm"
                            title={t('purchases.viewPurchase', 'View Purchase')}
                            aria-label={`View purchase #${row.original.id}`}
                            variant="outline"
                            onClick={() => handleView(row.original)}
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                        {canEdit && (
                            <Button
                                size="sm"
                                title={t('purchases.editPurchase', 'Edit Purchase')}
                                aria-label={`Edit purchase #${row.original.id}`}
                                variant="outline"
                                onClick={() => handleEdit(row.original)}
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {canCreatePurchaseReturn && (
                            <Button
                                size="sm"
                                variant="secondary"
                                title={t(
                                    'purchases.returnFromPurchase',
                                    'Process return from this purchase',
                                )}
                                asChild
                            >
                                <Link
                                    href={`/purchase-returns/create?purchase_id=${row.original.id}`}
                                >
                                    <Undo2 className="h-4 w-4" />
                                </Link>
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                title={t('purchases.deletePurchase', 'Delete Purchase')}
                                aria-label={`Delete purchase #${row.original.id}`}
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
    }, [t, canEdit, canDelete, canCreatePurchaseReturn, hasAnyActionPermission, handleView, handleEdit]);

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">{t('purchases.title', 'Purchases')}</h1>
                    <p className="text-muted-foreground">
                        {t('purchases.subtitle', 'Manage your purchase orders')}
                    </p>
                </div>
                {canCreate && (
                    <Button
                        size="lg"
                        onClick={handleCreate}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        {t('purchases.addPurchase', 'Add Purchase')}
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
                        searchKey="reference_no"
                        searchPlaceholder={t('purchases.searchPurchases', 'Search purchases...')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('purchases.noPurchases', 'No purchases found')}
                    />
                </CardContent>
            </Card>

            {/* Create Modal */}
            <FormModal
                open={isModalOpen}
                onClose={() => { setIsModalOpen(false); setEditingPurchase(null); }}
                title={editingPurchase ? t('purchases.editPurchase', 'Edit Purchase') : t('purchases.createPurchase', 'Create Purchase')}
                width="md:min-w-[900px]"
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
                <PurchaseForm
                    ref={formRef}
                    purchase={editingPurchase}
                    onSuccess={handleFormSuccess}
                    onCancel={() => { setIsModalOpen(false); setEditingPurchase(null); }}
                />
            </FormModal>

            {/* View Purchase Dialog */}
            <Dialog open={!!viewPurchase} onOpenChange={() => setViewPurchase(null)}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{t('purchases.purchaseDetailsWithRef', { reference: viewPurchase?.reference_no, defaultValue: `Purchase Details - ${viewPurchase?.reference_no}` })}</DialogTitle>
                    </DialogHeader>
                    {viewPurchase && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <strong>{t('purchases.date', 'Date')}:</strong> {new Date(viewPurchase.date).toLocaleDateString()}
                                </div>
                                <div>
                                    <strong>{t('purchases.supplier', 'Supplier')}:</strong> {viewPurchase.supplier?.name}
                                </div>
                                <div>
                                    <strong>{t('purchases.warehouse', 'Warehouse')}:</strong> {viewPurchase.warehouse?.name}
                                </div>
                                <div>
                                    <strong>{t('purchases.status', 'Status')}:</strong> {getStatusBadge(viewPurchase.status)}
                                </div>
                            </div>
                            {viewPurchase.items && viewPurchase.items.length > 0 && (
                                <div>
                                    <strong>{t('purchases.item', 'Items')}:</strong>
                                    <table className="w-full mt-2">
                                        <thead>
                                            <tr className="border-b">
                                                <th className="text-left p-2">{t('purchases.product', 'Product')}</th>
                                                <th className="text-right p-2">{t('purchases.quantity', 'Quantity')}</th>
                                                <th className="text-right p-2">{t('purchases.unitCost', 'Unit Cost')}</th>
                                                <th className="text-right p-2">{t('purchases.total', 'Total')}</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {viewPurchase.items.map((item, index) => (
                                                <tr key={index} className="border-b">
                                                    <td className="p-2">{item.product?.name || 'N/A'}</td>
                                                    <td className="text-right p-2">{item.quantity}</td>
                                                    <td className="text-right p-2">
                                                        {formatCurrency(item.net_unit_cost)}
                                                    </td>
                                                    <td className="text-right p-2">
                                                        {formatCurrency(item.total || item.quantity * item.net_unit_cost)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            <div className="space-y-2 pt-4 border-t">
                                <div className="flex justify-between">
                                    <strong>{t('purchases.subtotal', 'Subtotal')}:</strong>
                                    <span>
                                        {formatCurrency(viewPurchase.total_amount)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <strong>{t('purchases.discount', 'Discount')}:</strong>
                                    <span>
                                        {formatCurrency(viewPurchase.discount)}
                                    </span>
                                </div>
                                <div className="flex justify-between font-bold text-lg">
                                    <strong>{t('purchases.grandTotal', 'Grand Total')}:</strong>
                                    <span>
                                        {formatCurrency(viewPurchase.grand_total)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <strong>{t('purchases.paid', 'Paid')}:</strong>
                                    <span>
                                        {formatCurrency(viewPurchase.paid_amount)}
                                    </span>
                                </div>
                                {(viewPurchase.grand_total - viewPurchase.paid_amount) > 0 && (
                                    <div className="flex justify-between text-destructive font-semibold">
                                        <strong>{t('purchases.due', 'Due')}:</strong>
                                        <span>
                                            {formatCurrency(viewPurchase.grand_total - viewPurchase.paid_amount)}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('purchases.deletePurchase', 'Delete Purchase')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('purchases.deleteConfirm', 'Are you sure you want to delete purchase')} <strong>{deleteConfirm?.reference_no}</strong>?{' '}
                    {t('purchases.deleteWarning', 'This action will reverse stock changes and cannot be undone.')}
                </p>
            </FormModal>
        </div>
    );
}

