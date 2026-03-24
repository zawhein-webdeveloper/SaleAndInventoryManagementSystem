import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import AppLayout from '@/layouts/AppLayout';
import { RoleList } from '@/components/roles/RoleList';

export default function Roles() {
    const { t } = useTranslation();
    const breadcrumbs = [
        { title: t('navigation.settings') },
        { title: t('navigation.roles') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.roles')} />
            <RoleList />
        </AppLayout>
    );
}

