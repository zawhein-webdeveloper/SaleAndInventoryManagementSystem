import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDataTable } from '@/components/common';
import type { DataTableColumn } from '@/components/common';
import reportService, { ReportSummary } from '@/lib/reportService';
import { ReportFilters } from './ReportFilters';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Expense } from '@/lib/expenseService';
import { toast } from '@/lib/toast';
import { formatCurrency } from '@/lib/utils';

export function ExpenseReport() {
    const { t, i18n } = useTranslation();
    const [expenses, setExpenses] = useState<Expense[]>([]);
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

            const response = await reportService.expenses(params);
            if (response.success && response.data) {
                setExpenses(response.data.data);
                setTotalPages(response.data.last_page);
                setCurrentPage(response.data.current_page);
                setTotal(response.data.total || 0);
                setSummary(response.summary || null);
            }
        } catch (error: any) {
            toast({
                title: t('common.error'),
                description: error.message || t('reports.loadFailed.expenses'),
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

    const columns: DataTableColumn<Expense>[] = useMemo(
        () => [
            {
                key: 'date',
                label: t('reports.columns.date'),
                sortable: true,
                render: (value) => (value ? new Date(value).toLocaleDateString() : '-'),
            },
            {
                key: 'warehouse',
                label: t('reports.columns.warehouse'),
                render: (value, row) => row.warehouse?.name || '-',
            },
            {
                key: 'expense_category',
                label: t('reports.filters.expenseCategory'),
                render: (value, row) => row.expense_category?.name || '-',
            },
            {
                key: 'amount',
                label: t('reports.columns.amount'),
                sortable: true,
                render: (value) => formatCurrency(value || 0),
            },
            {
                key: 'user',
                label: t('reports.columns.createdBy'),
                render: (value, row) => row.user?.name || '-',
            },
            {
                key: 'note',
                label: t('reports.columns.note'),
                render: (value) => (value ? (value.length > 50 ? value.substring(0, 50) + '...' : value) : '-'),
            },
        ],
        [t, i18n.language],
    );

    return (
        <div className="space-y-4">
            <ReportFilters
                type="expenses"
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleReset}
            />

            {summary && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{t('reports.summary.totalExpenses')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summary.total_expenses || 0}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{t('reports.summary.totalAmount')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {formatCurrency(summary.total_amount || 0)}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            <FormDataTable
                columns={columns}
                data={expenses}
                isLoading={isLoading}
                pagination={{
                    pageSize: pageSize,
                    pageSizeOptions: [15, 25, 50, 100],
                    serverSide: true,
                    currentPage: currentPage,
                    totalPages: totalPages || 1,
                    total: total || expenses.length,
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
                emptyMessage={t('reports.empty.expenses')}
            />
        </div>
    );
}

