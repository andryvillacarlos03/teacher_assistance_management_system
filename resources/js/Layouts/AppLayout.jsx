import { Link, router, usePage } from '@inertiajs/react';
import {
    BookOpenText, CalendarDays, ChevronDown, ClipboardCheck, FolderOpen,
    GraduationCap, LayoutDashboard, ListChecks, LogOut, Menu, Settings, User, Users,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Toaster, toast } from 'sonner';

import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';

const mainNav = [
    { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Schedule', href: '/schedule', icon: CalendarDays },
    { label: 'Lesson Plans', href: '/lesson-plans', icon: BookOpenText },
    { label: 'Tasks', href: '/tasks', icon: ListChecks },
    { label: 'Materials', href: '/materials', icon: FolderOpen },
    { label: 'Students', href: '/students', icon: Users, disabled: true },
    { label: 'Attendance', href: '/attendance', icon: ClipboardCheck, disabled: true },
    { label: 'Grades', href: '/grades', icon: GraduationCap, disabled: true },
];

const footerNav = [{ label: 'Settings & Backup', href: '/settings', icon: Settings }];

function NavItem({ item, active }) {
    const Icon = item.icon;
    const base =
        'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ' +
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B85C] ';

    if (item.disabled) {
        return (
            <span
                aria-disabled="true"
                title="Coming soon"
                className="flex cursor-not-allowed select-none items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-white/35"
            >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{item.label}</span>
                <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white/50">
                    Soon
                </span>
            </span>
        );
    }

    const state = active
        ? 'bg-[#247A73] text-white'
        : 'text-white/80 hover:bg-white/10 hover:text-white';

    return (
        <Link href={item.href} aria-current={active ? 'page' : undefined} className={base + state}>
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{item.label}</span>
        </Link>
    );
}

function SidebarBody({ isActive }) {
    return (
        <div className="flex h-full flex-col bg-[#17324D] text-white">
            <div className="flex h-14 shrink-0 items-center gap-2 px-4">
                <div className="flex size-8 items-center justify-center rounded-md bg-[#247A73]">
                    <GraduationCap className="size-4" aria-hidden />
                </div>
                <span className="text-sm font-semibold leading-tight">Teacher Assistant</span>
            </div>

            <Separator className="bg-white/10" />

            <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                {mainNav.map((i) => (
                    <NavItem key={i.href} item={i} active={isActive(i.href)} />
                ))}
            </nav>

            <Separator className="bg-white/10" />

            <div className="space-y-1 px-3 py-3">
                {footerNav.map((i) => (
                    <NavItem key={i.href} item={i} active={isActive(i.href)} />
                ))}
            </div>
        </div>
    );
}

function UserMenu({ user, initials }) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef(null);
    const triggerRef = useRef(null);

    useEffect(() => {
        if (!open) return;

        const onPointerDown = (e) => {
            if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
        };
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };

        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    const itemClass =
        'flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm transition-colors ' +
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B85C]';

    return (
        <div ref={rootRef} className="relative">
            <button
                ref={triggerRef}
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={open}
                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-[#17324D] transition-colors hover:bg-[#E8F3F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B85C]"
            >
                <span
                    aria-hidden
                    className="flex size-7 items-center justify-center rounded-full bg-[#E8F3F1] text-xs font-semibold text-[#247A73]"
                >
                    {initials}
                </span>
                <span className="hidden text-sm sm:inline">{user?.name}</span>
                <ChevronDown
                    className={'size-4 text-[#607184] transition-transform ' + (open ? 'rotate-180' : '')}
                    aria-hidden
                />
            </button>

            {open && (
                <div
                    role="menu"
                    className="absolute right-0 top-full z-[60] mt-1 w-56 rounded-lg border border-[#D8E0E8] bg-white p-1 text-[#17324D] shadow-md"
                >
                    <div className="px-2 py-2">
                        <p className="truncate text-sm font-medium">{user?.name}</p>
                        <p className="truncate text-xs text-[#607184]">{user?.email}</p>
                    </div>

                    <div role="separator" className="-mx-1 my-1 h-px bg-[#D8E0E8]" />

                    <Link
                        href="/settings"
                        role="menuitem"
                        onClick={() => setOpen(false)}
                        className={itemClass + ' hover:bg-[#E8F3F1]'}
                    >
                        <User className="size-4" aria-hidden /> Profile
                    </Link>

                    <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                            setOpen(false);
                            router.post('/logout');
                        }}
                        className={itemClass + ' text-[#C65353] hover:bg-[#C65353]/10'}
                    >
                        <LogOut className="size-4" aria-hidden /> Log out
                    </button>
                </div>
            )}
        </div>
    );
}

/** Props: title, description (optional), actions (optional node), children */
export default function AppLayout({ title, description, actions, children }) {
    const { url, props } = usePage();
    const user = props.auth?.user;
    const flash = props.flash;
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (flash?.success) toast.success(flash.success);
        if (flash?.error) toast.error(flash.error);
    }, [flash?.success, flash?.error]);

    useEffect(() => setOpen(false), [url]);

    const path = url.split('?')[0];
    const isActive = (href) => path === href || path.startsWith(href + '/');
    const initials = (user?.name ?? 'T')
        .split(' ')
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();
    const today = new Date().toLocaleDateString(undefined, {
        weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    });

    return (
        <div className="min-h-screen bg-[#F8FAFC] text-[#17324D]">
            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 lg:block">
                <SidebarBody isActive={isActive} />
            </aside>

            {/* Small-window drawer */}
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetContent
                    side="left"
                    className="w-56 border-0 bg-[#17324D] p-0 text-white [&>button]:text-white"
                >
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <SheetDescription className="sr-only">Main navigation menu</SheetDescription>
                    <SidebarBody isActive={isActive} />
                </SheetContent>
            </Sheet>

            <div className="lg:pl-56">
                {/* Top bar */}
                <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-[#D8E0E8] bg-white px-4 sm:px-5">
                    <button
                        type="button"
                        onClick={() => setOpen(true)}
                        aria-label="Open navigation"
                        className="flex size-9 items-center justify-center rounded-md text-[#607184] transition-colors hover:bg-[#E8F3F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6B85C] lg:hidden"
                    >
                        <Menu className="size-5" aria-hidden />
                    </button>

                    <p className="text-sm text-[#607184]">{today}</p>

                    <div className="ml-auto">
                        <UserMenu user={user} initials={initials} />
                    </div>
                </header>

                {/* Page header + content */}
                <main className="w-full px-4 py-4 sm:px-5">
                    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h1 className="text-2xl font-semibold text-[#17324D]">{title}</h1>
                            {description && (
                                <p className="mt-1 max-w-prose text-sm text-[#607184]">{description}</p>
                            )}
                        </div>
                        {actions && <div className="flex items-center gap-2">{actions}</div>}
                    </div>

                    {children}
                </main>
            </div>

            <Toaster richColors position="top-right" />
        </div>
    );
}