<?php

namespace App\Exports;

use App\Models\Sale;
use App\Models\Expense;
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
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use Carbon\Carbon;

class SalesReportExport implements FromCollection, WithHeadings, WithStyles, ShouldAutoSize, WithEvents
{
    protected Request $request;
    protected Collection $data;
    protected array $totals;

    /** 1-based sheet row of the invoice GRAND TOTAL row (for styling). */
    protected int $grandTotalSheetRow = 1;

    public function __construct(Request $request)
    {
        $this->request = $request;
        $this->loadData();
    }

    protected function loadData(): void
    {
        $query = Sale::with(['warehouse', 'customer', 'user', 'items.product']);

        if ($this->request->has('date_from')) {
            $query->whereDate('date', '>=', $this->request->get('date_from'));
        }
        if ($this->request->has('date_to')) {
            $query->whereDate('date', '<=', $this->request->get('date_to'));
        }
        if ($this->request->has('warehouse_id')) {
            $query->where('warehouse_id', $this->request->get('warehouse_id'));
        }
        if ($this->request->has('customer_id')) {
            $query->where('customer_id', $this->request->get('customer_id'));
        }
        if ($this->request->has('payment_status')) {
            $query->where('payment_status', $this->request->get('payment_status'));
        }
        if ($this->request->has('payment_method')) {
            $query->where('payment_method', $this->request->get('payment_method'));
        }
        if ($this->request->has('user_id')) {
            $query->where('user_id', $this->request->get('user_id'));
        }

        $sales = $query->orderBy('date', 'desc')->get();

        // Calculate totals and profit (historical cost: sale_items.cost_price, fallback product.cost_price)
        $totalProfit = 0;
        foreach ($sales as $sale) {
            foreach ($sale->items as $item) {
                $cost = $item->cost_price !== null ? (float) $item->cost_price : (float) ($item->product->cost_price ?? 0);
                $totalProfit += ((float) $item->unit_price - $cost) * (int) $item->quantity;
            }
        }

        $expenseQuery = Expense::query()
            ->where(function ($q) {
                $q->whereNull('purchase_id')
                    ->orWhereHas('purchase', function ($p) {
                        $p->where('include_expenses_in_product_cost', false);
                    });
            });
        if ($this->request->has('date_from')) {
            $expenseQuery->whereDate('date', '>=', $this->request->get('date_from'));
        }
        if ($this->request->has('date_to')) {
            $expenseQuery->whereDate('date', '<=', $this->request->get('date_to'));
        }
        if ($this->request->has('warehouse_id')) {
            $expenseQuery->where('warehouse_id', $this->request->get('warehouse_id'));
        }
        $operatingExpenses = round((float) $expenseQuery->sum('amount'), 2);

        $srQuery = $this->filteredSaleReturnsQuery();
        $saleReturnCount = (clone $srQuery)->count();
        $saleReturnGrandTotal = round((float) (clone $srQuery)->sum('grand_total'), 2);
        $netSalesGrandTotal = round((float) $sales->sum('grand_total') - $saleReturnGrandTotal, 2);

        $this->totals = [
            'total_amount' => $sales->sum('total_amount'),
            'discount' => $sales->sum('discount'),
            'grand_total' => $sales->sum('grand_total'),
            'paid_amount' => $sales->sum('paid_amount'),
            'due_amount' => $sales->sum('grand_total') - $sales->sum('paid_amount'),
            'total_profit' => round($totalProfit, 2),
            'gross_profit' => round($totalProfit, 2),
            'operating_expenses' => $operatingExpenses,
            'net_profit' => round($totalProfit - $operatingExpenses, 2),
            'sale_return_count' => $saleReturnCount,
            'sale_return_grand_total' => $saleReturnGrandTotal,
            'net_sales_grand_total' => $netSalesGrandTotal,
        ];

        // Map data
        $this->data = $sales->map(function ($sale) {
            $paymentStatus = match ($sale->payment_status) {
                0 => 'Pending',
                1 => 'Partial',
                2 => 'Paid',
                3 => 'Due',
                default => 'Unknown',
            };
            $paymentMethod = match ($sale->payment_method) {
                1 => 'Cash',
                2 => 'KPay',
                3 => 'Wave',
                4 => 'Bank',
                default => '-',
            };

            $profit = 0;
            foreach ($sale->items as $item) {
                $cost = $item->cost_price !== null ? (float) $item->cost_price : (float) ($item->product->cost_price ?? 0);
                $profit += ((float) $item->unit_price - $cost) * (int) $item->quantity;
            }

            return [
                Carbon::parse($sale->date)->format('Y-m-d'),
                $sale->reference_no,
                $sale->customer?->name ?? 'Walk-in',
                $sale->warehouse?->name ?? '-',
                $sale->total_amount,
                $sale->discount,
                $sale->grand_total,
                round($profit, 2),
                $sale->paid_amount,
                $sale->grand_total - $sale->paid_amount,
                $paymentStatus,
                $paymentMethod,
                $sale->user?->name ?? '-',
            ];
        });

        // Invoice totals row (gross — same as on-screen report detail footer)
        $this->data->push([
            'GRAND TOTAL',
            '',
            '',
            '',
            $this->totals['total_amount'],
            $this->totals['discount'],
            $this->totals['grand_total'],
            $this->totals['total_profit'],
            $this->totals['paid_amount'],
            $this->totals['due_amount'],
            '',
            '',
            '',
        ]);
        $this->grandTotalSheetRow = 2 + $sales->count();

        // Sale returns & net (matches API report summary; return date = created_at)
        $this->data->push(array_fill(0, 13, ''));
        $r = array_fill(0, 13, '');
        $r[0] = 'Sale returns (in filter range, by return date)';
        $r[1] = (string) $saleReturnCount;
        $r[6] = $saleReturnGrandTotal;
        $this->data->push($r);
        $r = array_fill(0, 13, '');
        $r[0] = 'Net sales (invoices − returns)';
        $r[6] = $netSalesGrandTotal;
        $this->data->push($r);
    }

    protected function filteredSaleReturnsQuery()
    {
        $q = ReturnTransaction::query()->where('type', ReturnTransaction::TYPE_SALE_RETURN);

        if ($this->request->has('date_from')) {
            $q->whereDate('created_at', '>=', $this->request->get('date_from'));
        }
        if ($this->request->has('date_to')) {
            $q->whereDate('created_at', '<=', $this->request->get('date_to'));
        }
        if ($this->request->has('warehouse_id')) {
            $q->where('warehouse_id', $this->request->get('warehouse_id'));
        }
        if ($this->request->has('customer_id')) {
            $q->where('customer_id', $this->request->get('customer_id'));
        }
        if ($this->request->has('user_id')) {
            $q->where('user_id', $this->request->get('user_id'));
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
            'Customer',
            'Warehouse',
            'Total Amount',
            'Discount',
            'Grand Total',
            'Profit',
            'Paid Amount',
            'Due Amount',
            'Payment Status',
            'Payment Method',
            'Created By',
        ];
    }

    public function styles(Worksheet $sheet): array
    {
        return [
            // Header row style
            1 => [
                'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['rgb' => '4472C4'],
                ],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
            ],
            // Invoice GRAND TOTAL row style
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
                // Freeze header row
                $event->sheet->freezePane('A2');

                // Set number format for currency columns
                $lastRow = $this->data->count() + 1;
                $event->sheet->getStyle("E2:J{$lastRow}")->getNumberFormat()
                    ->setFormatCode('#,##0.00');
            },
        ];
    }
}
