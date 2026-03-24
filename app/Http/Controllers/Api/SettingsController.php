<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AppSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class SettingsController extends Controller
{
    /**
     * Get application settings
     */
    public function index(): JsonResponse
    {
        $settings = AppSetting::getSettings();

        return response()->json([
            'success' => true,
            'data' => $settings,
        ]);
    }

    /**
     * Update application settings
     */
    public function update(Request $request): JsonResponse
    {
        if (!$request->user()->can('settings.edit')) {
            return response()->json([
                'success' => false,
                'message' => 'Unauthorized. You do not have permission to edit settings.',
            ], 403);
        }

        $validator = Validator::make($request->all(), [
            'currency' => 'sometimes|string|size:3',
            'currency_symbol' => 'sometimes|string|max:10',
            'date_format' => 'sometimes|string|max:20',
            'time_format' => 'sometimes|string|in:12,24',
            'timezone' => 'sometimes|string|max:50',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $validator->errors(),
            ], 422);
        }

        $settings = AppSetting::getSettings();
        $settings->updateSettings($request->only([
            'currency',
            'currency_symbol',
            'date_format',
            'time_format',
            'timezone',
        ]));

        return response()->json([
            'success' => true,
            'message' => 'Settings updated successfully',
            'data' => AppSetting::getSettings(),
        ]);
    }
}
