import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SalesReport } from '@/components/reports/SalesReport';
import { PurchasesReport } from '@/components/reports/PurchasesReport';
import { StockReport } from '@/components/reports/StockReport';
import { ExpenseReport } from '@/components/reports/ExpenseReport';
import { CreditCustomersReport } from '@/components/reports/CreditCustomersReport';
import { SupplierPayablesReport } from '@/components/reports/SupplierPayablesReport';
import { useTranslation } from 'react-i18next';

export default function Reports() {
    const { t } = useTranslation();

    const breadcrumbs = [{ title: t('navigation.reports', 'Reports') }];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.reports', 'Reports')} />
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">{t('reports.title', 'Reports')}</h1>
                    <p className="text-muted-foreground">{t('reports.subtitle', 'View and analyze your business data')}</p>
                </div>

                <Tabs defaultValue="sales" className="w-full">
                    <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 sm:overflow-visible">
                        <TabsList className="inline-flex w-auto min-w-full sm:grid sm:w-full sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                            <TabsTrigger value="sales" className="whitespace-nowrap flex-shrink-0 sm:flex-shrink">
                                {t('reports.sales', 'Sales & sale returns')}
                            </TabsTrigger>
                            <TabsTrigger value="purchases" className="whitespace-nowrap flex-shrink-0 sm:flex-shrink">
                                {t('reports.purchases', 'Purchases & purchase returns')}
                            </TabsTrigger>
                            <TabsTrigger value="stock" className="whitespace-nowrap flex-shrink-0 sm:flex-shrink">{t('reports.stock', 'Stock')}</TabsTrigger>
                            <TabsTrigger value="expenses" className="whitespace-nowrap flex-shrink-0 sm:flex-shrink">{t('reports.expenses', 'Expenses')}</TabsTrigger>
                            <TabsTrigger value="credit-customers" className="whitespace-nowrap flex-shrink-0 sm:flex-shrink">{t('reports.creditCustomers', 'Credit Customers')}</TabsTrigger>
                            <TabsTrigger value="supplier-payables" className="whitespace-nowrap flex-shrink-0 sm:flex-shrink">{t('reports.supplierPayables', 'Supplier Payables')}</TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="sales" className="mt-6">
                        <SalesReport />
                    </TabsContent>

                    <TabsContent value="purchases" className="mt-6">
                        <PurchasesReport />
                    </TabsContent>

                    <TabsContent value="stock" className="mt-6">
                        <StockReport />
                    </TabsContent>

                    <TabsContent value="expenses" className="mt-6">
                        <ExpenseReport />
                    </TabsContent>

                    <TabsContent value="credit-customers" className="mt-6">
                        <CreditCustomersReport />
                    </TabsContent>

                    <TabsContent value="supplier-payables" className="mt-6">
                        <SupplierPayablesReport />
                    </TabsContent>
                </Tabs>
            </div>
        </AppLayout>
    );
}

