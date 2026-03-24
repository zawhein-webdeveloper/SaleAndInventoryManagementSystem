import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { SaleReturnList } from '@/components/sale-returns/SaleReturnList';
import { useTranslation } from 'react-i18next';

export default function SaleReturns() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.sales') },
        { title: t('navigation.saleReturns', 'Sale Returns') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.saleReturns', 'Sale Returns')} />
            <SaleReturnList />
        </AppLayout>
    );
}

