# SMS Notification System - Setup Guide

## 📱 Overview

The SMS notification system provides real-time alerts for important inventory events including:
- Low stock alerts
- New sale notifications
- New purchase notifications
- Custom event notifications

## 🚀 Quick Start

### 1. Run Migrations

```bash
php artisan migrate
```

### 2. Configure SMS Provider

Add your SMS provider credentials to `.env`:

#### Twilio (Recommended)
```env
SMS_DEFAULT_PROVIDER=twilio
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_FROM=+1234567890
```

#### Nexmo/Vonage
```env
SMS_DEFAULT_PROVIDER=vonage
VONAGE_API_KEY=your_api_key
VONAGE_API_SECRET=your_api_secret
VONAGE_FROM=YourBrandName
```

#### MessageBird
```env
SMS_DEFAULT_PROVIDER=messagebird
MESSAGEBIRD_API_KEY=your_api_key
MESSAGEBIRD_FROM=YourBrandName
```

#### Custom API
```env
SMS_DEFAULT_PROVIDER=custom
SMS_CUSTOM_URL=https://your-api.com/send-sms
SMS_CUSTOM_METHOD=POST
SMS_CUSTOM_TOKEN=your_api_token
```

### 3. Configure Default Country Code

```env
SMS_DEFAULT_COUNTRY_CODE=+1
```

### 4. Register SMS Channel

The SMS channel is automatically registered in `AppServiceProvider`. If you need to register manually:

```php
// In app/Providers/AppServiceProvider.php
use App\Notifications\Channels\SmsChannel;
use App\Services\SmsService;

public function register(): void
{
    $this->app->make('Illuminate\Notifications\ChannelManager')
        ->extend('sms', function ($app) {
            return new SmsChannel($app->make(SmsService::class));
        });
}
```

## 📋 API Endpoints

### Get SMS Settings
```
GET /api/sms/settings
```

### Update SMS Settings
```
PUT /api/sms/settings
Body: {
  "is_enabled": true,
  "default_provider": "twilio",
  "notify_low_stock": true,
  "notify_sales": true,
  "notify_purchases": false,
  "admin_phones": ["+1234567890", "+0987654321"],
  "manager_phones": ["+1122334455"],
  "low_stock_threshold": 10
}
```

### Send Test SMS
```
POST /api/sms/test
Body: {
  "phone": "+1234567890",
  "message": "Test message"
}
```

### Get SMS Logs
```
GET /api/sms/logs?per_page=15&status=sent&event_type=low_stock
```

### Get SMS Statistics
```
GET /api/sms/stats
```

### Get SMS Balance
```
GET /api/sms/balance
```

## 🔔 Automatic Notifications

### Low Stock Alerts

Low stock alerts are automatically sent when:
- Product stock falls below the alert quantity
- SMS notifications are enabled
- Low stock notifications are enabled in settings

To manually check for low stock:
```bash
php artisan sms:check-low-stock
```

### Sale Notifications

Sale notifications are automatically sent when:
- A new sale is created
- SMS notifications are enabled
- Sale notifications are enabled in settings

### Purchase Notifications

Purchase notifications are automatically sent when:
- A new purchase is created
- SMS notifications are enabled
- Purchase notifications are enabled in settings

## 📝 Usage Examples

### Send SMS Programmatically

```php
use App\Services\SmsService;

$smsService = app(SmsService::class);

// Simple send
$smsService->send('+1234567890', 'Hello from inventory system!');

// Send with event tracking
$smsService->sendWithEvent(
    '+1234567890',
    'Low stock alert',
    'low_stock',
    $productId,
    Product::class
);

// Bulk send
$recipients = ['+1234567890', '+0987654321'];
$results = $smsService->sendBulk($recipients, 'Bulk message');
```

### Using Notifications

```php
use App\Notifications\LowStockSmsNotification;
use App\Models\Product;

$product = Product::find(1);
$notification = new LowStockSmsNotification($product, 5.0, $warehouseId);

// Send to configured recipients
$settings = \App\Models\SmsSetting::getSettings();
foreach ($settings->getAllRecipients() as $phone) {
    // Create a simple notifiable object
    $notifiable = (object)['phone' => $phone];
    $notification->send($notifiable);
}
```

## 🎨 Frontend Integration

### SMS Settings Component

Create a React component for SMS settings:

```tsx
import { useState, useEffect } from 'react';
import api from '@/lib/axios';

interface SmsSettings {
  is_enabled: boolean;
  default_provider: string;
  notify_low_stock: boolean;
  notify_sales: boolean;
  notify_purchases: boolean;
  admin_phones: string[];
  manager_phones: string[];
  low_stock_threshold: number;
}

export function SmsSettings() {
  const [settings, setSettings] = useState<SmsSettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await api.get('/sms/settings');
      setSettings(response.data.data);
    } catch (error) {
      console.error('Failed to load SMS settings', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSettings = async (data: Partial<SmsSettings>) => {
    try {
      const response = await api.put('/sms/settings', data);
      setSettings(response.data.data);
      // Show success message
    } catch (error) {
      console.error('Failed to update SMS settings', error);
      // Show error message
    }
  };

  const sendTestSms = async (phone: string) => {
    try {
      await api.post('/sms/test', { phone });
      // Show success message
    } catch (error) {
      console.error('Failed to send test SMS', error);
      // Show error message
    }
  };

  // Render form...
}
```

## 🔧 Scheduled Tasks

Add to `app/Console/Kernel.php` or use Laravel's task scheduler:

```php
// In app/Console/Kernel.php or routes/console.php
use Illuminate\Support\Facades\Schedule;

Schedule::command('sms:check-low-stock')
    ->hourly()
    ->withoutOverlapping();
```

## 📊 Monitoring

### View SMS Logs

Access SMS logs via API or create a frontend component:

```tsx
const [logs, setLogs] = useState([]);

const loadLogs = async () => {
  const response = await api.get('/sms/logs', {
    params: { per_page: 20, status: 'sent' }
  });
  setLogs(response.data.data.data);
};
```

### View Statistics

```tsx
const [stats, setStats] = useState(null);

const loadStats = async () => {
  const response = await api.get('/sms/stats');
  setStats(response.data.data);
};
```

## 🛡️ Security

- All SMS endpoints require authentication
- Settings endpoints require `settings.view` and `settings.edit` permissions
- Phone numbers are validated before sending
- SMS logs are stored for audit purposes

## 🐛 Troubleshooting

### SMS Not Sending

1. Check SMS settings are enabled
2. Verify provider credentials in `.env`
3. Check SMS logs for error messages
4. Verify phone number format (must include country code)
5. Check provider balance/credits

### Invalid Phone Number

Phone numbers must be in international format:
- ✅ `+1234567890`
- ❌ `1234567890`
- ❌ `(123) 456-7890`

### Provider Errors

Check Laravel logs:
```bash
tail -f storage/logs/laravel.log
```

## 📚 Additional Resources

- [Twilio Documentation](https://www.twilio.com/docs)
- [Vonage Documentation](https://developer.vonage.com/)
- [MessageBird Documentation](https://developers.messagebird.com/)

---

**Note**: Make sure to test SMS functionality in a development environment before enabling in production. SMS services typically charge per message sent.

