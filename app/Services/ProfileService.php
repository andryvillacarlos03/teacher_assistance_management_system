<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class ProfileService
{
    /**
     * Update name/email and, when provided, set a new password.
     * Expects validated input from UpdateProfileRequest.
     *
     * @return array{passwordChanged: bool, emailChanged: bool}
     */
    public function update(User $user, array $input): array
    {
        $user->fill([
            'name'  => $input['name'],
            'email' => $input['email'],
        ]);

        $emailChanged = $user->isDirty('email');

        if ($emailChanged) {
            $user->email_verified_at = null;
        }

        $passwordChanged = ! empty($input['password']);

        if ($passwordChanged) {
            $user->password = Hash::make($input['password']);
        }

        $user->save();

        return [
            'passwordChanged' => $passwordChanged,
            'emailChanged'    => $emailChanged,
        ];
    }

    /** Permanently delete the login account. */
    public function delete(User $user): void
    {
        Auth::logout();

        $user->delete();
    }
}