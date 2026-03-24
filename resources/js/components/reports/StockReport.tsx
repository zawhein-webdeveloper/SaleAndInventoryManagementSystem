import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDataTable } from '@/components/common';
import type { DataTableColumn } from '@/components/common';
import reportService, { ReportSummary } from '@/lib/reportService';
import { ReportFilters } from './ReportFilters';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/lib/toast';
import { formatCurrency } from '@/lib/utils';

interface StockItem {
    id: number;
    product_id: number;
    warehouse_id: number;
    quantity: number;
    product?: {
        id: number;
        name: string;
        code: string;
        cost_price?: number;
        category?: { id: number; name: string };
        brand?: { id: number; name: string };
        unit?: { id: number; name: string; short_name: string };
    };
    warehouse?: {
        id: number;
        name: string;
    };
}

/** Row type for the stock table (virtual column keys are optional). */
type StockReportRow = StockItem & {
    code?: unknown;
    category?: unknown;
    brand?: unknown;
    value?: unknown;
};

export function StockReport() {
    const { t, i18n } = useTranslation();
    const [stock, setStock] = useState<StockItem[]>([]);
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
            Object.keys(params).forEach((key) => {
                if (params[key] === '' || params[key] === null || params[key] === undefined) {
                    delete params[key];
                }
            });

            const response = await reportService.stock(params);
            if (response.success && response.data) {
                setStock(response.data.data);
                setTotalPages(response.data.last_page);
                setCurrentPage(response.data.current_page);
                setTotal(response.data.total || 0);
                setSummary(response.summary || null);
            }
        } catch (error: any) {
            toast({
                title: t('common.error'),
                description: error.message || t('reports.loadFailed.stock'),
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

    const columns: DataTableColumn<StockReportRow>[] = useMemo(
        () => [
            {
                key: 'product',
                label: t('reports.columns.product'),
                render: (value, row) => row.product?.name || '-',
            },
            {
                key: 'code',
                label: t('reports.columns.code'),
                render: (value, row) => row.product?.code || '-',
            },
            {
                key: 'category',
                label: t('reports.columns.category'),
                render: (value, row) => row.product?.category?.name || '-',
            },
            {
                key: 'brand',
                label: t('reports.columns.brand'),
                render: (value, row) => row.product?.brand?.name || '-',
            },
            {
                key: 'warehouse',
                label: t('reports.columns.warehouse'),
                render: (value, row) => row.warehouse?.name || '-',
            },
            {
                key: 'quantity',
                label: t('reports.columns.quantity'),
                sortable: true,
                render: (value, row) => {
                    const qty = value || 0;
                    const unit = row.product?.unit?.short_name || '';
                    return `${qty} ${unit}`;
                },
            },
            {
                key: 'value',
                label: t('reports.columns.value'),
                render: (value, row) => {
                    const costPrice = row.product?.cost_price || 0;
                    const qty = row.quantity || 0;
                    return formatCurrency(costPrice * qty);
                },
            },
        ],
        [t, i18n.language],
    );

    return (
        <div className="space-y-4">
            <ReportFilters
                type="stock"
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleReset}
            />

            {summary && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{t('reports.summary.totalProducts')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summary.total_products || 0}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{t('reports.summary.totalQuantity')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summary.total_quantity || 0}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{t('reports.summary.totalValue')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatCurrency(summary.total_value || 0)}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            <FormDataTable
                columns={columns}
                data={stock}
                isLoading={isLoading}
                pagination={{
                    pageSize: pageSize,
                    pageSizeOptions: [15, 25, 50, 100],
                    serverSide: true,
                    currentPage: currentPage,
                    totalPages: totalPages || 1,
                    total: total || stock.length,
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
                emptyMessage={t('reports.empty.stock')}
            />
        </div>
    );
}

