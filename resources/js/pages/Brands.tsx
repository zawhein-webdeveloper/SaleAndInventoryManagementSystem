import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import AppLayout from '@/layouts/AppLayout';
import { BrandList } from '@/components/brands/BrandList';

export default function Brands() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.inventory') },
        { title: t('navigation.brands') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.brands')} />
            <BrandList />
        </AppLayout>
    );
}

