import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDataTable } from '@/components/common';
import type { DataTableColumn } from '@/components/common';
import reportService, { ReportSummary } from '@/lib/reportService';
import { ReportFilters } from './ReportFilters';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sale } from '@/lib/saleService';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/lib/toast';
import { formatCurrency } from '@/lib/utils';

export function SalesReport() {
    const { t, i18n } = useTranslation();
    const [sales, setSales] = useState<Sale[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [pageSize, setPageSize] = useState(15);
    const [filters, setFilters] = useState<Record<string, any>>({});
    const [summary, setSummary] = useState<ReportSummary | null>(null);

    const loadReport = async (page = 1, currentFilters = filters, perPage = 15) => {
        setIsLoading(true);
        try {
            const params: any = {
                page,
                per_page: perPage,
                ...currentFilters,
            };
            // Remove empty filters
            Object.keys(params).forEach((key) => {
                if (params[key] === '' || params[key] === null || params[key] === undefined) {
                    delete params[key];
                }
            });

            const response = await reportService.sales(params);
            if (response.success && response.data) {
                setSales(response.data.data);
                setTotalPages(response.data.last_page);
                setCurrentPage(response.data.current_page);
                setTotal(response.data.total || 0);
                setSummary(response.summary || null);
            }
        } catch (error: any) {
            toast({
                title: t('common.error'),
                description: error.message || t('reports.loadFailed.sales'),
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadReport();
    }, []);

    const handleFilterChange = (newFilters: Record<string, any>) => {
        setFilters(newFilters);
        setCurrentPage(1);
        loadReport(1, newFilters, pageSize);
    };

    const handleReset = () => {
        const emptyFilters = {};
        setFilters(emptyFilters);
        setCurrentPage(1);
        loadReport(1, emptyFilters, pageSize);
    };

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

    const columns: DataTableColumn<Sale>[] = useMemo(
        () => [
            {
                key: 'date',
                label: t('reports.columns.date'),
                sortable: true,
                render: (value) => (value ? new Date(value).toLocaleDateString() : '-'),
            },
            {
                key: 'reference_no',
                label: t('reports.columns.reference'),
                sortable: true,
            },
            {
                key: 'user',
                label: t('reports.columns.staff'),
                render: (value, row) => row.user?.name || '-',
            },
            {
                key: 'warehouse',
                label: t('reports.columns.warehouse'),
                render: (value, row) => row.warehouse?.name || '-',
            },
            {
                key: 'grand_total',
                label: t('reports.columns.grandTotal'),
                sortable: true,
                render: (value) => formatCurrency(value || 0),
            },
            {
                key: 'profit',
                label: t('reports.columns.profit'),
                sortable: true,
                render: (value) => {
                    const profit = (value as number) || 0;
                    return (
                        <span className={profit >= 0 ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                            {formatCurrency(profit)}
                        </span>
                    );
                },
            },
            {
                key: 'paid_amount',
                label: t('reports.columns.paid'),
                render: (value) => formatCurrency(value || 0),
            },
            {
                key: 'payment_status',
                label: t('reports.columns.status'),
                render: (value) => getPaymentStatusBadge(value as number),
            },
        ],
        [t, i18n.language],
    );

    return (
        <div className="space-y-4">
            <ReportFilters
                type="sales"
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleReset}
            />

            <p className="text-sm text-muted-foreground">
                {t(
                    'reports.salesVsReturnsHint',
                    'Invoices use the sale date; sale returns use the return date. Warehouse, customer, and staff filters apply to both.',
                )}
            </p>

            {summary && (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <Card className="lg:col-span-5">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base font-semibold">
                                {t('reports.salesAndReturns', 'Sales & sale returns')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-4 sm:grid-cols-3">
                            <div className="rounded-lg border bg-muted/30 p-3">
                                <div className="text-xs font-medium text-muted-foreground">
                                    {t('reports.grossSalesInvoices', 'Gross sales (invoices)')}
                                </div>
                                <div className="mt-1 text-lg font-bold">
                                    {summary.total_sales ?? 0}{' '}
                                    <span className="text-sm font-normal text-muted-foreground">
                                        {t('reports.invoices', 'invoices')}
                                    </span>
                                </div>
                                <div className="mt-1 text-xl font-semibold tabular-nums">
                                    {formatCurrency(summary.total_grand_total || 0)}
                                </div>
                            </div>
                            <div className="rounded-lg border bg-muted/30 p-3">
                                <div className="text-xs font-medium text-muted-foreground">
                                    {t('reports.saleReturns', 'Sale returns')}
                                </div>
                                <div className="mt-1 text-lg font-bold">
                                    {summary.sale_return_count ?? 0}{' '}
                                    <span className="text-sm font-normal text-muted-foreground">
                                        {t('reports.returns', 'returns')}
                                    </span>
                                </div>
                                <div className="mt-1 text-xl font-semibold tabular-nums text-amber-700 dark:text-amber-500">
                                    {formatCurrency(summary.sale_return_grand_total || 0)}
                                </div>
                            </div>
                            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
                                <div className="text-xs font-medium text-muted-foreground">
                                    {t('reports.netSalesAfterReturns', 'Net sales (after returns)')}
                                </div>
                                <div className="mt-2 text-2xl font-bold tabular-nums">
                                    {formatCurrency(summary.net_sales_grand_total ?? summary.total_grand_total ?? 0)}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-3">
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {t('reports.grossProfit', 'Gross profit')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className={`text-2xl font-bold ${(summary.gross_profit ?? summary.total_profit ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                    {formatCurrency(summary.gross_profit ?? summary.total_profit ?? 0)}
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    {t(
                                        'reports.profitFromInvoicesOnly',
                                        'From invoice lines only; not adjusted for returns.',
                                    )}
                                </p>
                            </CardContent>
                        </Card>
                        {typeof summary.operating_expenses === 'number' && (
                            <>
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            {t('reports.operatingExpenses', 'Operating expenses')}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">
                                            {formatCurrency(summary.operating_expenses)}
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm font-medium">
                                            {t('reports.netProfit', 'Net profit')}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className={`text-2xl font-bold ${(summary.net_profit ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                            {formatCurrency(summary.net_profit ?? 0)}
                                        </div>
                                    </CardContent>
                                </Card>
                            </>
                        )}
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {t('reports.totalPaid', 'Total paid')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    {formatCurrency(summary.total_paid || 0)}
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium">
                                    {t('reports.totalDue', 'Total due')}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-destructive">
                                    {formatCurrency(summary.total_due || 0)}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            )}

            <FormDataTable
                columns={columns}
                data={sales}
                isLoading={isLoading}
                pagination={{
                    pageSize: pageSize,
                    pageSizeOptions: [15, 25, 50, 100],
                    serverSide: true,
                    currentPage: currentPage,
                    totalPages: totalPages || 1,
                    total: total || sales.length,
                    onPageChange: (page) => {
                        setCurrentPage(page);
                        loadReport(page, filters, pageSize);
                    },
                    onPageSizeChange: (size) => {
                        setPageSize(size);
                        setCurrentPage(1);
                        loadReport(1, filters, size);
                    },
                }}
                emptyMessage={t('reports.empty.sales')}
            />
        </div>
    );
}

