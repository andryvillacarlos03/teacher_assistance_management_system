<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Services\DashboardService;
use App\Services\PreferenceService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private DashboardService $dashboard,
        private PreferenceService $preferences,
    ) {}

    public function index(Request $request): Response
    {
        return Inertia::render('Dashboard', [
            'dashboard'   => $this->dashboard->summary(),
            'preferences' => $this->preferences->get($request->user()),
        ]);
    }
}