import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';

interface InventoryProps {
  // Add any props from Laravel
}

export default function Inventory(props: InventoryProps) {
  const breadcrumbs = [
    { title: 'Inventory' }
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Inventory" />

      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground">
            View and manage stock levels
          </p>
        </div>

        <div className="rounded-lg border bg-card p-8 text-center">
          <p className="text-muted-foreground">No inventory data available.</p>
        </div>
      </div>
    </AppLayout>
  );
}
