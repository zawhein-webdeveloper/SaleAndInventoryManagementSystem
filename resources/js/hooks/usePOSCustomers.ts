import { useState, useEffect, useCallback } from 'react';
import customerService from '@/lib/customerService';
import type { Customer } from '@/lib/customerService';
import { toast } from '@/lib/toast';

function normalizeCustomers(response: Awaited<ReturnType<typeof customerService.all>>): Customer[] {
  if (!response.success || !response.data) return [];
  const data = response.data;
  return Array.isArray(data) ? data : (data as { data?: Customer[] }).data ?? [];
}

export interface UsePOSCustomersReturn {
  customers: Customer[];
  selectedCustomer: Customer | null;
  setSelectedCustomer: (c: Customer | null) => void;
  refreshCustomers: () => Promise<void>;
}

export function usePOSCustomers(options: { isOnline?: boolean } = {}): UsePOSCustomersReturn {
  const { isOnline = true } = options;

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const load = useCallback(async () => {
    if (!navigator.onLine) return;
    try {
      const response = await customerService.all();
      setCustomers(normalizeCustomers(response));
    } catch (error) {
      console.error('Failed to load customers:', error);
    }
  }, []);

  const refreshCustomers = useCallback(async () => {
    if (!isOnline) {
      toast({
        title: 'No Internet Connection',
        description: 'Cannot refresh customers while offline.',
        variant: 'destructive',
      });
      return;
    }
    try {
      const response = await customerService.all();
      setCustomers(normalizeCustomers(response));
    } catch (error) {
      console.error('Failed to refresh customers:', error);
      toast({ title: 'Error', description: 'Failed to refresh customers. Please try again.', variant: 'destructive' });
    }
  }, [isOnline]);

  useEffect(() => {
    load();
  }, [load]);

  return { customers, selectedCustomer, setSelectedCustomer, refreshCustomers };
}
