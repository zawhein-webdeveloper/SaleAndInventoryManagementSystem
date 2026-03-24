@extends('reports.pdf.layout')

@section('content')
<table>
    <thead>
        <tr>
            <th>Date</th>
            <th>Reference No</th>
            <th>Customer</th>
            <th>Warehouse</th>
            <th class="text-right">Total Amount</th>
            <th class="text-right">Discount</th>
            <th class="text-right">Grand Total</th>
            <th class="text-right">Profit</th>
            <th class="text-right">Paid</th>
            <th class="text-right">Due</th>
            <th class="text-center">Status</th>
            <th class="text-center">Payment</th>
        </tr>
    </thead>
    <tbody>
        @foreach($data as $sale)
        <tr>
            <td>{{ \Carbon\Carbon::parse($sale->date)->format('Y-m-d') }}</td>
            <td>{{ $sale->reference_no }}</td>
            <td>{{ $sale->customer?->name ?? 'Walk-in' }}</td>
            <td>{{ $sale->warehouse?->name ?? '-' }}</td>
            <td class="text-right">{{ number_format($sale->total_amount, 2) }}</td>
            <td class="text-right">{{ number_format($sale->discount, 2) }}</td>
            <td class="text-right">{{ number_format($sale->grand_total, 2) }}</td>
            <td class="text-right {{ ($sale->profit ?? 0) >= 0 ? 'text-green' : 'text-red' }}">{{ number_format($sale->profit ?? 0, 2) }}</td>
            <td class="text-right">{{ number_format($sale->paid_amount, 2) }}</td>
            <td class="text-right">{{ number_format($sale->grand_total - $sale->paid_amount, 2) }}</td>
            <td class="text-center">
                @switch($sale->payment_status)
                    @case(0) <span class="badge badge-info">Pending</span> @break
                    @case(1) <span class="badge badge-warning">Partial</span> @break
                    @case(2) <span class="badge badge-success">Paid</span> @break
                    @case(3) <span class="badge badge-danger">Due</span> @break
                    @default <span class="badge">Unknown</span>
                @endswitch
            </td>
            <td class="text-center">
                @switch($sale->payment_method)
                    @case(1) Cash @break
                    @case(2) KPay @break
                    @case(3) Wave @break
                    @case(4) Bank @break
                    @default -
                @endswitch
            </td>
        </tr>
        @endforeach
        <tr class="total-row">
            <td colspan="4"><strong>GRAND TOTAL</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['total_amount'], 2) }}</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['discount'], 2) }}</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['grand_total'], 2) }}</strong></td>
            <td class="text-right {{ ($totals['total_profit'] ?? 0) >= 0 ? 'text-green' : 'text-red' }}"><strong>{{ number_format($totals['total_profit'] ?? 0, 2) }}</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['paid_amount'], 2) }}</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['due_amount'], 2) }}</strong></td>
            <td colspan="2"></td>
        </tr>
    </tbody>
</table>

<div class="summary-box">
    <div class="summary-title">Summary</div>
    <div class="summary-grid">
        <div class="summary-item">
            <div class="summary-label">Total Sales</div>
            <div class="summary-value">{{ $data->count() }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Gross sales (invoices)</div>
            <div class="summary-value">{{ number_format($totals['grand_total'], 2) }}</div>
        </div>
        @if(isset($totals['sale_return_count']))
        <div class="summary-item">
            <div class="summary-label">Sale returns (#)</div>
            <div class="summary-value">{{ $totals['sale_return_count'] }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Sale returns (amount)</div>
            <div class="summary-value">{{ number_format($totals['sale_return_grand_total'], 2) }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Net sales (after returns)</div>
            <div class="summary-value">{{ number_format($totals['net_sales_grand_total'], 2) }}</div>
        </div>
        @endif
        <div class="summary-item">
            <div class="summary-label">Total Paid</div>
            <div class="summary-value">{{ number_format($totals['paid_amount'], 2) }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Total Due</div>
            <div class="summary-value">{{ number_format($totals['due_amount'], 2) }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Gross Profit</div>
            <div class="summary-value {{ ($totals['gross_profit'] ?? $totals['total_profit'] ?? 0) >= 0 ? 'text-green' : 'text-red' }}">{{ number_format($totals['gross_profit'] ?? $totals['total_profit'] ?? 0, 2) }}</div>
        </div>
        @if(isset($totals['operating_expenses']))
        <div class="summary-item">
            <div class="summary-label">Operating Expenses</div>
            <div class="summary-value">{{ number_format($totals['operating_expenses'], 2) }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Net Profit</div>
            <div class="summary-value {{ ($totals['net_profit'] ?? 0) >= 0 ? 'text-green' : 'text-red' }}">{{ number_format($totals['net_profit'] ?? 0, 2) }}</div>
        </div>
        @endif
    </div>
</div>
@endsection
