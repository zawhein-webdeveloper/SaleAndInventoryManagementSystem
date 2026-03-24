import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { DiscountList } from '@/components/discounts/DiscountList';
import { useTranslation } from '@/hooks/useTranslation';

export default function Discounts() {
  const { t } = useTranslation();

  const breadcrumbs = [
    { title: t('navigation.discounts') }
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={t('navigation.discounts')} />
      <DiscountList />
    </AppLayout>
  );
}
