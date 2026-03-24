<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class LanguageController extends Controller
{
    public function store(Request $request)
    {
        $request->validate([
            'language' => 'required|string|in:en,my',
        ]);

        if (Auth::check()) {
            $user = Auth::user();
            $user->language = $request->language;
            $user->save();
        }

        // Also set in session
        session(['locale' => $request->language]);

        return response()->json([
            'success' => true,
            'message' => 'Language preference saved',
        ]);
    }
}

