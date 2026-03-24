import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { ExpenseCategoryList } from '@/components/expense-categories/ExpenseCategoryList';
import { useTranslation } from 'react-i18next';

export default function ExpenseCategories() {
    const { t } = useTranslation();

    const breadcrumbs = [
        { title: t('navigation.expenses', 'Expenses') },
        { title: t('navigation.expenseCategories', 'Expense Categories') }
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.expenseCategories', 'Expense Categories')} />
            <ExpenseCategoryList />
        </AppLayout>
    );
}

