<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SmsSetting;
use App\Models\SmsLog;
use App\Models\User;
use App\Services\SmsService;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Validator;

class SmsController extends Controller
{
    protected SmsService $smsService;

    public function __construct(SmsService $smsService)
    {
        $this->smsService = $smsService;
    }

    /**
     * Get SMS settings
     */
    public function getSettings(Request $request): JsonResponse
    {
        if (!$request->user()->can('settings.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view settings.',
            ], 403);
        }

        $settings = SmsSetting::getSettings();

        return response()->json([
            'success' => true,
            'data' => $settings,
        ]);
    }

    /**
     * Update SMS settings
     */
    public function updateSettings(Request $request): JsonResponse
    {
        if (!$request->user()->can('settings.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to edit settings.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'is_enabled' => 'sometimes|boolean',
            'default_provider' => 'sometimes|string|in:twilio,nexmo,vonage,messagebird,custom',
            'default_country_code' => 'sometimes|string',
            'notify_low_stock' => 'sometimes|boolean',
            'notify_sales' => 'sometimes|boolean',
            'notify_purchases' => 'sometimes|boolean',
            'notify_expenses' => 'sometimes|boolean',
            'notify_payments' => 'sometimes|boolean',
            'admin_phones' => 'sometimes|array',
            'admin_phones.*' => 'string',
            'manager_phones' => 'sometimes|array',
            'manager_phones.*' => 'string',
            'low_stock_threshold' => 'sometimes|integer|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $settings = SmsSetting::getSettings();
        $settings->update($request->only([
            'is_enabled',
            'default_provider',
            'default_country_code',
            'notify_low_stock',
            'notify_sales',
            'notify_purchases',
            'notify_expenses',
            'notify_payments',
            'admin_phones',
            'manager_phones',
            'low_stock_threshold',
        ]));

        return response()->json([
            'success' => true,
            'message' => 'SMS settings updated successfully',
            'data' => $settings,
        ]);
    }

    /**
     * Send test SMS
     */
    public function sendTest(Request $request): JsonResponse
    {
        if (!$request->user()->can('settings.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to send test SMS.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'phone' => 'required|string',
            'message' => 'sometimes|string|max:160',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $message = $request->input('message', 'This is a test SMS from your inventory management system.');
        $phone = $request->input('phone');

        $result = $this->smsService->send($phone, $message);

        if ($result) {
            return response()->json([
                'success' => true,
                'message' => 'Test SMS sent successfully',
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => 'Failed to send test SMS. Please check your SMS provider configuration.',
        ], 500);
    }

    /**
     * Get SMS logs
     */
    public function getLogs(Request $request): JsonResponse
    {
        if (!$request->user()->can('settings.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view SMS logs.',
            ], 403);
        }

        $perPage = $request->input('per_page', 15);
        $status = $request->input('status');
        $eventType = $request->input('event_type');

        $query = SmsLog::query()
            ->orderBy('created_at', 'desc');

        if ($status) {
            $query->where('status', $status);
        }

        if ($eventType) {
            $query->where('event_type', $eventType);
        }

        $logs = $query->paginate($perPage);

        return response()->json([
            'success' => true,
            'data' => $logs,
        ]);
    }

    /**
     * Get SMS statistics
     */
    public function getStats(Request $request): JsonResponse
    {
        if (!$request->user()->can('settings.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view SMS statistics.',
            ], 403);
        }

        $stats = [
            'total' => SmsLog::count(),
            'sent' => SmsLog::where('status', 'sent')->count(),
            'failed' => SmsLog::where('status', 'failed')->count(),
            'pending' => SmsLog::where('status', 'pending')->count(),
            'today' => SmsLog::whereDate('created_at', today())->count(),
            'this_week' => SmsLog::whereBetween('created_at', [now()->startOfWeek(), now()->endOfWeek()])->count(),
            'this_month' => SmsLog::whereMonth('created_at', now()->month)
                ->whereYear('created_at', now()->year)
                ->count(),
        ];

        return response()->json([
            'success' => true,
            'data' => $stats,
        ]);
    }

    /**
     * Get SMS balance (if supported by provider)
     */
    public function getBalance(Request $request): JsonResponse
    {
        if (!$request->user()->can('settings.view')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to view SMS balance.',
            ], 403);
        }

        $balance = $this->smsService->getBalance();

        if ($balance === null) {
            return response()->json([
                'success' => false,
                'message' => 'Balance information not available for this provider.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $balance,
        ]);
    }
}
