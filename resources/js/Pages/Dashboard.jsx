import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle, ArrowRight, ClipboardCheck, ClipboardList,
    FilePlus2, FileText, FolderOpen, GraduationCap, Library,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AppLayout from '@/layouts/AppLayout';

/* Theme: Navy #17324D | Teal #247A73 | Mint #E8F3F1 | Border #D8E0E8 | Gray #607184
          Warm #E6B85C | Success #2E8B65 | Warning #C58A2B | Danger #C65353 */

/* ---------- helpers ---------- */

const DAY_MS = 86400000;
const SOON_DAYS = 3;

const parseISO = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const startOfToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const formatDate = (iso) => (iso ? parseISO(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '');
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

/** Formats "HH:MM" using the user's time-format preference. */
const makeFormatTime = (timeFormat) => (t) => {
    const [h, m] = t.split(':').map(Number);
    if (timeFormat === '24h') return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

/** Describes a due date and how urgent it is. */
function dueInfo(iso, status) {
    if (status === 'Completed') return { label: 'Done', tone: 'normal' };
    if (!iso) return { label: 'No due date', tone: 'normal' };

    const days = Math.round((parseISO(iso) - startOfToday()) / DAY_MS);
    if (days < 0) return { label: `Overdue by ${-days} day${days === -1 ? '' : 's'}`, tone: 'overdue' };
    if (days === 0) return { label: 'Due today', tone: 'soon' };
    if (days === 1) return { label: 'Due tomorrow', tone: 'soon' };
    return { label: `Due ${formatDate(iso)}`, tone: days <= SOON_DAYS ? 'soon' : 'normal' };
}

const dueColors = { overdue: '#A63F3F', soon: '#8A5F12', normal: '#607184' };

/* ---------- small building blocks ---------- */

function Panel({ title, description, href, linkLabel = 'View all', children, className = '' }) {
    return (
        <Card className={`border-[#D8E0E8] bg-white shadow-sm ${className}`}>
            <CardHeader className="flex-row items-start justify-between gap-2 space-y-0 pb-3">
                <div className="space-y-1">
                    <CardTitle className="text-base font-semibold text-[#17324D]">{title}</CardTitle>
                    {description && (
                        <CardDescription className="text-sm text-[#607184]">{description}</CardDescription>
                    )}
                </div>
                {href && (
                    <Link
                        href={href}
                        className="inline-flex shrink-0 items-center gap-1 rounded text-sm font-medium text-[#247A73] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]"
                    >
                        {linkLabel} <ArrowRight className="size-3.5" aria-hidden />
                    </Link>
                )}
            </CardHeader>
            <CardContent>{children}</CardContent>
        </Card>
    );
}

function EmptyState({ children }) {
    return <p className="py-6 text-center text-sm text-[#607184]">{children}</p>;
}

const statusStyles = {
    Pending:       { bg: '#EEF2F6', fg: '#4A5B6E', dot: '#607184' },
    'In Progress': { bg: '#E8F3F1', fg: '#1B5F59', dot: '#247A73' },
    Completed:     { bg: '#E3F3EA', fg: '#1F6B4B', dot: '#2E8B65' },
    Overdue:       { bg: '#F9E6E6', fg: '#A63F3F', dot: '#C65353' },
    Draft:         { bg: '#EEF2F6', fg: '#4A5B6E', dot: '#607184' },
};

function StatusBadge({ status }) {
    const s = statusStyles[status] ?? statusStyles.Pending;
    return (
        <span
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{ backgroundColor: s.bg, color: s.fg }}
        >
            <span className="size-1.5 rounded-full" style={{ backgroundColor: s.dot }} aria-hidden />
            {status}
        </span>
    );
}

/* ---------- stat tiles ---------- */

function StatTile({ icon: Icon, label, value, hint, tone = '#247A73', toneBg = '#E8F3F1' }) {
    return (
        <div className="flex items-center gap-3 rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm">
            <div
                className="flex size-11 shrink-0 items-center justify-center rounded-lg"
                style={{ backgroundColor: toneBg, color: tone }}
            >
                <Icon className="size-5" aria-hidden />
            </div>
            <div className="min-w-0">
                <p className="text-2xl font-semibold leading-none text-[#17324D]">{value}</p>
                <p className="mt-1 truncate text-sm font-medium text-[#17324D]">{label}</p>
                <p className="truncate text-xs text-[#607184]">{hint}</p>
            </div>
        </div>
    );
}

/* ---------- today's schedule ---------- */

const stateChip = {
    done:     { label: 'Done', bg: '#EEF2F6', fg: '#4A5B6E' },
    now:      { label: 'Now',  bg: '#247A73', fg: '#FFFFFF' },
    next:     { label: 'Next', bg: '#FBF1DB', fg: '#8A5F12' },
    upcoming: null,
};

/** Adds done / now / next / upcoming based on the current time. */
function withStates(items, nowMin) {
    let nextFound = false;
    return items.map((c) => {
        let state = 'upcoming';
        if (toMin(c.end) <= nowMin) state = 'done';
        else if (toMin(c.start) <= nowMin) state = 'now';
        else if (!nextFound) { state = 'next'; nextFound = true; }
        return { ...c, state };
    });
}

function ScheduleList({ items, formatTime }) {
    if (!items.length) return <EmptyState>No classes scheduled today.</EmptyState>;

    return (
        <ul className="space-y-2">
            {items.map((c) => {
                const chip = stateChip[c.state];
                const isNow = c.state === 'now';
                return (
                    <li
                        key={c.id}
                        className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border px-3 py-2.5 ${
                            isNow ? 'border-[#247A73] bg-[#E8F3F1]' : 'border-[#D8E0E8] bg-white'
                        } ${c.state === 'done' ? 'opacity-70' : ''}`}
                        aria-current={isNow ? 'true' : undefined}
                    >
                        <div className="w-28 shrink-0 text-sm">
                            <p className="font-medium text-[#17324D]">{formatTime(c.start)}</p>
                            <p className="text-xs text-[#607184]">to {formatTime(c.end)}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-[#17324D]">{c.subject}</p>
                            <p className="truncate text-sm text-[#607184]">{c.section}{c.room ? ` · ${c.room}` : ''}</p>
                        </div>
                        {chip && (
                            <span
                                className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                                style={{ backgroundColor: chip.bg, color: chip.fg }}
                            >
                                {chip.label}
                            </span>
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

/* ---------- tasks, checking queue, exams ---------- */

function TaskList({ items }) {
    if (!items.length) return <EmptyState>Nothing pending. Nice work!</EmptyState>;

    return (
        <ul className="divide-y divide-[#D8E0E8]">
            {items.map((t) => {
                const due = dueInfo(t.due, t.status);
                return (
                    <li key={t.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                            <p className="font-medium leading-snug text-[#17324D]">{t.title}</p>
                            <p className="mt-0.5 text-xs text-[#607184]">
                                {t.category}{t.priority ? ` · ${t.priority} priority` : ''}
                            </p>
                            <p className="mt-0.5 text-xs font-medium" style={{ color: dueColors[due.tone] }}>
                                {due.label}
                            </p>
                        </div>
                        <StatusBadge status={t.status} />
                    </li>
                );
            })}
        </ul>
    );
}

function CheckingQueue({ items }) {
    if (!items.length) return <EmptyState>All activities are checked.</EmptyState>;

    return (
        <ul className="divide-y divide-[#D8E0E8]">
            {items.map((q) => {
                const due = dueInfo(q.due, q.status);
                return (
                    <li key={q.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                        <div className="min-w-0">
                            <p className="truncate font-medium text-[#17324D]">{q.title}</p>
                            <p className="text-xs font-medium" style={{ color: dueColors[due.tone] }}>{due.label}</p>
                        </div>
                        <StatusBadge status={q.status} />
                    </li>
                );
            })}
        </ul>
    );
}

function ExamList({ items }) {
    if (!items.length) return <EmptyState>No upcoming examinations.</EmptyState>;

    return (
        <ul className="divide-y divide-[#D8E0E8]">
            {items.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                        <p className="truncate font-medium text-[#17324D]">{e.title}</p>
                        <p className="text-xs text-[#607184]">{formatDate(e.due)}</p>
                    </div>
                    <StatusBadge status={e.status} />
                </li>
            ))}
        </ul>
    );
}

/* ---------- lesson plans & materials ---------- */

function LessonPlanList({ items }) {
    if (!items.length) return <EmptyState>No lesson plans yet.</EmptyState>;

    return (
        <ul className="divide-y divide-[#D8E0E8]">
            {items.map((l) => (
                <li key={l.id}>
                    <Link
                        href="/lesson-plans"
                        className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-3 hover:bg-[#E8F3F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]"
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <FileText className="size-4 shrink-0 text-[#607184]" aria-hidden />
                            <div className="min-w-0">
                                <p className="truncate font-medium text-[#17324D]">{l.topic}</p>
                                <p className="text-xs text-[#607184]">{l.subject}{l.date ? ` · ${formatDate(l.date)}` : ''}</p>
                            </div>
                        </div>
                        <StatusBadge status={l.status} />
                    </Link>
                </li>
            ))}
        </ul>
    );
}

function MaterialList({ items }) {
    if (!items.length) return <EmptyState>No teaching materials yet.</EmptyState>;

    return (
        <ul className="divide-y divide-[#D8E0E8]">
            {items.map((m) => (
                <li key={m.id}>
                    <Link
                        href="/materials"
                        className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-3 hover:bg-[#E8F3F1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]"
                    >
                        <div className="flex min-w-0 items-center gap-3">
                            <FolderOpen className="size-4 shrink-0 text-[#607184]" aria-hidden />
                            <div className="min-w-0">
                                <p className="truncate font-medium text-[#17324D]">{m.title}</p>
                                <p className="truncate text-xs text-[#607184]">
                                    {[m.category, m.subject].filter(Boolean).join(' · ')}
                                    {m.addedAt ? ` · added ${formatDate(m.addedAt)}` : ''}
                                </p>
                            </div>
                        </div>
                        <span className="shrink-0 rounded bg-[#EEF2F6] px-2 py-0.5 text-xs font-medium text-[#4A5B6E]">{m.type}</span>
                    </Link>
                </li>
            ))}
        </ul>
    );
}

/* ---------- page ---------- */

const EMPTY = {
    stats: { classesToday: 0, toCheck: 0, pending: 0, overdue: 0, materials: 0 },
    todaySchedule: [], tasks: [], checking: [], exams: [], lessonPlans: [], materials: [],
};

export default function Dashboard({ dashboard = EMPTY, preferences = { timeFormat: '12h' } }) {
    const { stats, todaySchedule, tasks, checking, exams, lessonPlans, materials } = { ...EMPTY, ...dashboard };
    const formatTime = makeFormatTime(preferences.timeFormat);

    // Keeps the Done / Now / Next chips current while the page stays open.
    const [nowMin, setNowMin] = useState(() => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); });
    useEffect(() => {
        const id = setInterval(() => { const n = new Date(); setNowMin(n.getHours() * 60 + n.getMinutes()); }, 60000);
        return () => clearInterval(id);
    }, []);

    const schedule = withStates(todaySchedule, nowMin);
    const next = schedule.find((c) => c.state === 'next');
    const current = schedule.find((c) => c.state === 'now');
    const classesHint = current
        ? `Now: ${current.subject}`
        : next ? `Next: ${next.subject} at ${formatTime(next.start)}`
        : schedule.length ? 'All done for today' : 'No classes today';

    return (
      <AppLayout
            title="Dashboard"
            description="Your teaching day at a glance."
            actions={
                <>
                <Button
                    nativeButton={false}
                    render={<Link href="/materials" />}
                    variant="outline"
                    className="flex-1 border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1] sm:flex-none"
                >
                    <Library aria-hidden />
                    <span>Materials</span>
                </Button>
                <Button
                    nativeButton={false}
                    render={<Link href="/lesson-plans" />}
                    className="flex-1 bg-[#247A73] text-white hover:bg-[#1d6560] sm:flex-none"
                >
                    <FilePlus2 aria-hidden />
                    <span className="sm:hidden">New plan</span>
                    <span className="hidden sm:inline">New lesson plan</span>
                </Button>
                </>
            }
            >
            <Head title="Dashboard" />

            <div className="space-y-4">
                {/* Summary tiles */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <StatTile icon={GraduationCap} label="Classes today" value={stats.classesToday} hint={classesHint} />
                    <StatTile icon={ClipboardCheck} label="To check" value={stats.toCheck} hint="Checking tasks open" />
                    <StatTile icon={ClipboardList} label="Pending tasks" value={stats.pending} hint="Not yet due" tone="#8A5F12" toneBg="#FBF1DB" />
                    <StatTile icon={AlertTriangle} label="Overdue" value={stats.overdue} hint="Needs attention" tone="#A63F3F" toneBg="#F9E6E6" />
                </div>

                {/* Schedule + deadlines */}
                <div className="grid gap-4 lg:grid-cols-3">
                    <Panel title="Today's schedule" description="Your classes in order" href="/schedule" linkLabel="Full timetable" className="lg:col-span-2">
                        <ScheduleList items={schedule} formatTime={formatTime} />
                    </Panel>

                    <Panel title="Deadlines & tasks" description="Overdue first, then due soon" href="/tasks">
                        <TaskList items={tasks} />
                    </Panel>
                </div>

                {/* Checking queue + exams */}
                <div className="grid gap-4 md:grid-cols-2">
                    <Panel title="Checking queue" description="Activities waiting to be checked" href="/tasks">
                        <CheckingQueue items={checking} />
                    </Panel>

                    <Panel title="Upcoming examinations" description="Preparation status" href="/tasks">
                        <ExamList items={exams} />
                    </Panel>
                </div>

                {/* Lesson plans + materials */}
                <div className="grid gap-4 md:grid-cols-2">
                    <Panel title="Recent lesson plans" description="Jump back in" href="/lesson-plans">
                        <LessonPlanList items={lessonPlans} />
                    </Panel>

                    <Panel
                        title="Teaching materials"
                        description={`${stats.materials} file${stats.materials === 1 ? '' : 's'} in your library · most recent`}
                        href="/materials"
                    >
                        <MaterialList items={materials} />
                    </Panel>
                </div>
            </div>
        </AppLayout>
    );
}