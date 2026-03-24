<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class TranslationController extends Controller
{
    public function index($locale)
    {
        $translations = [];
        
        // Load translations from storage or database
        // For now, return empty array - you can add database translations later
        $path = storage_path("app/translations/{$locale}.json");
        
        if (File::exists($path)) {
            $translations = json_decode(File::get($path), true) ?? [];
        }
        
        return response()->json($translations);
    }
}

