<?php

namespace App\Exports;

use App\Models\ProductWarehouse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\ShouldAutoSize;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class StockReportExport implements FromCollection, WithHeadings, WithStyles, ShouldAutoSize, WithEvents
{
    protected Request $request;
    protected Collection $data;
    protected array $totals;

    public function __construct(Request $request)
    {
        $this->request = $request;
        $this->loadData();
    }

    protected function loadData(): void
    {
        $query = ProductWarehouse::with(['product.category', 'product.brand', 'product.unit', 'warehouse']);

        if ($this->request->has('warehouse_id')) {
            $query->where('warehouse_id', $this->request->get('warehouse_id'));
        }
        if ($this->request->has('category_id')) {
            $query->whereHas('product', function ($q) {
                $q->where('category_id', $this->request->get('category_id'));
            });
        }
        if ($this->request->has('brand_id')) {
            $query->whereHas('product', function ($q) {
                $q->where('brand_id', $this->request->get('brand_id'));
            });
        }
        if ($this->request->has('low_stock') && $this->request->boolean('low_stock')) {
            $query->where('quantity', '<=', $this->request->get('low_stock_threshold', 10));
        }

        $stock = $query->orderBy('quantity', 'asc')->get();

        // Calculate totals
        $this->totals = [
            'quantity' => $stock->sum('quantity'),
            'stock_value' => $stock->sum(function ($item) {
                return ($item->product?->cost_price ?? 0) * $item->quantity;
            }),
        ];

        // Map data
        $this->data = $stock->map(function ($item) {
            $product = $item->product;
            return [
                $product?->code ?? '-',
                $product?->name ?? '-',
                $product?->category?->name ?? '-',
                $product?->brand?->name ?? '-',
                $product?->unit?->short_name ?? '-',
                $item->warehouse?->name ?? '-',
                $item->quantity,
                $product?->alert_quantity ?? 0,
                $product?->cost_price ?? 0,
                $product?->sale_price ?? 0,
                ($product?->cost_price ?? 0) * $item->quantity,
            ];
        });

        // Add grand total row
        $this->data->push([
            'GRAND TOTAL',
            '',
            '',
            '',
            '',
            '',
            $this->totals['quantity'],
            '',
            '',
            '',
            $this->totals['stock_value'],
        ]);
    }

    public function collection(): Collection
    {
        return $this->data;
    }

    public function headings(): array
    {
        return [
            'Product Code',
            'Product Name',
            'Category',
            'Brand',
            'Unit',
            'Warehouse',
            'Quantity',
            'Alert Qty',
            'Cost Price',
            'Sale Price',
            'Stock Value',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        $lastRow = $this->data->count() + 1;

        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '4472C4'],
                ],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            ],
            $lastRow => [
                'font' => ['bold' => true],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => 'FFF2CC'],
                ],
            ],
        ];
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $event->sheet->freezePane('A2');
                $lastRow = $this->data->count() + 1;
                $event->sheet->getStyle("I2:K{$lastRow}")->getNumberFormat()
                    ->setFormatCode('#,##0.00');
            },
        ];
    }
}
