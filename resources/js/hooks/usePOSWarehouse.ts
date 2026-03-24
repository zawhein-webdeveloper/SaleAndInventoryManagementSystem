import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import warehouseService, { Warehouse } from '@/lib/warehouseService';
import { toast } from '@/lib/toast';

interface UsePOSWarehouseOptions {
    autoSelect?: boolean;
}

interface UsePOSWarehouseReturn {
    warehouses: Warehouse[];
    selectedWarehouseId: number;
    setSelectedWarehouseId: (id: number) => void;
    isLoading: boolean;
    showSelector: boolean;
    selectedWarehouse: Warehouse | undefined;
    refreshWarehouses: () => Promise<void>;
}

export function usePOSWarehouse(options: UsePOSWarehouseOptions = {}): UsePOSWarehouseReturn {
    const { autoSelect = true } = options;
    const { user } = useAuth();

    const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
    const [selectedWarehouseId, setSelectedWarehouseId] = useState<number>(0);
    const [isLoading, setIsLoading] = useState(true);

    const loadWarehouses = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await warehouseService.all();

            console.log('Warehouse API Response:', response);

            if (response.success && response.data) {
                const warehouseList = response.data;
                setWarehouses(warehouseList);

                if (autoSelect && warehouseList.length > 0) {
                    if (warehouseList.length === 1) {
                        setSelectedWarehouseId(warehouseList[0].id);
                    }
                    else if (user?.default_warehouse_id) {
                        const defaultExists = warehouseList.find(
                            w => w.id === user.default_warehouse_id
                        );
                        if (defaultExists) {
                            setSelectedWarehouseId(user.default_warehouse_id);
                        } else {
                            setSelectedWarehouseId(warehouseList[0].id);
                        }
                    }
                    else {
                        setSelectedWarehouseId(warehouseList[0].id);
                    }
                }
            }
        } catch (error) {
            console.error('Failed to load warehouses:', error);
            toast({
                title: 'Error',
                description: 'Failed to load warehouses. Please refresh the page.',
                variant: 'destructive',
            });
        } finally {
            setIsLoading(false);
        }
    }, [autoSelect, user?.default_warehouse_id]);

    useEffect(() => {
        loadWarehouses();
    }, [loadWarehouses]);
    const showSelector = warehouses.length > 1;
    const selectedWarehouse = warehouses.find(w => w.id === selectedWarehouseId);
    return {
        warehouses,
        selectedWarehouseId,
        setSelectedWarehouseId,
        isLoading,
        showSelector,
        selectedWarehouse,
        refreshWarehouses: loadWarehouses,
    };
}
