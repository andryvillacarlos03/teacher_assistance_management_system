<?php

namespace App\Http\Controllers\Settings\ProfileAndPreferences;

use App\Http\Controllers\Controller;
use App\Http\Requests\Settings\UpdateProfileRequest;
use App\Services\ProfileService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Redirect;

class ProfileController extends Controller {

    public function __construct(private ProfileService $profile) {}

    /**
     * Update profile details and, optionally, the password in one request.
     */
    public function update(UpdateProfileRequest $request): RedirectResponse {
        
        $result = $this->profile->update($request->user(), $request->validated());

        $message = $result['passwordChanged']
            ? 'Profile and password updated.'
            : 'Profile updated.';

        return Redirect::route('settings.index')->with('success', $message);
    }

    /**
     * Delete the user's account.
     */
    public function destroy(Request $request): RedirectResponse {

        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        $this->profile->delete($user);

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }
}