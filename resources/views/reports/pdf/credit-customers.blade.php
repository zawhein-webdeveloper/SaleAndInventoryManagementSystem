@extends('reports.pdf.layout')

@section('content')
<table>
    <thead>
        <tr>
            <th>Customer Name</th>
            <th>Phone</th>
            <th>Address</th>
            <th class="text-right">Credit Balance</th>
        </tr>
    </thead>
    <tbody>
        @foreach($data as $customer)
        <tr>
            <td>{{ $customer->name }}</td>
            <td>{{ $customer->phone ?? '-' }}</td>
            <td>{{ \Illuminate\Support\Str::limit($customer->address ?? '-', 40) }}</td>
            <td class="text-right">{{ number_format($customer->balance, 2) }}</td>
        </tr>
        @endforeach
        <tr class="total-row">
            <td colspan="3"><strong>GRAND TOTAL</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['total_balance'], 2) }}</strong></td>
        </tr>
    </tbody>
</table>

<div class="summary-box">
    <div class="summary-title">Summary</div>
    <div class="summary-grid">
        <div class="summary-item">
            <div class="summary-label">Total Customers</div>
            <div class="summary-value">{{ $data->count() }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Total Credit Balance</div>
            <div class="summary-value">{{ number_format($totals['total_balance'], 2) }}</div>
        </div>
    </div>
</div>
@endsection
