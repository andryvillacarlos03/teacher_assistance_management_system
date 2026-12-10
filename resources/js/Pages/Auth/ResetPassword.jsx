import { Head, Link, useForm } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import GuestLayout from '@/layouts/GuestLayout';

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
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email" type="text" autoComplete="email"
                        value={data.email}
                        readOnly
                        tabIndex={-1}
                        className="cursor-not-allowed bg-muted text-muted-foreground"
                        aria-readonly="true"
                        aria-invalid={!!errors.email}
                    />
                    {errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="code">6-digit code</Label>
                    <Input
                        id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
                        className="tracking-[0.5em] text-center text-lg"
                        value={data.code}
                        onChange={(e) => setData('code', e.target.value.replace(/\D/g, '').slice(0, 6))}
                        aria-invalid={!!errors.code}
                    />
                    {errors.code && <p className="text-sm text-destructive">{errors.code}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="password">New password</Label>
                    <Input
                        id="password" type="password" autoComplete="new-password"
                        value={data.password} onChange={(e) => setData('password', e.target.value)}
                        aria-invalid={!!errors.password}
                    />
                    {errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="password_confirmation">Confirm new password</Label>
                    <Input
                        id="password_confirmation" type="password" autoComplete="new-password"
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                    />
                </div>

                <Button type="submit" className="w-full" disabled={processing}>
                    {processing && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
                    Reset password
                </Button>

                <p className="text-center text-sm">
                    <Link href="/forgot-password" className="text-primary hover:underline">Send a new code</Link>
                    {' · '}
                    <Link href="/login" className="text-primary hover:underline">Back to log in</Link>
                </p>
            </form>
        </GuestLayout>
    );
}