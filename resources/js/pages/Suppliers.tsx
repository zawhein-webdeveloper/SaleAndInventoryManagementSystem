import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { SupplierList } from '@/components/suppliers/SupplierList';
import { useTranslation } from 'react-i18next';

export default function Suppliers() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.people') },
        { title: t('navigation.suppliers') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.suppliers')} />
            <SupplierList />
        </AppLayout>
    );
}
