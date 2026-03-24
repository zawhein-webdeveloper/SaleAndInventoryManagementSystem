import { memo } from 'react';
import { FormSelect } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { WifiOff, Warehouse } from 'lucide-react';
import { Warehouse as WarehouseType } from '@/lib/warehouseService';
import { useTranslation } from '@/hooks/useTranslation';

interface POSHeaderProps {
    isOnline: boolean;
    warehouses: WarehouseType[];
    selectedWarehouseId: number;
    onWarehouseChange: (id: number) => void;
    showSelector: boolean;
    isLoading?: boolean;
}

export const POSHeader = memo(function POSHeader({
    isOnline,
    warehouses,
    selectedWarehouseId,
    onWarehouseChange,
    showSelector,
    isLoading = false,
}: POSHeaderProps) {
    const { t } = useTranslation();
    const selectedWarehouse = warehouses.find(w => w.id === selectedWarehouseId);

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        {!isOnline && (
                            <Badge variant="destructive" className="flex items-center gap-1">
                                <WifiOff className="h-3 w-3" />
                                {t('pos.offlineSalesDisabled', 'Offline - Sales Disabled')}
                            </Badge>
                        )}
                    </div>
                </div>

                {/* Warehouse Selector */}
                <div className="flex items-center gap-2">
                    {isLoading ? (
                        <div className="w-48 h-10 bg-muted animate-pulse rounded-md" />
                    ) : showSelector ? (
                        <div className="flex items-center gap-2">
                            <Warehouse className="h-4 w-4 text-muted-foreground" />
                            <FormSelect
                                value={selectedWarehouseId.toString()}
                                onValueChange={(value) => onWarehouseChange(parseInt(value))}
                                options={warehouses.map((w) => ({
                                    value: w.id.toString(),
                                    label: w.name
                                }))}
                                containerClassName="w-48"
                            />
                        </div>
                    ) : selectedWarehouse ? (
                        <div className="flex items-center gap-2 px-3 py-2 bg-muted rounded-md text-sm font-medium">
                            <Warehouse className="h-4 w-4 text-muted-foreground" />
                            {selectedWarehouse.name}
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
});
