import { Head } from '@inertiajs/react';
import { POSSaleComponent } from '@/components/pos/POSSale';
import AppLayout from '@/layouts/AppLayout';
import { useTranslation } from 'react-i18next';

export default function POSSale() {
  const { t } = useTranslation();

  const breadcrumbs = [
    { title: t('navigation.sales') },
    { title: t('pos.title', 'POS Sale') }
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={t('pos.title', 'POS Sale')} />
      <POSSaleComponent />
    </AppLayout>
  );
}

