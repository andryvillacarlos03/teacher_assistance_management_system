import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Info, Loader2, WifiOff } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import GuestLayout from '@/layouts/GuestLayout';

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

const inputClass =
    'border-[#D8E0E8] bg-white text-[#17324D] placeholder:text-[#607184] ' +
    'focus-visible:border-[#247A73] focus-visible:ring-2 focus-visible:ring-[#E6B85C]/60';

export default function ForgotPassword() {
    const { data, setData, post, processing, errors, setError, clearErrors } = useForm({ email: '' });
    const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);

    // Track the connection so the teacher knows before she tries.
    useEffect(() => {
        const up = () => setOnline(true);
        const down = () => setOnline(false);
        window.addEventListener('online', up);
        window.addEventListener('offline', down);
        return () => {
            window.removeEventListener('online', up);
            window.removeEventListener('offline', down);
        };
    }, []);

    const submit = (e) => {
        e.preventDefault();
        const email = data.email.trim();

        if (!email) { setError('email', 'Enter your recovery email.'); return; }
        if (!isEmail(email)) { setError('email', 'Enter a valid email address, like name@example.com.'); return; }

        clearErrors();
        post('/forgot-password', { transform: (d) => ({ ...d, email }) });
    };

    return (
        <GuestLayout
            title="Forgot your password?"
            description="Enter your recovery email. We'll send a 6-digit code to reset your password."
        >
            <Head title="Forgot password" />

            <form onSubmit={submit} className="space-y-4" noValidate>
                {online ? (
                    <div className="flex items-start gap-2 rounded-md border border-[#D8E0E8] bg-[#E8F3F1] px-3 py-2 text-sm text-[#1B5F59]">
                        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                        <p>You need an internet connection to receive the code.</p>
                    </div>
                ) : (
                    <div role="alert" className="flex items-start gap-2 rounded-md border border-[#E6B85C] bg-[#FBF1DB] px-3 py-2 text-sm text-[#6F4B0E]">
                        <WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden />
                        <p>You're offline. Connect to the internet, then try again.</p>
                    </div>
                )}

                <div className="space-y-2">
                    <Label htmlFor="email" className="text-[#17324D]">Recovery email</Label>
                    <Input
                        id="email" type="email" inputMode="email" autoComplete="email"
                        autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus
                        placeholder="name@example.com"
                        value={data.email}
                        onChange={(e) => { setData('email', e.target.value); if (errors.email) clearErrors('email'); }}
                        aria-invalid={!!errors.email}
                        aria-describedby="email-hint"
                        className={inputClass}
                    />
                    {errors.email ? (
                        <p className="text-sm text-[#C65353]" role="alert">{errors.email}</p>
                    ) : (
                        <p id="email-hint" className="text-xs text-[#607184]">
                            This is the email you saved under Settings → Profile. Not your sign-in name.
                        </p>
                    )}
                </div>

                <Button
                    type="submit"
                    disabled={processing || !online}
                    className="w-full bg-[#247A73] text-white hover:bg-[#1d6660] focus-visible:ring-2 focus-visible:ring-[#E6B85C]"
                >
                    {processing && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
                    {processing ? 'Sending code…' : 'Send code'}
                </Button>

                <p className="text-center text-sm">
                    <Link href="/login" className="inline-flex items-center gap-1 text-[#247A73] hover:underline">
                        <ArrowLeft className="size-3.5" aria-hidden />Back to log in
                    </Link>
                </p>
            </form>
        </GuestLayout>
    );
}