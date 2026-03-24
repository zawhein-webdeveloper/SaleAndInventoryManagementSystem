<?php

namespace App\Exports;

use App\Models\Expense;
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
use Carbon\Carbon;

class ExpensesReportExport implements FromCollection, WithHeadings, WithStyles, ShouldAutoSize, WithEvents
{
    protected Request $request;
    protected Collection $data;
    protected float $totalAmount;

    public function __construct(Request $request)
    {
        $this->request = $request;
        $this->loadData();
    }

    protected function loadData(): void
    {
        $query = Expense::with(['warehouse', 'expenseCategory', 'user']);

        if ($this->request->has('date_from')) {
            $query->whereDate('date', '>=', $this->request->get('date_from'));
        }
        if ($this->request->has('date_to')) {
            $query->whereDate('date', '<=', $this->request->get('date_to'));
        }
        if ($this->request->has('warehouse_id')) {
            $query->where('warehouse_id', $this->request->get('warehouse_id'));
        }
        if ($this->request->has('expense_category_id')) {
            $query->where('expense_category_id', $this->request->get('expense_category_id'));
        }

        $expenses = $query->orderBy('date', 'desc')->get();

        // Calculate total
        $this->totalAmount = $expenses->sum('amount');

        // Map data
        $this->data = $expenses->map(function ($expense) {
            return [
                Carbon::parse($expense->date)->format('Y-m-d'),
                $expense->reference_no ?? '-',
                $expense->expenseCategory?->name ?? '-',
                $expense->warehouse?->name ?? '-',
                $expense->amount,
                $expense->description ?? '-',
                $expense->user?->name ?? '-',
            ];
        });

        // Add grand total row
        $this->data->push([
            'GRAND TOTAL',
            '',
            '',
            '',
            $this->totalAmount,
            '',
            '',
        ]);
    }

    public function collection(): Collection
    {
        return $this->data;
    }

    public function headings(): array
    {
        return [
            'Date',
            'Reference No',
            'Category',
            'Warehouse',
            'Amount',
            'Description',
            'Created By',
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
