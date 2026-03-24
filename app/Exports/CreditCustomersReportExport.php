<?php

namespace App\Exports;

use App\Models\Customer;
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

class CreditCustomersReportExport implements FromCollection, WithHeadings, WithStyles, ShouldAutoSize, WithEvents
{
    protected Request $request;
    protected Collection $data;
    protected float $totalBalance;

    public function __construct(Request $request)
    {
        $this->request = $request;
        $this->loadData();
    }

    protected function loadData(): void
    {
        $query = Customer::where('balance', '>', 0);

        if ($this->request->has('min_balance')) {
            $query->where('balance', '>=', $this->request->get('min_balance'));
        }

        $customers = $query->orderBy('balance', 'desc')->get();

        // Calculate total
        $this->totalBalance = $customers->sum('balance');

        // Map data
        $this->data = $customers->map(function ($customer) {
            return [
                $customer->name,
                $customer->phone ?? '-',
                $customer->address ?? '-',
                $customer->balance,
            ];
        });

        // Add grand total row
        $this->data->push([
            'GRAND TOTAL',
            '',
            '',
            $this->totalBalance,
        ]);
    }

    public function collection(): Collection
    {
        return $this->data;
    }

    public function headings(): array
    {
        return [
            'Customer Name',
            'Phone',
            'Address',
            'Credit Balance',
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
                $event->sheet->getStyle("D2:D{$lastRow}")->getNumberFormat()
                    ->setFormatCode('#,##0.00');
            },
        ];
    }
}
