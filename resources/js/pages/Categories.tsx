import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import AppLayout from '@/layouts/AppLayout';
import { CategoryList } from '@/components/categories/CategoryList';

export default function Categories() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.inventory'), href: '/inventory' },
        { title: t('navigation.categories') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.categories')} />
            <CategoryList />
        </AppLayout>
    );
}
