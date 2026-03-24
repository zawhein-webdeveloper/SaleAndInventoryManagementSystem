@extends('reports.pdf.layout')

@section('content')
<table>
    <thead>
        <tr>
            <th>Code</th>
            <th>Product Name</th>
            <th>Category</th>
            <th>Brand</th>
            <th>Unit</th>
            <th>Warehouse</th>
            <th class="text-right">Qty</th>
            <th class="text-right">Alert Qty</th>
            <th class="text-right">Cost Price</th>
            <th class="text-right">Sale Price</th>
            <th class="text-right">Stock Value</th>
        </tr>
    </thead>
    <tbody>
        @foreach($data as $item)
        <tr>
            <td>{{ $item->product?->code ?? '-' }}</td>
            <td>{{ $item->product?->name ?? '-' }}</td>
            <td>{{ $item->product?->category?->name ?? '-' }}</td>
            <td>{{ $item->product?->brand?->name ?? '-' }}</td>
            <td>{{ $item->product?->unit?->short_name ?? '-' }}</td>
            <td>{{ $item->warehouse?->name ?? '-' }}</td>
            <td class="text-right {{ $item->quantity <= ($item->product?->alert_quantity ?? 0) ? 'badge-danger' : '' }}">
                {{ $item->quantity }}
            </td>
            <td class="text-right">{{ $item->product?->alert_quantity ?? 0 }}</td>
            <td class="text-right">{{ number_format($item->product?->cost_price ?? 0, 2) }}</td>
            <td class="text-right">{{ number_format($item->product?->sale_price ?? 0, 2) }}</td>
            <td class="text-right">{{ number_format(($item->product?->cost_price ?? 0) * $item->quantity, 2) }}</td>
        </tr>
        @endforeach
        <tr class="total-row">
            <td colspan="6"><strong>GRAND TOTAL</strong></td>
            <td class="text-right"><strong>{{ number_format($totals['quantity'], 0) }}</strong></td>
            <td colspan="3"></td>
            <td class="text-right"><strong>{{ number_format($totals['stock_value'], 2) }}</strong></td>
        </tr>
    </tbody>
</table>

<div class="summary-box">
    <div class="summary-title">Summary</div>
    <div class="summary-grid">
        <div class="summary-item">
            <div class="summary-label">Total Products</div>
            <div class="summary-value">{{ $data->count() }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Total Quantity</div>
            <div class="summary-value">{{ number_format($totals['quantity'], 0) }}</div>
        </div>
        <div class="summary-item">
            <div class="summary-label">Total Stock Value</div>
            <div class="summary-value">{{ number_format($totals['stock_value'], 2) }}</div>
        </div>
    </div>
</div>
@endsection
