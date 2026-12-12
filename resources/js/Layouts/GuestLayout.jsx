import { GraduationCap } from 'lucide-react';

export default function GuestLayout({ title, description, children }) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#17324D] px-4 py-10">
            <div className="mb-6 flex items-center gap-3 text-white">
                <div className="flex size-10 items-center justify-center rounded-md bg-[#247A73]">
                    <GraduationCap className="size-5" aria-hidden />
                </div>
                <span className="text-lg font-semibold leading-tight">Teacher Assistant</span>
            </div>

            <div className="w-full max-w-sm rounded-lg border border-[#D8E0E8] bg-white p-6 text-[#17324D] shadow-lg sm:p-8">
                <div className="mb-6">
                    <h1 className="text-xl font-semibold text-[#17324D]">{title}</h1>
                    {description && <p className="mt-1 text-sm text-[#607184]">{description}</p>}
                </div>

                {children}
            </div>

            <p className="mt-6 text-xs text-white/50">Personal Teacher Assistant System</p>
        </div>
    );
}