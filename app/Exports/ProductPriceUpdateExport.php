<?php

namespace App\Exports;

use App\Models\Product;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;

class ProductPriceUpdateExport implements FromCollection, WithHeadings, WithMapping, WithStyles, WithColumnWidths
{
    protected $filters;

    public function __construct(array $filters = [])
    {
        $this->filters = $filters;
    }

    public function collection()
    {
        $query = Product::with(['category', 'brand']);

        // Apply filters
        if (isset($this->filters['category_id']) && $this->filters['category_id']) {
            $query->where('category_id', $this->filters['category_id']);
        }

        if (isset($this->filters['brand_id']) && $this->filters['brand_id']) {
            $query->where('brand_id', $this->filters['brand_id']);
        }

        if (isset($this->filters['warehouse_id']) && $this->filters['warehouse_id']) {
            $query->whereHas('warehouses', function ($q) {
                $q->where('warehouses.id', $this->filters['warehouse_id']);
            });
        }

        if (isset($this->filters['search']) && $this->filters['search']) {
            $search = $this->filters['search'];
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('code', 'like', "%{$search}%")
                  ->orWhere('barcode', 'like', "%{$search}%");
            });
        }

        return $query->orderBy('code')->get();
    }

    public function headings(): array
    {
        return [
            'Code',
            'Product Name',
            'Category',
            'Brand',
            'Image URL',
            'Old Cost Price',
            'New Cost Price',
            'Old Sale Price',
            'New Sale Price',
        ];
    }

    public function map($product): array
    {
        return [
            $product->code,
            $product->name,
            $product->category->name ?? '',
            $product->brand->name ?? '',
            $product->image ?? '',
            $product->cost_price ?? 0,
            '', // Empty for user to fill
            $product->sale_price ?? 0,
            '', // Empty for user to fill
        ];
    }

    public function styles(Worksheet $sheet)
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '4472C4'],
                ],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical' => Alignment::VERTICAL_CENTER,
                ],
                'borders' => [
                    'allBorders' => [
                        'borderStyle' => Border::BORDER_THIN,
                    ],
                ],
            ],
        ];
    }

    public function columnWidths(): array
    {
        return [
            'A' => 20, // Code
            'B' => 40, // Product Name
            'C' => 25, // Category
            'D' => 25, // Brand
            'E' => 50, // Image URL
            'F' => 18, // Old Cost Price
            'G' => 18, // New Cost Price
            'H' => 18, // Old Sale Price
            'I' => 18, // New Sale Price
        ];
    }
}
