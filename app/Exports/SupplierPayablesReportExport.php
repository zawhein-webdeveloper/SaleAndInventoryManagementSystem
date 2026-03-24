<?php

namespace App\Exports;

use App\Models\Supplier;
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

class SupplierPayablesReportExport implements FromCollection, WithHeadings, WithStyles, ShouldAutoSize, WithEvents
{
    protected Request $request;
    protected Collection $data;
    protected float $totalPayable;

    public function __construct(Request $request)
    {
        $this->request = $request;
        $this->loadData();
    }

    protected function loadData(): void
    {
        $query = Supplier::where('payable_balance', '>', 0);

        if ($this->request->has('min_payable')) {
            $query->where('payable_balance', '>=', $this->request->get('min_payable'));
        }

        $suppliers = $query->orderBy('payable_balance', 'desc')->get();

        // Calculate total
        $this->totalPayable = $suppliers->sum('payable_balance');

        // Map data
        $this->data = $suppliers->map(function ($supplier) {
            return [
                $supplier->name,
                $supplier->company_name ?? '-',
                $supplier->phone ?? '-',
                $supplier->address ?? '-',
                $supplier->payable_balance,
            ];
        });

        // Add grand total row
        $this->data->push([
            'GRAND TOTAL',
            '',
            '',
            '',
            $this->totalPayable,
        ]);
    }

    public function collection(): Collection
    {
        return $this->data;
    }

    public function headings(): array
    {
        return [
            'Supplier Name',
            'Company Name',
            'Phone',
            'Address',
            'Payable Balance',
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
                $event->sheet->getStyle("E2:E{$lastRow}")->getNumberFormat()
                    ->setFormatCode('#,##0.00');
            },
        ];
    }
}
