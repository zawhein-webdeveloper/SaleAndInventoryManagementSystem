<?php

namespace App\Exports;

use App\Models\Purchase;
use App\Models\ReturnTransaction;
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

class PurchasesReportExport implements FromCollection, WithHeadings, WithStyles, ShouldAutoSize, WithEvents
{
    protected Request $request;
    protected Collection $data;
    protected array $totals;

    protected int $grandTotalSheetRow = 1;

    public function __construct(Request $request)
    {
        $this->request = $request;
        $this->loadData();
    }

    protected function loadData(): void
    {
        $query = Purchase::with(['warehouse', 'supplier', 'user']);

        if ($this->request->has('date_from')) {
            $query->whereDate('date', '>=', $this->request->get('date_from'));
        }
        if ($this->request->has('date_to')) {
            $query->whereDate('date', '<=', $this->request->get('date_to'));
        }
        if ($this->request->has('warehouse_id')) {
            $query->where('warehouse_id', $this->request->get('warehouse_id'));
        }
        if ($this->request->has('supplier_id')) {
            $query->where('supplier_id', $this->request->get('supplier_id'));
        }
        if ($this->request->has('payment_status')) {
            $query->where('payment_status', $this->request->get('payment_status'));
        }
        if ($this->request->has('status')) {
            $query->where('status', $this->request->get('status'));
        }

        $purchases = $query->orderBy('date', 'desc')->get();

        $prQuery = $this->filteredPurchaseReturnsQuery();
        $purchaseReturnCount = (clone $prQuery)->count();
        $purchaseReturnGrandTotal = round((float) (clone $prQuery)->sum('grand_total'), 2);
        $netPurchaseGrandTotal = round((float) $purchases->sum('grand_total') - $purchaseReturnGrandTotal, 2);

        // Calculate totals
        $this->totals = [
            'total_amount' => $purchases->sum('total_amount'),
            'discount' => $purchases->sum('discount'),
            'grand_total' => $purchases->sum('grand_total'),
            'paid_amount' => $purchases->sum('paid_amount'),
            'due_amount' => $purchases->sum('grand_total') - $purchases->sum('paid_amount'),
            'purchase_return_count' => $purchaseReturnCount,
            'purchase_return_grand_total' => $purchaseReturnGrandTotal,
            'net_purchase_grand_total' => $netPurchaseGrandTotal,
        ];

        // Map data
        $this->data = $purchases->map(function ($purchase) {
            $paymentStatus = match ($purchase->payment_status) {
                0 => 'Pending',
                1 => 'Partial',
                2 => 'Paid',
                3 => 'Due',
                default => 'Unknown',
            };

            return [
                Carbon::parse($purchase->date)->format('Y-m-d'),
                $purchase->reference_no,
                $purchase->supplier?->name ?? '-',
                $purchase->warehouse?->name ?? '-',
                $purchase->total_amount,
                $purchase->discount,
                $purchase->grand_total,
                $purchase->paid_amount,
                $purchase->grand_total - $purchase->paid_amount,
                $paymentStatus,
                $purchase->user?->name ?? '-',
            ];
        });

        $this->data->push([
            'GRAND TOTAL',
            '',
            '',
            '',
            $this->totals['total_amount'],
            $this->totals['discount'],
            $this->totals['grand_total'],
            $this->totals['paid_amount'],
            $this->totals['due_amount'],
            '',
            '',
        ]);
        $this->grandTotalSheetRow = 2 + $purchases->count();

        $this->data->push(array_fill(0, 11, ''));
        $r = array_fill(0, 11, '');
        $r[0] = 'Purchase returns (in filter range, by return date)';
        $r[1] = (string) $purchaseReturnCount;
        $r[6] = $purchaseReturnGrandTotal;
        $this->data->push($r);
        $r = array_fill(0, 11, '');
        $r[0] = 'Net purchases (orders − returns)';
        $r[6] = $netPurchaseGrandTotal;
        $this->data->push($r);
    }

    protected function filteredPurchaseReturnsQuery()
    {
        $q = ReturnTransaction::query()->where('type', ReturnTransaction::TYPE_PURCHASE_RETURN);

        if ($this->request->has('date_from')) {
            $q->whereDate('created_at', '>=', $this->request->get('date_from'));
        }
        if ($this->request->has('date_to')) {
            $q->whereDate('created_at', '<=', $this->request->get('date_to'));
        }
        if ($this->request->has('warehouse_id')) {
            $q->where('warehouse_id', $this->request->get('warehouse_id'));
        }
        if ($this->request->has('supplier_id')) {
            $q->where('supplier_id', $this->request->get('supplier_id'));
        }

        return $q;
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
            'Supplier',
            'Warehouse',
            'Total Amount',
            'Discount',
            'Grand Total',
            'Paid Amount',
            'Due Amount',
            'Payment Status',
            'Created By',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '4472C4'],
                ],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            ],
            $this->grandTotalSheetRow => [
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
                $event->sheet->getStyle("E2:I{$lastRow}")->getNumberFormat()
                    ->setFormatCode('#,##0.00');
            },
        ];
    }
}
