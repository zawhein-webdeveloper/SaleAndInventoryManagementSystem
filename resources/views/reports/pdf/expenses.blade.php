@extends('reports.pdf.layout')

@section('content')
<table>
    <thead>
        <tr>
            <th>Date</th>
            <th>Reference No</th>
            <th>Category</th>
            <th>Warehouse</th>
            <th class="text-right">Amount</th>
            <th>Description</th>
            <th>Created By</th>
        </tr>
    </thead>
    <tbody>
        @foreach($data as $expense)
        <tr>
            <td>{{ \Carbon\Carbon::parse($expense->date)->format('Y-m-d') }}</td>
            <td>{{ $expense->reference_no ?? '-' }}</td>
            <td>{{ $expense->expenseCategory?->name ?? '-' }}</td>
            <td>{{ $expense->warehouse?->name ?? '-' }}</td>
            <td class="text-right">{{ number_format($expense->amount, 2) }}</td>
            <td>{{ \Illuminate\Support\Str::limit($expense->description ?? '-', 30) }}</td>
            <td>{{ $expense->user?->name ?? '-' }}</td>
        </tr>
        @endforeach
        <tr class="total-row">
            <td colspan="4"><strong>GRAND TOTAL</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['total_amount'], 2) }}</strong></td>
            <td colspan="2"></td>
        </tr>
    </tbody>
</table>

<div class="summary-box">
    <div class="summary-title">Summary</div>
    <div class="summary-grid">
        <div class="summary-item">
            <div class="summary-label">Total Expenses</div>
            <div class="summary-value">{{ $data->count() }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Total Amount</div>
            <div class="summary-value">{{ number_format($totals['total_amount'], 2) }}</div>
        </div>
    </div>
</div>
@endsection
