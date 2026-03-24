<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    /**
     * Display the POS sale page.
     */
    public function pos(Request $request): Response
    {
        return Inertia::render('POSSale');
    }
}
