import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import AppLayout from '@/layouts/AppLayout';
import { UserList } from '@/components/users/UserList';

export default function Users() {
  const { t } = useTranslation();

  const breadcrumbs = [
    { title: t('navigation.settings') },
    { title: t('navigation.users') }
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={t('navigation.users')} />
      <UserList />
    </AppLayout>
  );
}

