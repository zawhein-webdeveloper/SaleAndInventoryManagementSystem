@extends('reports.pdf.layout')

@section('content')
<table>
    <thead>
        <tr>
            <th>Date</th>
            <th>Reference No</th>
            <th>Supplier</th>
            <th>Warehouse</th>
            <th class="text-right">Total Amount</th>
            <th class="text-right">Discount</th>
            <th class="text-right">Grand Total</th>
            <th class="text-right">Paid</th>
            <th class="text-right">Due</th>
            <th class="text-center">Status</th>
        </tr>
    </thead>
    <tbody>
        @foreach($data as $purchase)
        <tr>
            <td>{{ \Carbon\Carbon::parse($purchase->date)->format('Y-m-d') }}</td>
            <td>{{ $purchase->reference_no }}</td>
            <td>{{ $purchase->supplier?->name ?? '-' }}</td>
            <td>{{ $purchase->warehouse?->name ?? '-' }}</td>
            <td class="text-right">{{ number_format($purchase->total_amount, 2) }}</td>
            <td class="text-right">{{ number_format($purchase->discount, 2) }}</td>
            <td class="text-right">{{ number_format($purchase->grand_total, 2) }}</td>
            <td class="text-right">{{ number_format($purchase->paid_amount, 2) }}</td>
            <td class="text-right">{{ number_format($purchase->grand_total - $purchase->paid_amount, 2) }}</td>
            <td class="text-center">
                @switch($purchase->payment_status)
                    @case(0) <span class="badge badge-info">Pending</span> @break
                    @case(1) <span class="badge badge-warning">Partial</span> @break
                    @case(2) <span class="badge badge-success">Paid</span> @break
                    @case(3) <span class="badge badge-danger">Due</span> @break
                    @default <span class="badge">Unknown</span>
                @endswitch
            </td>
        </tr>
        @endforeach
        <tr class="total-row">
            <td colspan="4"><strong>GRAND TOTAL</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['total_amount'], 2) }}</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['discount'], 2) }}</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['grand_total'], 2) }}</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['paid_amount'], 2) }}</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['due_amount'], 2) }}</strong></td>
            <td></td>
        </tr>
    </tbody>
</table>

<div class="summary-box">
    <div class="summary-title">Summary</div>
    <div class="summary-grid">
        <div class="summary-item">
            <div class="summary-label">Total Purchases</div>
            <div class="summary-value">{{ $data->count() }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Gross purchases (orders)</div>
            <div class="summary-value">{{ number_format($totals['grand_total'], 2) }}</div>
        </div>
        @if(isset($totals['purchase_return_count']))
        <div class="summary-item">
            <div class="summary-label">Purchase returns (#)</div>
            <div class="summary-value">{{ $totals['purchase_return_count'] }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Purchase returns (amount)</div>
            <div class="summary-value">{{ number_format($totals['purchase_return_grand_total'], 2) }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Net purchases (after returns)</div>
            <div class="summary-value">{{ number_format($totals['net_purchase_grand_total'], 2) }}</div>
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
    </div>
</div>
@endsection
