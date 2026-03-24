<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>{{ $title ?? 'Report' }}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: 'DejaVu Sans', sans-serif;
            font-size: 10px;
            color: #333;
            line-height: 1.4;
        }
        .header {
            display: table;
            width: 100%;
            margin-bottom: 20px;
            border-bottom: 2px solid #4472C4;
            padding-bottom: 15px;
        }
        .header-left {
            display: table-cell;
            width: 80px;
            vertical-align: middle;
        }
        .header-center {
            display: table-cell;
            vertical-align: middle;
            text-align: center;
        }
        .header-right {
            display: table-cell;
            width: 150px;
            vertical-align: middle;
            text-align: right;
            font-size: 9px;
            color: #666;
        }
        .logo {
            max-width: 70px;
            max-height: 70px;
        }
        .company-name {
            font-size: 18px;
            font-weight: bold;
            color: #4472C4;
            margin-bottom: 5px;
        }
        .report-title {
            font-size: 14px;
            color: #333;
        }
        .filter-info {
            background: #f5f5f5;
            padding: 10px;
            margin-bottom: 15px;
            border-radius: 4px;
            font-size: 9px;
        }
        .filter-info span {
            margin-right: 15px;
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 15px;
        }
        th {
            background: #4472C4;
            color: white;
            padding: 8px 5px;
            text-align: left;
            font-weight: bold;
            font-size: 9px;
        }
        td {
            padding: 6px 5px;
            border-bottom: 1px solid #ddd;
            font-size: 9px;
        }
        tr:nth-child(even) {
            background: #f9f9f9;
        }
        .text-right {
            text-align: right;
        }
        .text-center {
            text-align: center;
        }
        .total-row {
            background: #FFF2CC !important;
            font-weight: bold;
        }
        .total-row td {
            border-top: 2px solid #4472C4;
            padding: 10px 5px;
        }
        .summary-box {
            background: #f0f4ff;
            border: 1px solid #4472C4;
            border-radius: 4px;
            padding: 15px;
            margin-top: 20px;
        }
        .summary-title {
            font-size: 12px;
            font-weight: bold;
            color: #4472C4;
            margin-bottom: 10px;
        }
        .summary-grid {
            display: table;
            width: 100%;
        }
        .summary-item {
            display: table-cell;
            text-align: center;
            padding: 5px;
        }
        .summary-label {
            font-size: 8px;
            color: #666;
        }
        .summary-value {
            font-size: 12px;
            font-weight: bold;
            color: #333;
        }
        .footer {
            position: fixed;
            bottom: 20px;
            left: 0;
            right: 0;
            text-align: center;
            font-size: 8px;
            color: #999;
            border-top: 1px solid #ddd;
            padding-top: 10px;
        }
        .page-number:before {
            content: "Page " counter(page);
        }
        .badge {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 8px;
            font-weight: bold;
        }
        .badge-success { background: #d4edda; color: #155724; }
        .badge-warning { background: #fff3cd; color: #856404; }
        .badge-danger { background: #f8d7da; color: #721c24; }
        .badge-info { background: #d1ecf1; color: #0c5460; }
    </style>
</head>
<body>
    <div class="header">
        <div class="header-left">
            @if(file_exists(public_path('assets/logo.png')))
                <img src="{{ public_path('assets/logo.png') }}" class="logo" alt="Logo">
            @endif
        </div>
        <div class="header-center">
            <div class="company-name">{{ config('app.name', 'Inventory System') }}</div>
            <div class="report-title">{{ $title ?? 'Report' }}</div>
        </div>
        <div class="header-right">
            <div>Generated: {{ now()->format('Y-m-d H:i') }}</div>
            @if(isset($dateFrom) || isset($dateTo))
                <div>Period: {{ $dateFrom ?? 'Start' }} to {{ $dateTo ?? 'Now' }}</div>
            @endif
        </div>
    </div>

    @if(isset($filters) && count($filters) > 0)
    <div class="filter-info">
        <strong>Filters:</strong>
        @foreach($filters as $key => $value)
            <span>{{ ucfirst(str_replace('_', ' ', $key)) }}: {{ $value }}</span>
        @endforeach
    </div>
    @endif

    @yield('content')

    <div class="footer">
        <span class="page-number"></span> | {{ config('app.name', 'Inventory System') }} | Printed on {{ now()->format('Y-m-d H:i:s') }}
    </div>
</body>
</html>
