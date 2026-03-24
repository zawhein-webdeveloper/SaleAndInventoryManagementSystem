import { Head } from '@inertiajs/react';
import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import AppLayout from '@/layouts/AppLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BrandColorPicker, FormButton, FormSelect } from '@/components/common';
import { usePermissions } from '@/hooks/usePermissions';
import { Globe, Palette, Bell, DollarSign, Clock } from 'lucide-react';
import settingsService, { AppSettings } from '@/lib/settingsService';
import { toast } from 'sonner';

const CURRENCIES = [
    { code: 'MMK', name: 'Myanmar Kyat', symbol: 'K' },
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
    { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
    { code: 'THB', name: 'Thai Baht', symbol: '฿' },
    { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
    { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp' },
    { code: 'PHP', name: 'Philippine Peso', symbol: '₱' },
    { code: 'VND', name: 'Vietnamese Dong', symbol: '₫' },
    { code: 'KRW', name: 'South Korean Won', symbol: '₩' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
];

export default function Settings() {
    const { t } = useTranslation();
    const { hasPermission, hasRole } = usePermissions();

    const canCustomizeTheme = hasPermission('ui.customize');
    const isAdmin = hasRole('admin');
    const canEditSettings = hasPermission('settings.edit');

    const [settings, setSettings] = useState<AppSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        currency: 'MMK',
        currency_symbol: 'K',
        time_format: '24' as '12' | '24',
    });

    const breadcrumbs = [
        { title: t('navigation.settings') }
    ];

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                setLoading(true);
                const appSettings = await settingsService.getSettings(true);
                setSettings(appSettings);
                setFormData({
                    currency: appSettings.currency,
                    currency_symbol: appSettings.currency_symbol,
                    time_format: appSettings.time_format,
                });
            } catch (error) {
                console.error('Failed to fetch settings:', error);
                toast.error('Failed to load settings');
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, []);

    const handleCurrencyChange = (currencyCode: string) => {
        const selectedCurrency = CURRENCIES.find(c => c.code === currencyCode);
        if (selectedCurrency) {
            setFormData(prev => ({
                ...prev,
                currency: selectedCurrency.code,
                currency_symbol: selectedCurrency.symbol,
            }));
        }
    };

    const handleSaveSettings = async () => {
        if (!canEditSettings) {
            toast.error('You do not have permission to edit settings');
            return;
        }

        try {
            setSaving(true);
            const response = await settingsService.updateSettings(formData);
            if (response.success && response.data) {
                setSettings(response.data);
                toast.success('Settings updated successfully');
                const { initCurrencyCache } = await import('@/lib/utils');
                await initCurrencyCache();
            } else {
                toast.error(response.message || 'Failed to update settings');
            }
        } catch (error: any) {
            console.error('Failed to update settings:', error);
            toast.error(error.message || 'Failed to update settings');
        } finally {
            setSaving(false);
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={t('navigation.settings')} />

            <div className="space-y-6">
                {/* Page Header */}
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">{t('navigation.settings')}</h1>
                    <p className="text-muted-foreground mt-1">
                        {t('settings.description', 'Manage your system settings and preferences')}
                    </p>
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                    {/* Theme Customization - Only for Admin */}
                    {isAdmin && canCustomizeTheme && (
                        <Card>
                            <CardHeader>
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                                        <Palette className="size-5 text-primary" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg">{t('navigation.theme')}</CardTitle>
                                        <CardDescription>
                                            {t('settings.theme_description', 'Customize the theme accent color')}
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <BrandColorPicker />
                            </CardContent>
                        </Card>
                    )}

                    {/* Currency Settings - Only for Admin */}
                    {isAdmin && canEditSettings && (
                        <Card>
                            <CardHeader>
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                                        <DollarSign className="size-5 text-green-500" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg">{t('settings.currency', 'Currency')}</CardTitle>
                                        <CardDescription>
                                            {t('settings.currency_description', 'Set the default currency for the application')}
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {loading ? (
                                    <p className="text-sm text-muted-foreground">Loading...</p>
                                ) : (
                                    <>
                                        <FormSelect
                                            label={t('settings.currency', 'Currency')}
                                            value={formData.currency}
                                            onValueChange={handleCurrencyChange}
                                            options={CURRENCIES.map(currency => ({
                                                value: currency.code,
                                                label: `${currency.code} - ${currency.name} (${currency.symbol})`,
                                            }))}
                                        />
                                        {settings && (
                                            <p className="text-xs text-muted-foreground">
                                                {t('settings.current_currency', 'Current currency')}: {settings.currency} ({settings.currency_symbol})
                                            </p>
                                        )}
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {/* Time Format Settings - Only for Admin */}
                    {isAdmin && canEditSettings && (
                        <Card>
                            <CardHeader>
                                <div className="flex items-center gap-3">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
                                        <Clock className="size-5 text-purple-500" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-lg">{t('settings.timeFormat', 'Time Format')}</CardTitle>
                                        <CardDescription>
                                            {t('settings.timeFormat_description', 'Choose between 12-hour or 24-hour time format')}
                                        </CardDescription>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {loading ? (
                                    <p className="text-sm text-muted-foreground">Loading...</p>
                                ) : (
                                    <>
                                        <FormSelect
                                            label={t('settings.timeFormat', 'Time Format')}
                                            value={formData.time_format}
                                            onValueChange={(value) => setFormData(prev => ({ ...prev, time_format: value as '12' | '24' }))}
                                            options={[
                                                { value: '24', label: t('settings.timeFormat24', '24-hour format (14:30:00)') },
                                                { value: '12', label: t('settings.timeFormat12', '12-hour format (2:30:00 PM)') },
                                            ]}
                                        />
                                        {settings && (
                                            <p className="text-xs text-muted-foreground">
                                                {t('settings.current_timeFormat', 'Current format')}: {settings.time_format === '24' ? t('settings.timeFormat24', '24-hour format') : t('settings.timeFormat12', '12-hour format')}
                                            </p>
                                        )}
                                        <div className="pt-2">
                                            <FormButton
                                                onClick={handleSaveSettings}
                                                isLoading={saving}
                                                disabled={saving}
                                            >
                                                {t('common.save', 'Save Settings')}
                                            </FormButton>
                                        </div>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {/* Language Settings */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                                    <Globe className="size-5 text-blue-500" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">{t('settings.language', 'Language')}</CardTitle>
                                    <CardDescription>
                                        {t('settings.language_description', 'Change your preferred language')}
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                {t('settings.coming_soon', 'Coming soon...')}
                            </p>
                        </CardContent>
                    </Card>

                    {/* Notification Settings */}
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10">
                                    <Bell className="size-5 text-amber-500" />
                                </div>
                                <div>
                                    <CardTitle className="text-lg">{t('settings.notifications', 'Notifications')}</CardTitle>
                                    <CardDescription>
                                        {t('settings.notifications_description', 'Manage notification preferences')}
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">
                                {t('settings.coming_soon', 'Coming soon...')}
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}

