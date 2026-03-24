import { Head } from "@inertiajs/react"
import { useTranslation } from 'react-i18next';
import AppLayout from "@/layouts/AppLayout"
import { WarehouseList } from "@/components/warehouses/WarehouseList"

interface WarehousesProps {
  // Add any props from Laravel if needed
}

export default function Warehouses(props: WarehousesProps) {
  const { t } = useTranslation();
  const breadcrumbs = [
    { title: t('navigation.inventory') },
    { title: t('navigation.warehouses') }
  ];
  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title={t('navigation.warehouses')} />
      <WarehouseList />
    </AppLayout>
  )
}

