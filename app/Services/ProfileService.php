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
        'name'           => $input['name'],
        'email'          => $input['email'],
        'recovery_email' => $input['recovery_email'] ?? null,
    ]);

    $passwordChanged = ! empty($input['password']);

    if ($passwordChanged) {
        $user->password = $input['password']; // the 'hashed' cast hashes it
    }

    $user->save();

    return [
        'passwordChanged' => $passwordChanged,
        'emailChanged'    => $user->wasChanged('email'),
    ];
}

    /** Permanently delete the login account. */
    public function delete(User $user): void
    {
        Auth::logout();

        $user->delete();
    }
}