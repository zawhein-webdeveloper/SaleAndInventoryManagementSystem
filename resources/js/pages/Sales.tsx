import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { SaleList } from '@/components/sales/SaleList';
import { useTranslation } from 'react-i18next';

export default function Sales() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.sales', 'Sales') },
        { title: t('navigation.salesList', 'Sales List') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.sales', 'Sales')} />
            <SaleList />
        </AppLayout>
    );
}
