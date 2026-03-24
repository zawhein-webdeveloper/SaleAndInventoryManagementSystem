import { FormDatePicker, FormInput, FormSelect } from '@/components/common';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FormButton } from '@/components/common';
import warehouseService from '@/lib/warehouseService';
import userService from '@/lib/userService';
import supplierService from '@/lib/supplierService';
import expenseCategoryService from '@/lib/expenseCategoryService';
import categoryService from '@/lib/categoryService';
import brandService from '@/lib/brandService';
import reportService, { ReportType } from '@/lib/reportService';
import { usePermissions } from '@/hooks/usePermissions';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Filter, X, Download, FileText } from 'lucide-react';
import { toast } from '@/lib/toast';

interface ReportFiltersProps {
    type: 'sales' | 'purchases' | 'stock' | 'expenses' | 'credit-customers' | 'supplier-payables';
    filters: Record<string, any>;
    onFilterChange: (filters: Record<string, any>) => void;
    onReset: () => void;
}

export function ReportFilters({ type, filters, onFilterChange, onReset }: ReportFiltersProps) {
    const { t } = useTranslation();
    const { hasPermission } = usePermissions();
    const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([]);
    const [users, setUsers] = useState<Array<{ id: number; name: string }>>([]);
    const [suppliers, setSuppliers] = useState<Array<{ id: number; name: string }>>([]);
    const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
    const [brands, setBrands] = useState<Array<{ id: number; name: string }>>([]);
    const [expenseCategories, setExpenseCategories] = useState<Array<{ id: number; name: string }>>([]);
    const [loading, setLoading] = useState(true);
    const [exportingExcel, setExportingExcel] = useState(false);
    const [exportingPdf, setExportingPdf] = useState(false);

    const canExport = hasPermission('reports.export');

    useEffect(() => {
        loadData();
    }, [type]);

    const loadData = async () => {
        try {
            const promises: Promise<any>[] = [warehouseService.all()];

            if (type === 'sales') {
                promises.push(userService.list({ per_page: 500 }));
            }
            if (type === 'purchases' || type === 'supplier-payables') {
                promises.push(supplierService.all());
            }
            if (type === 'stock') {
                promises.push(categoryService.all(), brandService.all());
            }
            if (type === 'expenses') {
                promises.push(expenseCategoryService.all());
            }

            const results = await Promise.all(promises);

            if (results[0]?.success) setWarehouses(results[0].data || []);
            if (type === 'sales' && results[1]?.success && results[1].data) {
                const usersData = Array.isArray(results[1].data)
                    ? results[1].data
                    : (results[1].data as { data?: Array<{ id: number; name: string }> })?.data ?? [];
                setUsers(
                    usersData.map((u: { id: number; name: string }) => ({ id: u.id, name: u.name })),
                );
            }
            if (type === 'purchases' || type === 'supplier-payables') {
                const idx = type === 'purchases' ? 1 : 1;
                if (results[idx]?.success) setSuppliers(results[idx].data || []);
            }
            if (type === 'stock') {
                if (results[1]?.success) setCategories(results[1].data || []);
                if (results[2]?.success) setBrands(results[2].data || []);
            }
            if (type === 'expenses') {
                if (results[1]?.success) setExpenseCategories(results[1].data || []);
            }
        } catch (error: any) {
            toast({
                title: t('common.error'),
                description: error.message || t('reports.errors.loadFilters'),
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (key: string, value: any) => {
        onFilterChange({ ...filters, [key]: value });
    };

    const handleExportExcel = async () => {
        setExportingExcel(true);
        try {
            await reportService.exportReport(type as ReportType, filters);
            toast({
                title: t('reports.export.successTitle'),
                description: t('reports.export.successDescription'),
                variant: 'success',
            });
        } catch (error) {
            console.error('Excel Export failed:', error);
            toast({
                title: t('reports.export.failedTitle'),
                description: t('reports.export.failedDescription'),
                variant: 'destructive',
            });
        } finally {
            setExportingExcel(false);
        }
    };

    const handleExportPdf = async () => {
        setExportingPdf(true);
        try {
            await reportService.exportPdf(type as ReportType, filters);
            toast({
                title: t('reports.export.pdfSuccessTitle'),
                description: t('reports.export.pdfSuccessDescription'),
                variant: 'success',
            });
        } catch (error) {
            console.error('PDF Export failed:', error);
            toast({
                title: t('reports.export.pdfFailedTitle'),
                description: t('reports.export.pdfFailedDescription'),
                variant: 'destructive',
            });
        } finally {
            setExportingPdf(false);
        }
    };

    const hasActiveFilters = Object.values(filters).some((v) => v !== '' && v !== null && v !== undefined && v !== 'all');

    if (loading) {
        return <div className="text-center py-4">{t('reports.filters.loadingFilters')}</div>;
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                        <Filter className="size-4" />
                        {t('reports.filters.title')}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                        {hasActiveFilters && (
                            <FormButton variant="ghost" size="sm" onClick={onReset}>
                                <X className="size-4 mr-2" />
                                Clear
                            </FormButton>
                        )}
                        {canExport && (
                            <>
                                <FormButton 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={handleExportExcel}
                                    disabled={exportingExcel || exportingPdf}
                                >
                                    <Download className="size-4 mr-2" />
                                    {exportingExcel ? t('reports.export.exporting') : t('reports.export.excel')}
                                </FormButton>
                                <FormButton 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={handleExportPdf}
                                    disabled={exportingExcel || exportingPdf}
                                >
                                    <FileText className="size-4 mr-2" />
                                    {exportingPdf ? t('reports.export.exporting') : t('reports.export.pdf')}
                                </FormButton>
                            </>
                        )}
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {/* Date filters for sales, purchases, expenses */}
                    {(type === 'sales' || type === 'purchases' || type === 'expenses') && (
                        <>
                            <FormDatePicker
                                id="date_from"
                                label={t('reports.filters.dateFrom')}
                                value={filters.date_from || ''}
                                onChange={(v) => handleFilterChange('date_from', v)}
                            />
                            <FormDatePicker
                                id="date_to"
                                label={t('reports.filters.dateTo')}
                                value={filters.date_to || ''}
                                onChange={(v) => handleFilterChange('date_to', v)}
                            />
                        </>
                    )}

                    {/* Warehouse filter */}
                    {(type === 'sales' || type === 'purchases' || type === 'stock' || type === 'expenses') && (
                        <FormSelect
                            label={t('reports.filters.warehouse')}
                            value={filters.warehouse_id?.toString() || 'all'}
                            onValueChange={(value) => handleFilterChange('warehouse_id', value === 'all' ? null : parseInt(value))}
                            placeholder={t('reports.filters.allWarehouses')}
                            options={[
                                { value: 'all', label: t('reports.filters.allWarehouses') },
                                ...warehouses.map((w) => ({ value: w.id.toString(), label: w.name })),
                            ]}
                        />
                    )}

                    {/* Staff filter for sales */}
                    {type === 'sales' && (
                        <FormSelect
                            label={t('reports.filters.staff')}
                            value={filters.user_id?.toString() || 'all'}
                            onValueChange={(value) => handleFilterChange('user_id', value === 'all' ? null : parseInt(value))}
                            placeholder={t('reports.filters.allStaff')}
                            options={[
                                { value: 'all', label: t('reports.filters.allStaff') },
                                ...users.map((u) => ({ value: u.id.toString(), label: u.name })),
                            ]}
                        />
                    )}

                    {/* Supplier filter for purchases */}
                    {type === 'purchases' && (
                        <FormSelect
                            label={t('reports.filters.supplier')}
                            value={filters.supplier_id?.toString() || 'all'}
                            onValueChange={(value) => handleFilterChange('supplier_id', value === 'all' ? null : parseInt(value))}
                            placeholder={t('reports.filters.allSuppliers')}
                            options={[
                                { value: 'all', label: t('reports.filters.allSuppliers') },
                                ...suppliers.map((s) => ({ value: s.id.toString(), label: s.name })),
                            ]}
                        />
                    )}

                    {/* Payment status for sales/purchases */}
                    {(type === 'sales' || type === 'purchases') && (
                        <FormSelect
                            label={t('reports.filters.paymentStatus')}
                            value={filters.payment_status?.toString() || 'all'}
                            onValueChange={(value) => handleFilterChange('payment_status', value === 'all' ? null : parseInt(value))}
                            placeholder={t('reports.filters.allStatuses')}
                            options={[
                                { value: 'all', label: t('reports.filters.allStatuses') },
                                { value: '0', label: t('reports.paymentStatusLabel.pending') },
                                { value: '1', label: t('reports.paymentStatusLabel.partial') },
                                { value: '2', label: t('reports.paymentStatusLabel.paid') },
                                { value: '3', label: t('reports.paymentStatusLabel.due') },
                            ]}
                        />
                    )}

                    {/* Payment method for sales */}
                    {type === 'sales' && (
                        <FormSelect
                            label={t('reports.filters.paymentMethod')}
                            value={filters.payment_method?.toString() || 'all'}
                            onValueChange={(value) => handleFilterChange('payment_method', value === 'all' ? null : parseInt(value))}
                            placeholder={t('reports.filters.allMethods')}
                            options={[
                                { value: 'all', label: t('reports.filters.allMethods') },
                                { value: '1', label: t('reports.paymentMethodLabel.cash') },
                                { value: '2', label: t('reports.paymentMethodLabel.kpay') },
                                { value: '3', label: t('reports.paymentMethodLabel.wave') },
                                { value: '4', label: t('reports.paymentMethodLabel.bank') },
                            ]}
                        />
                    )}

                    {/* Category/Brand filters for stock */}
                    {type === 'stock' && (
                        <>
                            <FormSelect
                                label={t('reports.filters.category')}
                                value={filters.category_id?.toString() || 'all'}
                                onValueChange={(value) => handleFilterChange('category_id', value === 'all' ? null : parseInt(value))}
                                placeholder={t('reports.filters.allCategories')}
                                options={[
                                    { value: 'all', label: t('reports.filters.allCategories') },
                                    ...categories.map((c) => ({ value: c.id.toString(), label: c.name })),
                                ]}
                            />
                            <FormSelect
                                label={t('reports.filters.brand')}
                                value={filters.brand_id?.toString() || 'all'}
                                onValueChange={(value) => handleFilterChange('brand_id', value === 'all' ? null : parseInt(value))}
                                placeholder={t('reports.filters.allBrands')}
                                options={[
                                    { value: 'all', label: t('reports.filters.allBrands') },
                                    ...brands.map((b) => ({ value: b.id.toString(), label: b.name })),
                                ]}
                            />
                        </>
                    )}

                    {/* Expense category filter */}
                    {type === 'expenses' && (
                        <FormSelect
                            label={t('reports.filters.expenseCategory')}
                            value={filters.expense_category_id?.toString() || 'all'}
                            onValueChange={(value) => handleFilterChange('expense_category_id', value === 'all' ? null : parseInt(value))}
                            placeholder={t('reports.filters.allCategories')}
                            options={[
                                { value: 'all', label: t('reports.filters.allCategories') },
                                ...expenseCategories.map((c) => ({ value: c.id.toString(), label: c.name })),
                            ]}
                        />
                    )}

                    {/* Min balance for credit customers */}
                    {type === 'credit-customers' && (
                        <FormInput
                            id="min_balance"
                            type="number"
                            step="0.01"
                            label={t('reports.filters.minBalance')}
                            value={filters.min_balance?.toString() || ''}
                            onChange={(e) => handleFilterChange('min_balance', e.target.value ? parseFloat(e.target.value) : null)}
                            placeholder="0.00"
                        />
                    )}

                    {/* Min payable for supplier payables */}
                    {type === 'supplier-payables' && (
                        <FormInput
                            id="min_payable"
                            type="number"
                            step="0.01"
                            label={t('reports.filters.minPayable')}
                            value={filters.min_payable?.toString() || ''}
                            onChange={(e) => handleFilterChange('min_payable', e.target.value ? parseFloat(e.target.value) : null)}
                            placeholder="0.00"
                        />
                    )}
                </div>
            </CardContent>
        </Card>
    );
}

