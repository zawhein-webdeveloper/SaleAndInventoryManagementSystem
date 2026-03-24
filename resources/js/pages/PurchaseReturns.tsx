import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { PurchaseReturnList } from '@/components/purchase-returns/PurchaseReturnList';
import { useTranslation } from 'react-i18next';

export default function PurchaseReturns() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.purchases'), href: '/purchases' },
        { title: t('navigation.purchaseReturns', 'Purchase Returns') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.purchaseReturns', 'Purchase Returns')} />
            <PurchaseReturnList />
        </AppLayout>
    );
}

