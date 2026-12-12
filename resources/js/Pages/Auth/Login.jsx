import { Head, Link, useForm } from '@inertiajs/react';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import GuestLayout from '@/layouts/GuestLayout';

const inputClass =
    'border-[#D8E0E8] bg-white text-[#17324D] placeholder:text-[#607184] ' +
    'focus-visible:border-[#247A73] focus-visible:ring-2 focus-visible:ring-[#E6B85C]/60';

export default function Login({ status = null }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: true,
    });

    const submit = (e) => {
        e.preventDefault();
        post('/login', { onFinish: () => reset('password') });
    };

    return (
        <GuestLayout title="Welcome back" description="Sign in to open your teaching workspace.">
            <Head title="Log in" />

            {status && (
                <div role="status" className="mb-4 rounded-md bg-[#E8F3F1] px-3 py-2 text-sm text-[#2E8B65]">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4" noValidate>
                <div className="space-y-2">
                    <Label htmlFor="email" className="text-[#17324D]">User Name</Label>
                    <Input
                        id="email" type="text" autoComplete="username" autoFocus
                        value={data.email} onChange={(e) => setData('email', e.target.value)}
                        aria-invalid={!!errors.email}
                        className={inputClass}
                    />
                    {errors.email && <p className="text-sm text-[#C65353]">{errors.email}</p>}
                </div>

                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-[#17324D]">Password</Label>
                        <Link href="/forgot-password" className="text-sm text-[#247A73] hover:underline">
                            Forgot password?
                        </Link>
                    </div>
                    <Input
                        id="password" type="password" autoComplete="current-password"
                        value={data.password} onChange={(e) => setData('password', e.target.value)}
                        aria-invalid={!!errors.password}
                        className={inputClass}
                    />
                    {errors.password && <p className="text-sm text-[#C65353]">{errors.password}</p>}
                </div>

                <div className="flex items-center gap-2">
                    <Checkbox
                        id="remember"
                        checked={data.remember}
                        onCheckedChange={(v) => setData('remember', !!v)}
                        className="border-[#D8E0E8] data-[state=checked]:border-[#247A73] data-[state=checked]:bg-[#247A73]"
                    />
                    <Label htmlFor="remember" className="font-normal text-[#607184]">Keep me signed in</Label>
                </div>

                <Button
                    type="submit"
                    disabled={processing}
                    className="w-full bg-[#247A73] text-white hover:bg-[#1d6660] focus-visible:ring-2 focus-visible:ring-[#E6B85C]"
                >
                    {processing && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
                    Log in
                </Button>
            </form>
        </GuestLayout>
    );
}