<?php

namespace App\Http\Controllers\Api;

use Carbon\Carbon;
use App\Models\User;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Validation\ValidationException;
use Illuminate\Http\Exceptions\ThrottleRequestsException;

class AuthController extends Controller
{
    /**
     * Handle user login and return JWT token
     *
     * @param LoginRequest $request
     * @return \Illuminate\Http\JsonResponse
     * @throws ValidationException
     */
    public function login(LoginRequest $request)
    {
        try {
            $credentials = $request->only('email', 'password');
            $user = User::where('email', $credentials['email'])->first();
            if (!$user) {
                throw ValidationException::withMessages([
                    'email' => ['The provided credentials are incorrect.'],
                ]);
            } else if ($user && !Hash::check($credentials['password'], $user->password)) {
                throw ValidationException::withMessages([
                    'password' => ['Password is incorrect.'],
                ]);
            } else if ($user && !$user->is_active) {
                throw ValidationException::withMessages([
                    'email' => ['The user account is Deactivated. Please contact administrator.'],
                ]);
            }
            if (!Auth::attempt($credentials, $request->boolean('remember'))) {
                throw ValidationException::withMessages([
                    'email' => ['The provided credentials are incorrect.'],
                ]);
            }
            $user = Auth::user();
            if ($request->hasSession()) {
                $request->session()->regenerate();
            }
            $tokenResult = $user->createToken('Personal Access Token');
            $token = $tokenResult->plainTextToken;
            $expirationMinutes = (int) (config('sanctum.expiration') ?? 120);
            $expiresAt = $tokenResult->token->expires_at ??
                Carbon::now()->addMinutes($expirationMinutes);
            $userWarehouses = $user->warehouses()->select('warehouses.id', 'warehouses.name')->get();

            return response()->json([
                'success' => true,
                'message' => 'Login successful',
                'data' => [
                    'access_token' => $token,
                    'token_type' => 'Bearer',
                    'expires_at' => Carbon::parse($expiresAt)->toDateTimeString(),
                    'user' => [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'language' => $user->language ?? 'en',
                        'brand_color' => $user->brand_color,
                        'default_warehouse_id' => $user->default_warehouse_id,
                        'warehouses' => $userWarehouses,
                        'roles' => $user->roles?->pluck('name') ?? [],
                    ],
                ],
            ], 200);
        } catch (ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Authentication failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (ThrottleRequestsException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Too many login attempts. Please try again later.',
                'errors' => ['email' => ['Too many attempts']],
            ], 429);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'An error occurred during login',
                'errors' => ['general' => [$e->getMessage()]],
            ], 500);
        }
    }

    public function user(Request $request)
    {
        try {
            $user = $request->user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthorized',
                ], 401);
            }
            $userWarehouses = $user->warehouses()->select('warehouses.id', 'warehouses.name')->get();
            return response()->json([
                'success' => true,
                'data' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'language' => $user->language ?? 'en',
                    'roles' => $user->roles?->pluck('name') ?? [],
                    'permissions' => $user->getAllPermissions()?->pluck('name') ?? [],
                    'brand_color' => $user->brand_color,
                    'default_warehouse_id' => $user->default_warehouse_id,
                    'warehouses' => $userWarehouses,
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error fetching user data',
            ], 500);
        }
    }

    public function logout(Request $request)
    {
        try {
            $user = $request->user();

            if ($user) {
                $token = $user->currentAccessToken();
                if ($token && method_exists($token, 'delete')) {
                    $token->delete();
                }
            }
            Auth::guard('web')->logout();
            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }
            return response()->json([
                'success' => true,
                'message' => 'Logged out successfully',
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error during logout: ' . $e->getMessage(),
            ], 500);
        }
    }
    public function refresh(Request $request)
    {
        try {
            $user = $request->user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthorized',
                ], 401);
            }

            $request->user()->currentAccessToken()->delete();

            $tokenResult = $user->createToken('Personal Access Token');
            $token = $tokenResult->plainTextToken;
            $expiresAt = $tokenResult->token->expires_at ??
                Carbon::now()->addHours(24);

            return response()->json([
                'success' => true,
                'message' => 'Token refreshed successfully',
                'data' => [
                    'access_token' => $token,
                    'token_type' => 'Bearer',
                    'expires_at' => Carbon::parse($expiresAt)->toDateTimeString(),
                ],
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error refreshing token',
            ], 500);
        }
    }
}
