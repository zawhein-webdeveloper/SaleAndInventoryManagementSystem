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

class ProductsExport implements FromCollection, WithHeadings, WithMapping, WithStyles, WithColumnWidths
{
    public function collection()
    {
        return Product::with(['category', 'brand', 'unit'])->get();
    }

    public function headings(): array
    {
        return [
            'Name',
            'Code',
            'Barcode',
            'Category',
            'Brand',
            'Unit',
            'Cost Price',
            'Sale Price',
            'Alert Quantity',
            'Description',
        ];
    }

    public function map($product): array
    {
        return [
            $product->name,
            $product->code,
            $product->barcode ?? '',
            $product->category->name ?? '',
            $product->brand->name ?? '',
            $product->unit->name ?? '',
            $product->cost_price,
            $product->sale_price,
            $product->alert_quantity,
            $product->description ?? '',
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
            ],
        ];
    }

    public function columnWidths(): array
    {
        return [
            'A' => 30, // Name
            'B' => 20, // Code
            'C' => 20, // Barcode
            'D' => 20, // Category
            'E' => 20, // Brand
            'F' => 15, // Unit
            'G' => 15, // Cost Price
            'H' => 15, // Sale Price
            'I' => 15, // Alert Quantity
            'J' => 40, // Description
        ];
    }
}
