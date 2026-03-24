import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { FormDataTable } from '@/components/common';
import type { DataTableColumn } from '@/components/common';
import reportService, { ReportSummary } from '@/lib/reportService';
import { ReportFilters } from './ReportFilters';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Supplier } from '@/lib/supplierService';
import { toast } from '@/lib/toast';
import { formatCurrency } from '@/lib/utils';

export function SupplierPayablesReport() {
    const { t, i18n } = useTranslation();
    const [suppliers, setSuppliers] = useState<Supplier[]>([]);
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

            const response = await reportService.supplierPayables(params);
            if (response.success && response.data) {
                setSuppliers(response.data.data);
                setTotalPages(response.data.last_page);
                setCurrentPage(response.data.current_page);
                setTotal(response.data.total || 0);
                setSummary(response.summary || null);
            }
        } catch (error: any) {
            toast({
                title: t('common.error'),
                description: error.message || t('reports.loadFailed.supplierPayables'),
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

    const columns: DataTableColumn<Supplier>[] = useMemo(
        () => [
            {
                key: 'name',
                label: t('reports.columns.supplierName'),
                sortable: true,
            },
            {
                key: 'company_name',
                label: t('reports.columns.company'),
                render: (value) => value || '-',
            },
            {
                key: 'phone',
                label: t('reports.columns.phone'),
                render: (value) => value || '-',
            },
            {
                key: 'address',
                label: t('reports.columns.address'),
                render: (value) => (value ? (value.length > 50 ? value.substring(0, 50) + '...' : value) : '-'),
            },
            {
                key: 'payable_balance',
                label: t('reports.columns.payableBalance'),
                sortable: true,
                render: (value) => {
                    const balance = value || 0;
                    return (
                        <span className={balance > 0 ? 'font-semibold text-destructive' : ''}>
                            {formatCurrency(balance)}
                        </span>
                    );
                },
            },
        ],
        [t, i18n.language],
    );

    return (
        <div className="space-y-4">
            <ReportFilters
                type="supplier-payables"
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleReset}
            />

            {summary && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{t('reports.summary.totalSuppliers')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{summary.total_suppliers || 0}</div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-medium">{t('reports.summary.totalPayable')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-destructive">
                                {formatCurrency(summary.total_payable || 0)}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            <FormDataTable
                columns={columns}
                data={suppliers}
                isLoading={isLoading}
                pagination={{
                    pageSize: pageSize,
                    pageSizeOptions: [15, 25, 50, 100],
                    serverSide: true,
                    currentPage: currentPage,
                    totalPages: totalPages || 1,
                    total: total || suppliers.length,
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
                emptyMessage={t('reports.empty.supplierPayables')}
            />
        </div>
    );
}

