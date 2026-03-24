import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { ExpenseList } from '@/components/expenses/ExpenseList';
import { useTranslation } from 'react-i18next';

export default function Expenses() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.expenses', 'Expenses') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.expenses', 'Expenses')} />
            <ExpenseList />
        </AppLayout>
    );
}

