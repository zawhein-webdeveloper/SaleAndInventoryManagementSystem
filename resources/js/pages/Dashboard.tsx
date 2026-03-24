import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    ShoppingCart,
    ShoppingBag,
    Undo2,
    ArrowRightLeft,
    AlertTriangle
} from 'lucide-react';
import { LoadingPrompt } from '@/components/loading-prompt';
import dashboardService, { DashboardStats } from '@/lib/dashboardService';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell,
    LineChart,
    Line,
    ResponsiveContainer,
} from 'recharts';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from '@/components/ui/select';
import { formatCurrency } from '@/lib/utils';

const CustomPieTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
        const data = payload[0].payload;
        const value = payload[0].value;
        return (
            <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3 min-w-[120px]">
                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1">
                    {data?.name || 'N/A'}
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                    {typeof value === 'number' ? value.toLocaleString() : value}
                </p>
            </div>
        );
    }
    return null;
};

export default function Dashboard() {
    const { t } = useTranslation();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year'>('day');
    const [warehouse, setWarehouse] = useState<string>('all');
    const [warehouses, setWarehouses] = useState<Array<{ id: number; name: string }>>([]);

    // Fetch accessible warehouses on mount (only warehouses assigned to current user)
    useEffect(() => {
        const fetchWarehouses = async () => {
            try {
                const response = await dashboardService.getAccessibleWarehouses();
                if (response.success && response.data) {
                    setWarehouses(response.data);
                }
            } catch (err) {
                console.error('Failed to fetch accessible warehouses:', err);
            }
        };
        fetchWarehouses();
    }, []);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                setLoading(true);
                setError(null);
                const response = await dashboardService.getStats(period, warehouse);
                if (response.success && response.data) {
                    setStats(response.data);
                } else {
                    setError(response.message || 'Failed to load dashboard data');
                }
            } catch (err: any) {
                console.error('Failed to fetch dashboard stats:', err);
                setError(err.message || 'Failed to load dashboard data');
            } finally {
                setLoading(false);
            }
        };

        fetchStats();
    }, [period, warehouse]);

    const breadcrumbs = [{ title: t('navigation.dashboard', 'Dashboard') }];

    if (loading) {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title={t('navigation.dashboard', 'Dashboard')} />
                <LoadingPrompt variant="page" skeletonCount={3} />
            </AppLayout>
        );
    }

    if (error) {
        return (
            <AppLayout breadcrumbs={breadcrumbs}>
                <Head title={t('navigation.dashboard', 'Dashboard')} />
                <Alert variant="destructive" className="mt-4">
                    <AlertTriangle className="size-4" />
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            </AppLayout>
        );
    }

    const chartColors = {
        primary: 'var(--primary)',
        purchases: 'var(--muted-foreground)',
        sent: '#f87171',
        received: '#0ea5e9',
        grid: 'var(--border)',
        text: 'var(--muted-foreground)',
    };

    const pieColors = [
        '#3b82f6',
        '#10b981',
        '#f59e0b',
        '#8b5cf6',
        '#ef4444',
        '#06b6d4',
        '#f97316',
        '#ec4899',
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.dashboard', 'Dashboard')} />

            <div className="space-y-6">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight mb-2 text-foreground">{t('dashboard.title', 'Dashboard')}</h1>
                        <p className="text-muted-foreground">{t('dashboard.welcome', 'Welcome back')}</p>
                    </div>

                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="w-full md:w-64 space-y-1.5">
                            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                {t('dashboard.filterByPeriod', 'Filter by period')}
                            </label>
                            <Select value={period} onValueChange={(val: any) => setPeriod(val)}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder={t('dashboard.choosePeriod', 'Choose Period')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="day">{t('dashboard.today', 'Today')}</SelectItem>
                                    <SelectItem value="week">{t('dashboard.thisWeek', 'This Week')}</SelectItem>
                                    <SelectItem value="month">{t('dashboard.thisMonth', 'This Month')}</SelectItem>
                                    <SelectItem value="year">{t('dashboard.thisYear', 'This Year')}</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="w-full md:w-64 space-y-1.5">
                            <label className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                {t('dashboard.filterByWarehouse', 'Filter by warehouse')}
                            </label>
                            <Select value={warehouse} onValueChange={(val) => setWarehouse(val)}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder={t('dashboard.chooseWarehouse', 'Choose Warehouse')} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">{t('dashboard.allWarehouses', 'All Warehouses')}</SelectItem>
                                    {warehouses.map((wh) => (
                                        <SelectItem key={wh.id} value={wh.id.toString()}>
                                            {wh.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                <div className="grid gap-6 md:grid-cols-3 lg:grid-cols-4">
                    {/* Sales */}
                    <Card className="border-none shadow-sm dark:bg-card">
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="p-3 bg-primary/10 rounded-2xl relative">
                                <ShoppingCart className="h-8 w-8 text-primary" />
                                <span className="absolute top-2 right-2 text-primary font-bold text-lg">+</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-medium text-muted-foreground">{t('dashboard.sales', 'Sales')}</span>
                                <span className="text-xl font-extrabold text-foreground">{formatCurrency(stats?.summary.sales || 0)}</span>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Purchases */}
                    <Card className="border-none shadow-sm dark:bg-card">
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="p-3 bg-primary/10 rounded-2xl relative">
                                <ShoppingBag className="h-8 w-8 text-primary" />
                                <span className="absolute top-2 right-2 text-primary font-bold text-lg">+</span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-medium text-muted-foreground">{t('dashboard.purchases', 'Purchases')}</span>
                                <span className="text-xl font-extrabold text-foreground">{formatCurrency(stats?.summary.purchases || 0)}</span>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Sales Return */}
                    <Card className="border-none shadow-sm dark:bg-card">
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="p-3 bg-primary/10 rounded-2xl">
                                <Undo2 className="h-8 w-8 text-primary" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-medium text-muted-foreground">{t('dashboard.salesReturn', 'Sales Return')}</span>
                                <span className="text-xl font-extrabold text-foreground">{formatCurrency(stats?.summary.sales_return || 0)}</span>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Purchase Return */}
                    <Card className="border-none shadow-sm dark:bg-card">
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="p-3 bg-primary/10 rounded-2xl">
                                <ArrowRightLeft className="h-8 w-8 text-primary" />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-sm font-medium text-muted-foreground">{t('dashboard.purchaseReturn', 'Purchase Return')}</span>
                                <span className="text-xl font-extrabold text-foreground">{formatCurrency(stats?.summary.purchase_return || 0)}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Charts Row 1 */}
                <div className="grid gap-6 md:grid-cols-3">
                    {/* Sales & Purchases Chart */}
                    <Card className="md:col-span-2 shadow-sm border-none">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-lg font-bold">{t('dashboard.salesPurchases', 'Sales & Purchases')}</CardTitle>
                        </CardHeader>
                        <CardContent className="h-[350px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={stats?.weekly_data}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartColors.grid} />
                                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: chartColors.text }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: chartColors.text }} />
                                    <Tooltip
                                        cursor={{ fill: 'var(--accent)', opacity: 0.4 }}
                                        contentStyle={{ backgroundColor: 'var(--card)', color: 'var(--foreground)', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    />
                                    <Legend align="right" verticalAlign="top" iconType="circle" />
                                    <Bar name={t('dashboard.sales', 'Sales')} dataKey="sales" fill={chartColors.primary} radius={[4, 4, 0, 0]} barSize={40} />
                                    <Bar name={t('dashboard.purchases', 'Purchases')} dataKey="purchases" fill={chartColors.purchases} radius={[4, 4, 0, 0]} barSize={40} opacity={0.6} />
                                </BarChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>

                    {/* Top Selling Products (Pie) */}
                    <Card className="shadow-sm border-none">
                        <CardHeader>
                            <CardTitle className="text-lg font-bold">
                                {t('dashboard.topSellingProducts', 'Top Selling Products')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="h-[350px] relative">
                            {stats?.top_selling_year && stats.top_selling_year.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={stats.top_selling_year}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                            label={({ name }) => name}
                                        >
                                            {stats.top_selling_year.map((_, index) => (
                                                <Cell
                                                    key={`cell-${index}`}
                                                    fill={pieColors[index % pieColors.length]}
                                                    stroke={pieColors[index % pieColors.length]}
                                                    strokeWidth={2}
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip content={<CustomPieTooltip />} />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-full text-muted-foreground">
                                    {t('dashboard.noData', 'No data available')}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Second Row of Data */}
                <div className="grid gap-6 md:grid-cols-3">
                    {/* Stock Alert Table */}
                    <Card className="md:col-span-2 shadow-sm border-none">
                        <CardHeader>
                            <CardTitle className="text-lg font-bold">{t('dashboard.stockAlert', 'Stock Alert')}</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border text-muted-foreground font-medium uppercase text-[11px] tracking-wider">
                                            <th className="pb-3 text-left">{t('dashboard.code', 'Code')}</th>
                                            <th className="pb-3 text-left">{t('dashboard.product', 'Product')}</th>
                                            <th className="pb-3 text-left">{t('dashboard.warehouse', 'Warehouse')}</th>
                                            <th className="pb-3 text-left">{t('dashboard.quantity', 'Quantity')}</th>
                                            <th className="pb-3 text-left">{t('dashboard.alertQuantity', 'Alert Quantity')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {stats?.stock_alerts.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-muted/50 transition-colors">
                                                <td className="py-4 font-medium">{item.code}</td>
                                                <td className="py-4">{item.product}</td>
                                                <td className="py-4">{item.warehouse}</td>
                                                <td className="py-4">{item.quantity}</td>
                                                <td className="py-4">
                                                    <span className="px-2 py-0.5 border border-destructive/20 text-destructive rounded text-xs font-semibold">
                                                        {item.alert_quantity}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Top Selling Products List (Table) */}
                    <Card className="shadow-sm border-none">
                        <CardHeader>
                            <CardTitle className="text-lg font-bold">
                                {t('dashboard.topSellingProductsList', 'Top Selling Products List')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border text-muted-foreground font-medium uppercase text-[11px] tracking-wider">
                                            <th className="pb-3 text-left">{t('dashboard.product', 'Product')}</th>
                                            <th className="pb-3 text-right">{t('dashboard.totalSales', 'Total Sales')}</th>
                                            <th className="pb-3 text-right">{t('dashboard.totalAmount', 'Total Amount')}</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {stats?.top_selling_month.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-muted/50 transition-colors">
                                                <td className="py-4 font-medium">{item.name}</td>
                                                <td className="py-4 text-right font-semibold">{item.total_qty}</td>
                                                <td className="py-4 text-right font-bold text-primary">{formatCurrency(item.total_amount || 0)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Third Row of Data */}
                <div className="grid gap-6 md:grid-cols-3">
                    {/* Payment Sent & Received Chart */}
                    <Card className="md:col-span-2 shadow-sm border-none">
                        <CardHeader>
                            <CardTitle className="text-lg font-bold">{t('dashboard.paymentSentReceived', 'Payment Sent & Received')}</CardTitle>
                        </CardHeader>
                        <CardContent className="h-[300px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={stats?.payment_data}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartColors.grid} />
                                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: chartColors.text }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: chartColors.text }} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--card)', color: 'var(--foreground)', borderRadius: '12px', border: '1px solid var(--border)', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    />
                                    <Legend align="center" verticalAlign="top" iconType="circle" />
                                    <Line name={t('dashboard.paymentSent', 'Payment sent')} type="monotone" dataKey="sent" stroke={chartColors.sent} strokeWidth={3} dot={{ r: 4, fill: chartColors.sent, stroke: chartColors.sent, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                    <Line name={t('dashboard.paymentReceived', 'Payment received')} type="monotone" dataKey="received" stroke={chartColors.received} strokeWidth={3} dot={{ r: 4, fill: chartColors.received, stroke: chartColors.received, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>

                    {/* Top Customers (Pie) */}
                    <Card className="shadow-sm border-none">
                        <CardHeader>
                            <CardTitle className="text-lg font-bold">
                                {t('dashboard.topCustomers', 'Top Customers')}
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="h-[300px] relative">
                            {stats?.top_customers_month && stats.top_customers_month.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={stats.top_customers_month}
                                            cx="50%"
                                            cy="50%"
                                            outerRadius={80}
                                            dataKey="value"
                                            label={({ name }) => name}
                                        >
                                            {stats.top_customers_month.map((_, index) => (
                                                <Cell
                                                    key={`cell-${index}`}
                                                    fill={pieColors[index % pieColors.length]}
                                                    stroke={pieColors[index % pieColors.length]}
                                                    strokeWidth={2}
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip content={<CustomPieTooltip />} />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-full text-muted-foreground">
                                    {t('dashboard.noData', 'No data available')}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Recent Sales Table */}
                <Card className="shadow-sm border-none">
                    <CardHeader>
                        <CardTitle className="text-lg font-bold">{t('dashboard.recentSales', 'Recent Sales')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-border text-muted-foreground font-medium uppercase text-[11px] tracking-wider">
                                        <th className="pb-3 text-left">{t('dashboard.reference', 'Reference')}</th>
                                        <th className="pb-3 text-left">{t('dashboard.customer', 'Customer')}</th>
                                        <th className="pb-3 text-left">{t('dashboard.warehouse', 'Warehouse')}</th>
                                        <th className="pb-3 text-left">{t('dashboard.status', 'Status')}</th>
                                        <th className="pb-3 text-right">{t('dashboard.grandTotal', 'Grand Total')}</th>
                                        <th className="pb-3 text-right">{t('dashboard.paid', 'Paid')}</th>
                                        <th className="pb-3 text-right">{t('dashboard.due', 'Due')}</th>
                                        <th className="pb-3 text-center">{t('dashboard.paymentStatus', 'Payment Status')}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {stats?.recent_sales.map((sale, idx) => (
                                        <tr key={idx} className="hover:bg-muted/50 transition-colors">
                                            <td className="py-4 font-medium">{sale.reference}</td>
                                            <td className="py-4">{sale.customer}</td>
                                            <td className="py-4">{sale.warehouse}</td>
                                            <td className="py-4">
                                                <Badge variant="outline" className="text-emerald-500 bg-emerald-500/10 border-emerald-500/20 font-medium">
                                                    {sale.status}
                                                </Badge>
                                            </td>
                                            <td className="py-4 text-right font-bold">{formatCurrency(sale.grand_total)}</td>
                                            <td className="py-4 text-right">{formatCurrency(sale.paid_amount)}</td>
                                            <td className="py-4 text-right text-destructive font-semibold">{formatCurrency(sale.due)}</td>
                                            <td className="py-4 text-center">
                                                <Badge
                                                    className={`font-semibold ${sale.payment_status === 'Paid'
                                                        ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                                                        : 'bg-orange-500/10 text-orange-500 border-orange-500/20'
                                                        }`}
                                                    variant="outline"
                                                >
                                                    {sale.payment_status}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
};


