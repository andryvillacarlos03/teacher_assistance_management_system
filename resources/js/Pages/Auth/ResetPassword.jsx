import { Head, Link, useForm } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import GuestLayout from '@/layouts/GuestLayout';

const inputClass =
    'border-[#D8E0E8] bg-white text-[#17324D] placeholder:text-[#607184] ' +
    'focus-visible:border-[#247A73] focus-visible:ring-2 focus-visible:ring-[#E6B85C]/60';

export default function ResetPassword({ email = '' }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email,
        code: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/reset-password', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout title="Enter your code" description="If the email belongs to an account, a 6-digit code was sent. It expires in 10 minutes.">
            <Head title="Reset password" />

            <form onSubmit={submit} className="space-y-4" noValidate>
                <div className="space-y-2">
                    <Label htmlFor="email" className="text-[#17324D]">Email</Label>
                    <Input
                        id="email" type="text" autoComplete="email"
                        value={data.email}
                        readOnly
                        tabIndex={-1}
                        className="cursor-not-allowed border-[#D8E0E8] bg-[#F8FAFC] text-[#607184]"
                        aria-readonly="true"
                        aria-invalid={!!errors.email}
                    />
                    {errors.email && <p className="text-sm text-[#C65353]">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="code" className="text-[#17324D]">6-digit code</Label>
                    <Input
                        id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
                        className={inputClass + ' text-center text-lg tracking-[0.5em]'}
                        value={data.code}
                        onChange={(e) => setData('code', e.target.value.replace(/\D/g, '').slice(0, 6))}
                        aria-invalid={!!errors.code}
                    />
                    {errors.code && <p className="text-sm text-[#C65353]">{errors.code}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="password" className="text-[#17324D]">New password</Label>
                    <Input
                        id="password" type="password" autoComplete="new-password"
                        value={data.password} onChange={(e) => setData('password', e.target.value)}
                        aria-invalid={!!errors.password}
                        className={inputClass}
                    />
                    {errors.password && <p className="text-sm text-[#C65353]">{errors.password}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="password_confirmation" className="text-[#17324D]">Confirm new password</Label>
                    <Input
                        id="password_confirmation" type="password" autoComplete="new-password"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        className={inputClass}
                    />
                </div>

                <Button
                    type="submit"
                    disabled={processing}
                    className="w-full bg-[#247A73] text-white hover:bg-[#1d6660] focus-visible:ring-2 focus-visible:ring-[#E6B85C]"
                >
                    {processing && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
                    Reset password
                </Button>

                <p className="text-center text-sm text-[#607184]">
                    <Link href="/forgot-password" className="text-[#247A73] hover:underline">Send a new code</Link>
                    {' · '}
                    <Link href="/login" className="text-[#247A73] hover:underline">Back to log in</Link>
                </p>
            </form>
        </GuestLayout>
    );
}