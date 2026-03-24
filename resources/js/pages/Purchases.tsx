import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { PurchaseList } from '@/components/purchases/PurchaseList';
import { useTranslation } from 'react-i18next';

export default function Purchases() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.purchases') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.purchases')} />
            <PurchaseList />
        </AppLayout>
    );
}
