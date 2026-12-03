<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Mail\PasswordResetCodeMail;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetCodeController extends Controller
{
    private const CODE_TTL_MINUTES = 10;
    private const MAX_ATTEMPTS = 5;

    public function create(): Response
    {
        return Inertia::render('Auth/ForgotPassword');
    }

    public function store(Request $request): RedirectResponse
    {
        $request->validate(['email' => ['required', 'string']]);

        $email = Str::lower(trim($request->string('email')));

        // Limit how often codes can be requested (3 per 10 minutes).
        $key = 'reset-code:'.$email.'|'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 3)) {
            $minutes = ceil(RateLimiter::availableIn($key) / 60);
            throw ValidationException::withMessages([
                'email' => "Too many requests. Try again in {$minutes} minute(s).",
            ]);
        }
        RateLimiter::hit($key, 600);

        // Look up by the saved recovery email, not users.email.
        $user = User::whereRaw('lower(recovery_email) = ?', [$email])->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => 'That email is not saved on the account.',
            ]);
        }

        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        DB::table('password_reset_codes')->updateOrInsert(
            ['email' => $email],
            [
                'code_hash' => Hash::make($code),
                'attempts' => 0,
                'expires_at' => now()->addMinutes(self::CODE_TTL_MINUTES),
                'created_at' => now(),
                'updated_at' => now(),
            ],
        );

        try {
            Mail::to($user->recovery_email)->send(new PasswordResetCodeMail($code));
        } catch (\Throwable $e) {
            report($e);
            DB::table('password_reset_codes')->where('email', $email)->delete();

            throw ValidationException::withMessages([
                'email' => 'The email could not be sent. Check your internet connection and mail settings.',
            ]);
        }

        return redirect()->route('password.reset', ['email' => $email]);
    }

    public function edit(Request $request): Response
    {
        return Inertia::render('Auth/ResetPassword', [
            'email' => (string) $request->query('email', ''),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $request->validate([
            'email' => ['required', 'string'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        $email = Str::lower(trim($request->string('email')));
        $invalid = fn () => ValidationException::withMessages([
            'code' => 'The code is invalid or has expired. Request a new one.',
        ]);

        $row = DB::table('password_reset_codes')->where('email', $email)->first();

        if (! $row
            || Carbon::parse($row->expires_at)->isPast()
            || $row->attempts >= self::MAX_ATTEMPTS) {
            DB::table('password_reset_codes')->where('email', $email)->delete();
            throw $invalid();
        }

        if (! Hash::check($request->string('code'), $row->code_hash)) {
            DB::table('password_reset_codes')->where('email', $email)->increment('attempts');
            throw $invalid();
        }

        $user = User::whereRaw('lower(recovery_email) = ?', [$email])->first();
        if (! $user) {
            throw $invalid();
        }

        $user->forceFill([
            'password' => Hash::make($request->string('password')),
            'remember_token' => Str::random(60),
        ])->save();

        DB::table('password_reset_codes')->where('email', $email)->delete();

        return redirect()->route('login')->with('status', 'Password updated. You can log in now.');
    }
}