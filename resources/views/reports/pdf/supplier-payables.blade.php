@extends('reports.pdf.layout')

@section('content')
<table>
    <thead>
        <tr>
            <th>Supplier Name</th>
            <th>Company Name</th>
            <th>Phone</th>
            <th>Address</th>
            <th class="text-right">Payable Balance</th>
        </tr>
    </thead>
    <tbody>
        @foreach($data as $supplier)
        <tr>
            <td>{{ $supplier->name }}</td>
            <td>{{ $supplier->company_name ?? '-' }}</td>
            <td>{{ $supplier->phone ?? '-' }}</td>
            <td>{{ \Illuminate\Support\Str::limit($supplier->address ?? '-', 30) }}</td>
            <td class="text-right">{{ number_format($supplier->payable_balance, 2) }}</td>
        </tr>
        @endforeach
        <tr class="total-row">
            <td colspan="4"><strong>GRAND TOTAL</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['total_payable'], 2) }}</strong></td>
        </tr>
    </tbody>
</table>

<div class="summary-box">
    <div class="summary-title">Summary</div>
    <div class="summary-grid">
        <div class="summary-item">
            <div class="summary-label">Total Suppliers</div>
            <div class="summary-value">{{ $data->count() }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Total Payable</div>
            <div class="summary-value">{{ number_format($totals['total_payable'], 2) }}</div>
        </div>
    </div>
</div>
@endsection
