import { FormModal, DataTable, createSortableHeader } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { useTranslation } from '@/hooks/useTranslation';
import saleService, { Sale } from '@/lib/saleService';
import { toast } from '@/lib/toast';
import { Link } from '@inertiajs/react';
import { Eye, Trash2, Filter, X, FilterX, Wallet, Undo2 } from 'lucide-react';
import { useState, useMemo, useCallback, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ColumnDef } from '@tanstack/react-table';
import type { ApiDataSource } from '@/interface/DataTable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import warehouseService from '@/lib/warehouseService';
import userService from '@/lib/userService';
import { formatCurrency } from '@/lib/utils';
import { DatePicker } from '@/components/ui/date-picker';
import { parse } from 'date-fns';

export function SaleList() {
    const { t, i18n } = useTranslation();
    const { hasPermission } = usePermissions();
    const [deleteConfirm, setDeleteConfirm] = useState<Sale | null>(null);
    const [viewSale, setViewSale] = useState<Sale | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isRepaying, setIsRepaying] = useState(false);
    const [repayAmount, setRepayAmount] = useState<number>(0);
    const [repayPaymentMethod, setRepayPaymentMethod] = useState<number>(1);
    const [refreshKey, setRefreshKey] = useState(0);
    const [filtersOpen, setFiltersOpen] = useState(false);
    const [warehouseId, setWarehouseId] = useState<number | undefined>(undefined);
    const [userId, setUserId] = useState<number | undefined>(undefined);
    const [paymentStatus, setPaymentStatus] = useState<number | undefined>(undefined);
    const [paymentMethod, setPaymentMethod] = useState<number | undefined>(undefined);
    const [dateFrom, setDateFrom] = useState<string>('');
    const [dateTo, setDateTo] = useState<string>('');
    const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([]);
    const [users, setUsers] = useState<Array<{ id: number; name: string }>>([]);
    const canDelete = hasPermission('sales.delete');
    const canView = hasPermission('sales.view');
    const canCreateSaleReturn = hasPermission('sale-return.create');
    const hasAnyActionPermission =
        canView || canDelete || canCreateSaleReturn;
    useEffect(() => {
        const loadOptions = async () => {
            try {
                const [warehousesRes, usersRes] = await Promise.all([
                    warehouseService.all(),
                    userService.list({ per_page: 500 }),
                ]);

                if (warehousesRes.success && warehousesRes.data) {
                    setWarehouses(Array.isArray(warehousesRes.data) ? warehousesRes.data : []);
                }

                if (usersRes.success && usersRes.data) {
                    const usersData = Array.isArray(usersRes.data)
                        ? usersRes.data
                        : 'data' in usersRes.data && Array.isArray(usersRes.data.data)
                            ? usersRes.data.data
                            : [];
                    setUsers(usersData.map((u) => ({ id: u.id, name: u.name })));
                }
            } catch (error) {
                console.error('Failed to load filter options:', error);
            }
        };

        loadOptions();
    }, []);

    const apiDataSource: ApiDataSource<Sale> = useMemo(() => ({
        fetchFunction: async (page: number, pageSize: number, sortBy?: string, sortOrder?: 'asc' | 'desc', searchTerm?: string) => {
            const params: any = {
                page,
                per_page: pageSize,
                search: searchTerm,
                sort_by: sortBy || 'created_at',
                sort_order: sortOrder || 'desc',
            };

            if (warehouseId) params.warehouse_id = warehouseId;
            if (userId) params.user_id = userId;
            if (paymentStatus !== undefined) params.payment_status = paymentStatus;
            if (paymentMethod !== undefined) params.payment_method = paymentMethod;
            if (dateFrom) params.date_from = dateFrom;
            if (dateTo) params.date_to = dateTo;

            const response = await saleService.list(params);

            if (response.success && response.data) {
                if (response.meta) {
                    const dataArray = Array.isArray(response.data) ? response.data : [];
                    return {
                        data: dataArray,
                        totalCount: response.meta.total,
                    };
                }
                if (typeof response.data === 'object' && 'data' in response.data) {
                    return {
                        data: response.data.data,
                        totalCount: response.data.total,
                    };
                }
                return {
                    data: Array.isArray(response.data) ? response.data : [],
                    totalCount: Array.isArray(response.data) ? response.data.length : 0,
                };
            }
            throw new Error('Failed to fetch sales');
        },
        pageSize: 10,
        cache: true,
    }), [refreshKey, warehouseId, userId, paymentStatus, paymentMethod, dateFrom, dateTo]);

    const handleView = useCallback(async (sale: Sale) => {
        try {
            const response = await saleService.get(sale.id);
            if (response.success && response.data) {
                setViewSale(response.data);
            }
        } catch (error: any) {
            console.error('Failed to load sale details:', error);
        }
    }, []);

    useEffect(() => {
        if (!viewSale) return;
        const due = (viewSale.grand_total || 0) - (viewSale.paid_amount || 0);
        setRepayAmount(due > 0 ? Number(due.toFixed(2)) : 0);
        setRepayPaymentMethod(1);
        setIsRepaying(false);
    }, [viewSale?.id]);

    const handleDelete = async (sale: Sale) => {
        setIsDeleting(true);
        try {
            const response = await saleService.delete(sale.id);
            if (response.success) {
                setDeleteConfirm(null);
                setRefreshKey(prev => prev + 1);
            }
        } catch (error: any) {
            console.error('Failed to delete sale:', error);
            toast({
                title: t('common.error'),
                description: error.message || t('sales.toastDeleteFailed'),
                variant: 'destructive',
            });
        } finally {
            setIsDeleting(false);
        }
    };

    const handleRepayDue = useCallback(async () => {
        if (!viewSale) return;
        const dueAmount = (viewSale.grand_total || 0) - (viewSale.paid_amount || 0);
        if (dueAmount <= 0) {
            toast({ title: t('sales.toastNoDueTitle'), description: t('sales.toastNoDue'), variant: 'default' });
            return;
        }

        const amount = Math.max(0, repayAmount);
        if (amount <= 0) {
            toast({ title: t('sales.toastInvalidRepayTitle'), description: t('sales.toastInvalidRepay'), variant: 'destructive' });
            return;
        }

        setIsRepaying(true);
        try {
            const response = await saleService.repay(viewSale.id, {
                amount: Math.min(amount, dueAmount),
                payment_method: repayPaymentMethod,
            });

            if (response.success && response.data) {
                setViewSale(null);
                setRefreshKey(prev => prev + 1);
                toast({ title: t('sales.toastRepaySuccessTitle'), description: t('sales.toastRepaySuccess'), variant: 'success' });
            } else {
                toast({ title: t('common.error'), description: response.message || t('sales.toastRepayFailed'), variant: 'destructive' });
            }
        } catch (error: any) {
            toast({
                title: t('common.error'),
                description: error.message || t('sales.toastRepayFailed'),
                variant: 'destructive',
            });
        } finally {
            setIsRepaying(false);
        }
    }, [repayAmount, repayPaymentMethod, viewSale, t]);

    const getPaymentStatusBadge = (status: number) => {
        const statusMap: Record<number, { labelKey: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
            0: { labelKey: 'reports.paymentStatusLabel.pending', variant: 'outline' },
            1: { labelKey: 'reports.paymentStatusLabel.partial', variant: 'secondary' },
            2: { labelKey: 'reports.paymentStatusLabel.paid', variant: 'default' },
            3: { labelKey: 'reports.paymentStatusLabel.due', variant: 'destructive' },
        };

        const statusInfo = statusMap[status] || { labelKey: 'reports.paymentStatusLabel.unknown', variant: 'outline' };
        return <Badge variant={statusInfo.variant}>{t(statusInfo.labelKey)}</Badge>;
    };

    const getPaymentMethodLabel = (method: number | null | undefined) => {
        if (!method) return '—';
        const methodMap: Record<number, string> = {
            1: 'reports.paymentMethodLabel.cash',
            2: 'reports.paymentMethodLabel.kpay',
            3: 'reports.paymentMethodLabel.wave',
            4: 'reports.paymentMethodLabel.bank',
        };
        const key = methodMap[method];
        return key ? t(key) : t('reports.paymentStatusLabel.unknown');
    };

    const handleResetFilters = () => {
        setWarehouseId(undefined);
        setUserId(undefined);
        setPaymentStatus(undefined);
        setPaymentMethod(undefined);
        setDateFrom('');
        setDateTo('');
        setRefreshKey(prev => prev + 1);
    };

    const hasActiveFilters = warehouseId || userId || paymentStatus !== undefined || paymentMethod !== undefined || dateFrom || dateTo;
    const parseYmd = (v: string): Date | undefined => {
        if (!v) return undefined;
        const d = parse(v, 'yyyy-MM-dd', new Date());
        return Number.isNaN(d.getTime()) ? undefined : d;
    };
    const toYmd = (d: Date | undefined): string =>
        d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';

    const columns: ColumnDef<Sale>[] = useMemo(() => {
        const cols: ColumnDef<Sale>[] = [
            {
                id: "no",
                header: () => <div className="text-center">{t('sales.rowNo')}</div>,
                cell: ({ row }) => (
                    <div className="text-sm font-medium text-muted-foreground text-center">
                        {row.index + 1}
                    </div>
                ),
            },
            {
                accessorKey: 'reference_no',
                header: ({ column }) => createSortableHeader(t('sales.reference', 'Reference'), column),
                cell: ({ row }) => {
                    const sale = row.original;
                    return (
                        <span className="font-medium text-foreground">{sale.reference_no}</span>
                    );
                },
            },
            {
                accessorKey: 'date',
                header: ({ column }) => createSortableHeader(t('sales.date', 'Date'), column),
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
                accessorKey: 'warehouse',
                header: () => t('sales.warehouse', 'Warehouse'),
                cell: ({ row }) => {
                    const warehouse = row.original.warehouse;
                    return (
                        <span className="text-sm text-foreground">
                            {warehouse?.name || <span className="text-muted-foreground">—</span>}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'customer',
                header: () => t('sales.customer', 'Customer'),
                cell: ({ row }) => {
                    const customer = row.original.customer;
                    return (
                        <span className="text-sm text-foreground">
                            {customer?.name || <span className="text-muted-foreground">{t('sales.walkInCustomer')}</span>}
                        </span>
                    );
                },
            },
            {
                id: 'sale_by',
                header: () => t('sales.saleBy', 'Sale By'),
                cell: ({ row }) => {
                    return (
                        <span className="text-sm text-muted-foreground">
                            {row.original.user?.name || '—'}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'note',
                header: () => t('sales.note', 'Note'),
                cell: ({ getValue }) => {
                    const note = getValue() as string | null | undefined;
                    if (!note) return <span className="text-sm text-muted-foreground">—</span>;
                    const trimmed = note.length > 30 ? `${note.slice(0, 30)}…` : note;

                    if (note.length > 30) {
                        return (
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <span className="text-sm text-muted-foreground block max-w-[220px] truncate">
                                        {trimmed}
                                    </span>
                                </TooltipTrigger>
                                <TooltipContent side="top">{note}</TooltipContent>
                            </Tooltip>
                        );
                    }

                    return <span className="text-sm text-muted-foreground">{trimmed}</span>;
                },
            },
            {
                accessorKey: 'grand_total',
                header: ({ column }) => createSortableHeader(t('sales.total', 'Total'), column),
                cell: ({ getValue }) => {
                    const value = getValue() as number;
                    return (
                        <span className="font-medium text-foreground">
                            {formatCurrency(value || 0, 'MMK', 2)}
                        </span>
                    );
                },
            },
            {
                accessorKey: 'paid_amount',
                header: () => t('sales.paid', 'Paid'),
                cell: ({ row }) => {
                    const sale = row.original;
                    const dueAmount = sale.grand_total - sale.paid_amount;
                    return (
                        <div className="text-sm">
                            <div className="font-medium text-foreground">
                                {formatCurrency(sale.paid_amount || 0, 'MMK', 2)}
                            </div>
                            {dueAmount > 0 && (
                                <div className="text-xs text-destructive">
                                    {t('sales.duePrefix')}: {formatCurrency(dueAmount, 'MMK', 2)}
                                </div>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: 'payment_status',
                header: () => t('sales.paymentStatus', 'Payment Status'),
                cell: ({ getValue }) => {
                    const status = getValue() as number;
                    return getPaymentStatusBadge(status);
                },
            },
            {
                accessorKey: 'payment_method',
                header: () => t('sales.paymentMethod', 'Payment Method'),
                cell: ({ getValue }) => {
                    const method = getValue() as number | null | undefined;
                    return (
                        <span className="text-sm text-muted-foreground">
                            {getPaymentMethodLabel(method)}
                        </span>
                    );
                },
            },
        ];

        if (hasAnyActionPermission) {
            cols.push({
                id: "action",
                header: () => <div className="text-center">{t('sales.action')}</div>,
                cell: ({ row }) => (
                    <div className="flex gap-2 justify-center">
                        <Button
                            size="sm"
                            variant="outline"
                            title={t('sales.viewSale')}
                            onClick={() => handleView(row.original)}
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                        {((row.original.grand_total || 0) - (row.original.paid_amount || 0)) > 0 && (
                            <Button
                                size="sm"
                                variant="outline"
                                title={t('sales.repayDue')}
                                onClick={() => handleView(row.original)}
                            >
                                <Wallet className="h-4 w-4" />
                            </Button>
                        )}
                        {canCreateSaleReturn && (
                            <Button
                                size="sm"
                                variant="secondary"
                                title={t(
                                    'sales.returnFromSale',
                                    'Process return from this sale',
                                )}
                                asChild
                            >
                                <Link
                                    href={`/sale-returns/create?sale_id=${row.original.id}`}
                                >
                                    <Undo2 className="h-4 w-4" />
                                </Link>
                            </Button>
                        )}
                        {canDelete && (
                            <Button
                                size="sm"
                                variant="destructive"
                                title={t('sales.deleteSaleButton')}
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
    }, [t, i18n.language, canDelete, canCreateSaleReturn, hasAnyActionPermission, handleView]);

    if (!canView) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <p className="text-muted-foreground">You do not have permission to view sales.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                    <h1 className="text-3xl mb-3 font-bold">{t('sales.title', 'Sales')}</h1>
                    <p className="text-muted-foreground">
                        {t('sales.subtitle', 'View and manage sales records')}
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {hasActiveFilters && (
                        <Badge variant="secondary">
                            {t('sales.activeFilters')}
                        </Badge>
                    )}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setFiltersOpen(!filtersOpen)}
                    >
                        {filtersOpen ? <FilterX className="h-4 w-4 mr-2" /> : <Filter className="h-4 w-4 mr-2" />}
                        {filtersOpen ? t('sales.hideFilters') : t('sales.showFilters')}
                    </Button>
                </div>
            </div>

            {/* Filters */}
            {filtersOpen && (
                <Card>
                    <CardContent className="pt-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label>{t('reports.filters.warehouse')}</Label>
                                <Select
                                    value={warehouseId?.toString() || 'all'}
                                    onValueChange={(value) => {
                                        setWarehouseId(value === 'all' ? undefined : parseInt(value));
                                        setRefreshKey(prev => prev + 1);
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={t('reports.filters.allWarehouses')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">{t('reports.filters.allWarehouses')}</SelectItem>
                                        {warehouses.map((warehouse) => (
                                            <SelectItem key={warehouse.id} value={warehouse.id.toString()}>
                                                {warehouse.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>{t('reports.filters.staff')}</Label>
                                <Select
                                    value={userId?.toString() || 'all'}
                                    onValueChange={(value) => {
                                        setUserId(value === 'all' ? undefined : parseInt(value));
                                        setRefreshKey(prev => prev + 1);
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={t('reports.filters.allStaff')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">{t('reports.filters.allStaff')}</SelectItem>
                                        {users.map((user) => (
                                            <SelectItem key={user.id} value={user.id.toString()}>
                                                {user.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>{t('reports.filters.paymentStatus')}</Label>
                                <Select
                                    value={paymentStatus?.toString() || 'all'}
                                    onValueChange={(value) => {
                                        setPaymentStatus(value === 'all' ? undefined : parseInt(value));
                                        setRefreshKey(prev => prev + 1);
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={t('reports.filters.allStatuses')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">{t('reports.filters.allStatuses')}</SelectItem>
                                        <SelectItem value="0">{t('reports.paymentStatusLabel.pending')}</SelectItem>
                                        <SelectItem value="1">{t('reports.paymentStatusLabel.partial')}</SelectItem>
                                        <SelectItem value="2">{t('reports.paymentStatusLabel.paid')}</SelectItem>
                                        <SelectItem value="3">{t('reports.paymentStatusLabel.due')}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>{t('reports.filters.paymentMethod')}</Label>
                                <Select
                                    value={paymentMethod?.toString() || 'all'}
                                    onValueChange={(value) => {
                                        setPaymentMethod(value === 'all' ? undefined : parseInt(value));
                                        setRefreshKey(prev => prev + 1);
                                    }}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder={t('reports.filters.allMethods')} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">{t('reports.filters.allMethods')}</SelectItem>
                                        <SelectItem value="1">{t('reports.paymentMethodLabel.cash')}</SelectItem>
                                        <SelectItem value="2">{t('reports.paymentMethodLabel.kpay')}</SelectItem>
                                        <SelectItem value="3">{t('reports.paymentMethodLabel.wave')}</SelectItem>
                                        <SelectItem value="4">{t('reports.paymentMethodLabel.bank')}</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>{t('reports.filters.dateFrom')}</Label>
                                <DatePicker
                                    value={parseYmd(dateFrom)}
                                    onChange={(d) => {
                                        setDateFrom(toYmd(d));
                                        setRefreshKey(prev => prev + 1);
                                    }}
                                    placeholder={t('sales.pickDate')}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>{t('reports.filters.dateTo')}</Label>
                                <DatePicker
                                    value={parseYmd(dateTo)}
                                    onChange={(d) => {
                                        setDateTo(toYmd(d));
                                        setRefreshKey(prev => prev + 1);
                                    }}
                                    placeholder={t('sales.pickDate')}
                                />
                            </div>
                        </div>

                        {hasActiveFilters && (
                            <div className="mt-4 flex justify-end">
                                <Button variant="outline" size="sm" onClick={handleResetFilters}>
                                    <X className="h-4 w-4 mr-2" />
                                    {t('sales.resetFilters')}
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            {/* Data Table */}
            <Card>
                <CardContent>
                    <DataTable
                        refreshKey={refreshKey}
                        columns={columns}
                        apiDataSource={apiDataSource}
                        searchKey="reference_no"
                        searchPlaceholder={t('sales.searchSales', 'Search by reference, staff, warehouse...')}
                        enableRowSelection={false}
                        enablePagination
                        enableServerSideSorting
                        enableCustomPagination
                        showPaginationInfo
                        showSelectedCount={false}
                        emptyMessage={t('sales.noSales', 'No sales found')}
                    />
                </CardContent>
            </Card>

            {/* View Sale Dialog */}
            <Dialog open={!!viewSale} onOpenChange={(open) => !open && setViewSale(null)}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{t('sales.detailsTitle', { reference: viewSale?.reference_no ?? '' })}</DialogTitle>
                        <DialogDescription>
                            {viewSale?.date && new Date(viewSale.date).toLocaleDateString()}
                        </DialogDescription>
                    </DialogHeader>
                    {viewSale && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label className="font-bold">{t('sales.warehouse')}</Label>
                                    <p className="font-medium">{viewSale.warehouse?.name}</p>
                                </div>
                                <div>
                                    <Label className="font-bold">{t('sales.customer')}</Label>
                                    <p className="font-medium">{viewSale.customer?.name || t('sales.walkInCustomer')}</p>
                                </div>
                                <div>
                                    <Label className="font-bold">{t('sales.saleBy')}</Label>
                                    <p className="font-medium">{viewSale.user?.name || '-'}</p>
                                </div>
                                <div>
                                    <Label className="font-bold">{t('sales.paymentStatus')}</Label>
                                    <div className="mt-1">{getPaymentStatusBadge(viewSale.payment_status)}</div>
                                </div>
                                <div>
                                    <Label className="font-bold">{t('sales.paymentMethod')}</Label>
                                    <p className="font-medium">{getPaymentMethodLabel(viewSale.payment_method)}</p>
                                </div>
                                <div>
                                    <Label className="font-bold">{t('sales.totalAmount')}</Label>
                                    <p className="font-medium">{formatCurrency(viewSale.total_amount || 0, 'MMK', 2)}</p>
                                </div>
                                <div>
                                    <Label className="font-bold">{t('sales.discount')}</Label>
                                    <p className="font-medium">{formatCurrency(viewSale.discount || 0, 'MMK', 2)}</p>
                                </div>
                                <div>
                                    <Label className="font-bold">{t('sales.grandTotal')}</Label>
                                    <p className="font-medium text-lg">{formatCurrency(viewSale.grand_total || 0, 'MMK', 2)}</p>
                                </div>
                                <div>
                                    <Label className="font-bold">{t('sales.totalPaid')}</Label>
                                    <p className="font-medium">{formatCurrency(viewSale.paid_amount || 0, 'MMK', 2)}</p>
                                </div>
                                {viewSale.note && (
                                    <div className="col-span-2">
                                        <Label className="font-bold">{t('sales.saleNote')}</Label>
                                        <p className="font-medium whitespace-pre-wrap break-words">{viewSale.note}</p>
                                    </div>
                                )}
                            </div>

                            {/* Payment Summary + History */}
                            <div className="border rounded-lg p-4 space-y-3 bg-muted/20">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <Label>{t('sales.paymentHistory')}</Label>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {t('sales.paymentHistoryHint')}
                                        </p>
                                    </div>
                                    {(() => {
                                        const due = (viewSale.grand_total || 0) - (viewSale.paid_amount || 0);
                                        return (
                                            <Badge variant={due > 0 ? 'destructive' : 'secondary'}>
                                                {t('sales.dueBadge')}: {formatCurrency(due, 'MMK', 2)}
                                            </Badge>
                                        );
                                    })()}
                                </div>

                                {(() => {
                                    const paid = viewSale.paid_amount || 0;
                                    const payments = viewSale.payments ?? [];
                                    const hasPayments = payments.length > 0;
                                    const paymentEntries = hasPayments
                                        ? payments.slice().sort((a: any, b: any) =>
                                            (a.created_at || '').localeCompare(b.created_at || '')
                                        )
                                        : paid > 0
                                            ? [
                                                  {
                                                      id: `initial-${viewSale.id}`,
                                                      sale_id: viewSale.id,
                                                      payment_method: viewSale.payment_method ?? 1,
                                                      amount: paid,
                                                      created_at: viewSale.created_at ?? viewSale.date ?? '',
                                                  },
                                              ]
                                            : [];

                                    return paymentEntries.length > 0 ? (
                                    <div className="border rounded-md overflow-hidden">
                                        <table className="w-full text-sm">
                                            <thead className="bg-muted">
                                                <tr>
                                                    <th className="text-left p-2 font-medium">{t('sales.date')}</th>
                                                    <th className="text-left p-2 font-medium">{t('sales.paymentMethodShort')}</th>
                                                    <th className="text-right p-2 font-medium">{t('sales.amount')}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {paymentEntries.map((p: any) => (
                                                        <tr key={p.id} className="border-t">
                                                            <td className="p-2 text-muted-foreground">
                                                                {p.created_at ? new Date(p.created_at).toLocaleString() : '-'}
                                                            </td>
                                                            <td className="p-2">
                                                                {getPaymentMethodLabel(p.payment_method)}
                                                            </td>
                                                            <td className="p-2 text-right font-medium">
                                                                {formatCurrency(p.amount || 0, 'MMK', 2)}
                                                            </td>
                                                        </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                    ) : (
                                    <p className="text-sm text-muted-foreground">
                                        {t('sales.noPaymentsYet')}
                                    </p>
                                    );
                                })()}
                            </div>

                            {((viewSale.grand_total || 0) - (viewSale.paid_amount || 0)) > 0 && (
                                <div className="border rounded-lg p-4 space-y-4 bg-muted/20">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <Label className="text-muted-foreground">{t('sales.repayDueSection')}</Label>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {t('sales.repayDueHint')}
                                            </p>
                                        </div>
                                        <Badge variant="destructive">
                                            {t('sales.dueBadge')}: {formatCurrency((viewSale.grand_total || 0) - (viewSale.paid_amount || 0), 'MMK', 2)}
                                        </Badge>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>{t('sales.amountToRepay')}</Label>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                value={repayAmount.toString()}
                                                onChange={(e) => setRepayAmount(parseFloat(e.target.value) || 0)}
                                            />
                                            <p className="text-xs text-muted-foreground">
                                                {t('sales.quickActions')}:
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setRepayAmount((viewSale.grand_total || 0) - (viewSale.paid_amount || 0))
                                                    }
                                                >
                                                    {t('sales.payFull')}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        setRepayAmount(
                                                            Number(
                                                                (((viewSale.grand_total || 0) - (viewSale.paid_amount || 0)) * 0.5).toFixed(2)
                                                            )
                                                        )
                                                    }
                                                >
                                                    {t('sales.pay50')}
                                                </Button>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label>{t('sales.paymentMethod')}</Label>
                                            <Select
                                                value={repayPaymentMethod?.toString() || '1'}
                                                onValueChange={(v) => setRepayPaymentMethod(parseInt(v, 10))}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder={t('sales.selectMethod')} />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="1">{t('reports.paymentMethodLabel.cash')}</SelectItem>
                                                    <SelectItem value="2">{t('reports.paymentMethodLabel.kpay')}</SelectItem>
                                                    <SelectItem value="3">{t('reports.paymentMethodLabel.wave')}</SelectItem>
                                                    <SelectItem value="4">{t('reports.paymentMethodLabel.bank')}</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            {viewSale.customer_id ? (
                                                <p className="text-xs text-muted-foreground">
                                                    {t('sales.customerBalanceHint')}
                                                </p>
                                            ) : (
                                                <p className="text-xs text-muted-foreground">
                                                    {t('sales.walkInRepayHint')}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex justify-end gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => {
                                                const due = (viewSale.grand_total || 0) - (viewSale.paid_amount || 0);
                                                setRepayAmount(due > 0 ? due : 0);
                                                setRepayPaymentMethod(1);
                                            }}
                                            disabled={isRepaying}
                                        >
                                            {t('common.reset')}
                                        </Button>
                                        <Button
                                            type="button"
                                            onClick={handleRepayDue}
                                            disabled={isRepaying}
                                        >
                                            {isRepaying ? t('sales.processing') : t('sales.confirmRepayment')}
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {viewSale.items && viewSale.items.length > 0 && (
                                <div>
                                    <Label className="text-muted-foreground mb-2 block">{t('sales.items')}</Label>
                                    <div className="border rounded-lg overflow-hidden">
                                        <table className="w-full">
                                            <thead className="bg-muted">
                                                <tr>
                                                    <th className="p-2 text-left text-sm font-medium">{t('sales.product')}</th>
                                                    <th className="p-2 text-center text-sm font-medium">{t('sales.quantity')}</th>
                                                    <th className="p-2 text-right text-sm font-medium">{t('sales.unitPrice')}</th>
                                                    <th className="p-2 text-right text-sm font-medium">{t('sales.subtotal')}</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {viewSale.items.map((item, index) => (
                                                    <tr key={index} className="border-t">
                                                        <td className="p-2">
                                                            <div className="font-medium">{item.product?.name}</div>
                                                            <div className="text-xs text-muted-foreground">{item.product?.code}</div>
                                                        </td>
                                                        <td className="p-2 text-center">{item.quantity}</td>
                                                        <td className="p-2 text-right">{formatCurrency(item.unit_price || 0, 'MMK', 2)}</td>
                                                        <td className="p-2 text-right font-medium">{formatCurrency(item.sub_total || 0, 'MMK', 2)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {viewSale.note && (
                                <div>
                                    <Label className="text-muted-foreground">{t('sales.note')}</Label>
                                    <p className="mt-1 text-sm">{viewSale.note}</p>
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Modal */}
            <FormModal
                open={!!deleteConfirm}
                onClose={() => setDeleteConfirm(null)}
                title={t('sales.deleteSale', 'Delete Sale')}
                isDelete={true}
                loading={isDeleting}
                onSubmit={() => deleteConfirm && handleDelete(deleteConfirm)}
            >
                <p>
                    {t('sales.deleteConfirm', 'Are you sure you want to delete sale')} <strong>{deleteConfirm?.reference_no}</strong>?{' '}
                    {t('sales.deleteWarning', 'This action cannot be undone.')}
                </p>
            </FormModal>
        </div>
    );
}
