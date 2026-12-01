<?php

namespace App\Http\Controllers\Settings\ProfileAndPreferences;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\UpdatePreferencesRequest;
use App\Services\PreferenceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Log;

class PreferencesController extends Controller
{
    public function __construct(private PreferenceService $preferences) {}

    public function update(UpdatePreferencesRequest $request): RedirectResponse {

        $this->preferences->update($request->user(), $request->validated());

        return back()->with('success', 'Preferences saved.');
    }
}