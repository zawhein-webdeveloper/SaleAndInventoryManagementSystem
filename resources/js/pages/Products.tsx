import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { ProductList } from '@/components/products/ProductList';
import { useTranslation } from 'react-i18next';

export default function Products() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.inventory') },
        { title: t('navigation.products') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.products')} />
            <ProductList />
        </AppLayout>
    );
}
