import { Head } from '@inertiajs/react';
import AppLayout from '@/layouts/AppLayout';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

interface CustomersProps {
  // Add any props from Laravel
}

export default function Customers(props: CustomersProps) {
  const breadcrumbs = [
    { title: 'People', href: '#' },
    { title: 'Customers' }
  ];

  return (
    <AppLayout breadcrumbs={breadcrumbs}>
      <Head title="Customers" />

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
            <p className="text-muted-foreground">
              Manage your customer database
            </p>
          </div>
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Customer
          </Button>
        </div>

        <div className="rounded-lg border bg-card p-8 text-center">
          <p className="text-muted-foreground">No customers found. Add your first customer to get started.</p>
        </div>
      </div>
    </AppLayout>
  );
}
