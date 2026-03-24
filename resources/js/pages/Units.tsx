import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { UnitList } from '@/components/units/UnitList';
import { useTranslation } from 'react-i18next';

export default function Units() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.inventory') },
        { title: t('navigation.units') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.units')} />
            <UnitList />
        </AppLayout>
    );
}

