import { Head, router, useForm } from '@inertiajs/react';
import { CalendarDays, CalendarPlus, LayoutGrid, List, Pencil, Printer, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import AppLayout from '@/layouts/AppLayout';

/* Theme: Navy #17324D | Teal #247A73 | Mint #E8F3F1 | Border #D8E0E8 | Gray #607184 | Danger #C65353 */

/* ---------- constants & helpers ---------- */

const HOUR_PX = 64;
// Used only if the preferences prop is missing. The real values come from
// Settings > Profile & preferences ("Timetable starts at / ends at").
const DEFAULT_START_HOUR = 7;
const DEFAULT_END_HOUR = 17;

// Subjects have no color in the database, so colors are assigned from this palette.
const PALETTE = [
    { bg: '#E8F3F1', fg: '#17324D', border: '#247A73' },
    { bg: '#E6EEF8', fg: '#17324D', border: '#3B6FB6' },
    { bg: '#FBF1DC', fg: '#5C4310', border: '#C58A2B' },
    { bg: '#F3E8F4', fg: '#4A2A50', border: '#8E5A9A' },
    { bg: '#E4F2E9', fg: '#1D4D36', border: '#2E8B65' },
    { bg: '#FBE9E9', fg: '#6B2A2A', border: '#C65353' },
    { bg: '#EAEAF8', fg: '#2B2D5C', border: '#5F63B8' },
    { bg: '#EEF0F2', fg: '#2F3B47', border: '#607184' },
];

const pad = (n) => String(n).padStart(2, '0');

const toMin = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
};

/** "13:30" or "13:30:00" -> "1:30 PM" */
const fmtTime = (t) => {
    if (!t) return '';
    const [h, m] = t.split(':').map(Number);
    return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
};

const sectionLabel = (s) => (s?.grade_level ? `${s.grade_level.name} – ${s.name}` : s?.name ?? '');

/**
 * The database stores one row per day. The UI shows one "class" that repeats
 * on several days, so rows with the same subject, section, times and room are grouped.
 *
 * Each group keeps `rows` ({ dayNumber: rowId }) so the UI always knows which
 * database row belongs to which day. `id` is the lowest row id, used as the
 * stable representative row when editing or removing the whole class.
 */
function groupEntries(rows) {
    const map = new Map();
    for (const r of rows) {
        const start = r.start_time.slice(0, 5);
        const end = r.end_time.slice(0, 5);
        const room = r.room ?? '';
        const key = [r.subject_id, r.section_id, start, end, room].join('|');
        if (!map.has(key)) {
            map.set(key, {
                key, rows: {}, start, end, room,
                subject_id: r.subject_id, section_id: r.section_id,
                subject: r.subject, section: r.section,
            });
        }
        map.get(key).rows[r.day_of_week] = r.id;
    }
    return [...map.values()].map((g) => ({
        ...g,
        days: Object.keys(g.rows).map(Number).sort((a, b) => a - b),
        id: Math.min(...Object.values(g.rows)),
    }));
}

const selectCls =
    'h-9 w-full rounded-md border border-[#D8E0E8] bg-white px-3 text-sm text-[#17324D] ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] disabled:cursor-not-allowed disabled:opacity-60';

/* ---------- 12-hour time input (hour : minute AM/PM) ---------- */

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));

// "13:30" -> { h: '1', m: '30', p: 'PM' }
const parseTime = (value) => {
    if (!value) return { h: '', m: '', p: '' };
    const [H, M] = value.split(':').map(Number);
    return { h: String(H % 12 || 12), m: pad(M), p: H >= 12 ? 'PM' : 'AM' };
};

// ('1', '30', 'PM') -> "13:30" (what the backend expects)
const to24 = (h, m, p) => `${pad((Number(h) % 12) + (p === 'PM' ? 12 : 0))}:${m}`;

function TimeField({ legend, value, onChange }) {
    const [t, setT] = useState(() => parseTime(value));

    const update = (patch) => {
        const next = { ...t, ...patch };
        setT(next);
        // Only report a value when hour, minute, and AM/PM are all chosen.
        onChange(next.h && next.m && next.p ? to24(next.h, next.m, next.p) : '');
    };

    // Keep an existing off-step minute (e.g. 07:07) selectable.
    const minutes = t.m && !MINUTES.includes(t.m) ? [...MINUTES, t.m].sort() : MINUTES;
    const cls = `${selectCls} px-2`;

    return (
        <fieldset className="space-y-1.5">
            <legend className="text-sm font-medium">{legend}</legend>
            <div className="grid grid-cols-[1fr_1fr_1.1fr] gap-1.5">
                <select aria-label={`${legend} hour`} className={cls} value={t.h} onChange={(e) => update({ h: e.target.value })}>
                    <option value="">Hr</option>
                    {HOURS.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
                <select aria-label={`${legend} minute`} className={cls} value={t.m} onChange={(e) => update({ m: e.target.value })}>
                    <option value="">Min</option>
                    {minutes.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <select aria-label={`${legend} AM or PM`} className={cls} value={t.p} onChange={(e) => update({ p: e.target.value })}>
                    <option value="">--</option>
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                </select>
            </div>
        </fieldset>
    );
}

/* ---------- add / edit dialog ---------- */

function ClassDialog({ open, onOpenChange, initial, academicYear, dayList, sections, subjects, onRemove }) {
    const form = useForm({
        academic_year_id: academicYear.id,
        section_id: initial ? String(initial.section_id) : '',
        subject_id: initial ? String(initial.subject_id) : '',
        days: initial?.days ?? [],
        start_time: initial?.start ?? '',
        end_time: initial?.end ?? '',
        room: initial?.room ?? '',
    });
    const { data, setData, errors, processing } = form;

    const section = sections.find((s) => String(s.id) === data.section_id);
    // The backend requires the subject to belong to the section's grade level.
    const subjectOptions = section ? subjects.filter((s) => s.grade_level_id === section.grade_level_id) : [];

    const changeSection = (value) => {
        const next = sections.find((s) => String(s.id) === value);
        const stillValid = next && subjects.some(
            (s) => String(s.id) === data.subject_id && s.grade_level_id === next.grade_level_id,
        );
        setData((d) => ({ ...d, section_id: value, subject_id: stillValid ? d.subject_id : '' }));
    };

    const toggleDay = (n) =>
        setData('days', data.days.includes(n) ? data.days.filter((d) => d !== n) : [...data.days, n].sort((a, b) => a - b));

    const submit = (e) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                toast.success(initial ? 'Class updated.' : 'Class added to your timetable.');
            },
        };
        // Any sibling row works: the backend resolves the whole group from it.
        if (initial) form.put(`/schedule/${initial.id}`, options);
        else form.post('/schedule', options);
    };

    const dayError = errors.days ?? Object.entries(errors).find(([k]) => k.startsWith('days.'))?.[1];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto border-[#D8E0E8] bg-white text-[#17324D] sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{initial ? 'Edit class' : 'Add class'}</DialogTitle>
                    <DialogDescription className="text-[#607184]">
                        Pick the days this class repeats every week.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4" noValidate>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="section">Section</Label>
                            <select id="section" className={selectCls} value={data.section_id} onChange={(e) => changeSection(e.target.value)}>
                                <option value="">Select section</option>
                                {sections.map((s) => <option key={s.id} value={s.id}>{sectionLabel(s)}</option>)}
                            </select>
                            {errors.section_id && <p className="text-sm text-[#C65353]">{errors.section_id}</p>}
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="subject">Subject</Label>
                            <select
                                id="subject"
                                className={selectCls}
                                value={data.subject_id}
                                disabled={!section}
                                onChange={(e) => setData('subject_id', e.target.value)}
                            >
                                <option value="">{section ? 'Select subject' : 'Choose a section first'}</option>
                                {subjectOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                            {errors.subject_id && <p className="text-sm text-[#C65353]">{errors.subject_id}</p>}
                        </div>
                    </div>

                    <fieldset className="space-y-1.5">
                        <legend className="text-sm font-medium">Repeats on</legend>
                        <div className="flex flex-wrap gap-2">
                            {dayList.map((d) => {
                                const on = data.days.includes(d.n);
                                return (
                                    <button
                                        key={d.n}
                                        type="button"
                                        aria-pressed={on}
                                        onClick={() => toggleDay(d.n)}
                                        className={`h-9 min-w-12 rounded-md border px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] ${
                                            on ? 'border-[#247A73] bg-[#247A73] text-white' : 'border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1]'
                                        }`}
                                    >
                                        {d.short}
                                    </button>
                                );
                            })}
                        </div>
                        {dayError && <p className="text-sm text-[#C65353]">{dayError}</p>}
                    </fieldset>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <TimeField legend="Start time" value={data.start_time} onChange={(v) => setData('start_time', v)} />
                        <TimeField legend="End time" value={data.end_time} onChange={(v) => setData('end_time', v)} />
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="room">Room</Label>
                        <Input id="room" placeholder="Room 12" value={data.room} onChange={(e) => setData('room', e.target.value)} />
                        {errors.room && <p className="text-sm text-[#C65353]">{errors.room}</p>}
                    </div>

                    {/* Conflict messages from the server arrive on start_time */}
                    {errors.start_time && (
                        <div role="alert" className="rounded-md border border-[#C65353]/40 bg-[#F9E6E6] p-3 text-sm text-[#A63F3F]">
                            {errors.start_time}
                        </div>
                    )}
                    {errors.end_time && <p className="text-sm text-[#C65353]">{errors.end_time}</p>}

                    <DialogFooter className="gap-2 sm:justify-between sm:gap-0">
                        {initial ? (
                            <Button type="button" variant="ghost" onClick={onRemove} className="text-[#C65353] hover:bg-[#F9E6E6]">
                                <Trash2 className="mr-2 size-4" aria-hidden />Remove
                            </Button>
                        ) : (
                            <span />
                        )}
                        <div className="flex gap-2">
                            <Button type="button" variant="outline" className="border-[#D8E0E8]" onClick={() => onOpenChange(false)}>Cancel</Button>
                            <Button type="submit" disabled={processing} className="bg-[#247A73] text-white hover:bg-[#1d6560]">
                                {processing ? 'Saving…' : initial ? 'Save changes' : 'Add class'}
                            </Button>
                        </div>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/* ---------- weekly grid ---------- */

function WeekGrid({ entries, dayList, colors, todayN, range, onSelect }) {
    const hours = Array.from({ length: range.end - range.start }, (_, i) => range.start + i);
    const totalH = (range.end - range.start) * HOUR_PX;
    const cols = { gridTemplateColumns: `56px repeat(${dayList.length}, minmax(0, 1fr))` };

    return (
        <div className="overflow-x-auto rounded-lg border border-[#D8E0E8] bg-white shadow-sm print:overflow-visible print:shadow-none">
            <div className="min-w-[760px] print:min-w-0">
                <div className="grid border-b border-[#D8E0E8] bg-[#F8FAFC]" style={cols}>
                    <div />
                    {dayList.map((d) => (
                        <div key={d.n} className="border-l border-[#D8E0E8] px-2 py-2 text-center text-sm font-semibold text-[#17324D]">
                            {d.long}
                            {d.n === todayN && (
                                <span className="ml-2 rounded-full bg-[#247A73] px-2 py-0.5 text-xs font-medium text-white print:hidden">Today</span>
                            )}
                        </div>
                    ))}
                </div>

                <div className="grid" style={cols}>
                    <div className="relative" style={{ height: totalH }}>
                        {hours.map((h, i) => (
                            <span key={h} className="absolute right-2 text-xs text-[#607184]" style={{ top: i * HOUR_PX + 3 }}>
                                {fmtTime(`${pad(h)}:00`)}
                            </span>
                        ))}
                    </div>

                    {dayList.map((d) => (
                        <div
                            key={d.n}
                            className={`relative border-l border-[#D8E0E8] ${d.n === todayN ? 'bg-[#F4FAF9]' : ''}`}
                            style={{
                                height: totalH,
                                backgroundImage: `repeating-linear-gradient(to bottom, #E3EAF1 0, #E3EAF1 1px, transparent 1px, transparent ${HOUR_PX}px)`,
                            }}
                        >
                            {entries
                                .filter((e) => e.days.includes(d.n))
                                .map((e) => {
                                    const c = colors[e.subject_id];
                                    const top = ((toMin(e.start) - range.start * 60) / 60) * HOUR_PX;
                                    const height = ((toMin(e.end) - toMin(e.start)) / 60) * HOUR_PX - 2;
                                    return (
                                        <button
                                            key={e.key}
                                            type="button"
                                            // Pass the clicked day so "Remove" can offer "this day only".
                                            onClick={() => onSelect(e, d.n)}
                                            aria-label={`${e.subject.name}, ${sectionLabel(e.section)}, ${fmtTime(e.start)} to ${fmtTime(e.end)}. Edit`}
                                            className="absolute inset-x-1 overflow-hidden rounded-md px-2 py-1 text-left text-xs shadow-sm hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]"
                                            style={{ top, height, backgroundColor: c.bg, color: c.fg, borderLeft: `4px solid ${c.border}` }}
                                        >
                                            <span className="block truncate text-sm font-semibold leading-tight">{e.subject.name}</span>
                                            <span className="block truncate">{sectionLabel(e.section)}{e.room ? ` · ${e.room}` : ''}</span>
                                            {height > 40 && (
                                                <span className="block truncate font-medium opacity-80">{fmtTime(e.start)} – {fmtTime(e.end)}</span>
                                            )}
                                        </button>
                                    );
                                })}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

/* ---------- single-day list ---------- */

function DayList({ entries, day, colors, dayShort, onEdit, onDelete, onAdd }) {
    const items = entries
        .filter((e) => e.days.includes(day.n))
        .sort((a, b) => a.start.localeCompare(b.start));

    if (!items.length) {
        return (
            <div className="rounded-lg border border-dashed border-[#D8E0E8] bg-white p-8 text-center">
                <p className="text-sm text-[#607184]">No classes on {day.long}.</p>
                <Button onClick={onAdd} className="mt-3 bg-[#247A73] text-white hover:bg-[#1d6560]">
                    <CalendarPlus className="mr-2 size-4" aria-hidden />Add class
                </Button>
            </div>
        );
    }

    return (
        <ul className="space-y-2">
            {items.map((e) => {
                const c = colors[e.subject_id];
                return (
                    <li
                        key={e.key}
                        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-[#D8E0E8] bg-white px-3 py-3 shadow-sm"
                        style={{ borderLeft: `4px solid ${c.border}` }}
                    >
                        <div className="w-28 shrink-0 text-sm">
                            <p className="font-medium text-[#17324D]">{fmtTime(e.start)}</p>
                            <p className="text-xs text-[#607184]">to {fmtTime(e.end)}</p>
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-[#17324D]">{e.subject.name}</p>
                            <p className="truncate text-sm text-[#607184]">
                                {sectionLabel(e.section)}{e.room ? ` · ${e.room}` : ''} · repeats {e.days.map(dayShort).join(', ')}
                            </p>
                        </div>
                        <div className="flex gap-1">
                            <Button variant="ghost" size="icon" aria-label={`Edit ${e.subject.name}`} onClick={() => onEdit(e)} className="text-[#607184] hover:bg-[#E8F3F1]">
                                <Pencil className="size-4" />
                            </Button>
                            <Button variant="ghost" size="icon" aria-label={`Remove ${e.subject.name}`} onClick={() => onDelete(e)} className="text-[#C65353] hover:bg-[#F9E6E6]">
                                <Trash2 className="size-4" />
                            </Button>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

/* ---------- page ---------- */

export default function Schedule({ academicYear, academicYears, days, schedules, sections, subjects, preferences }) {
    const jsDay = new Date().getDay(); // 0 = Sunday
    const todayN = jsDay === 0 ? 7 : jsDay; // ISO: 1 = Monday ... 7 = Sunday

    const entries = useMemo(() => groupEntries(Object.values(schedules ?? {}).flat()), [schedules]);

    // Show Mon–Fri; add Saturday/Sunday only if something is scheduled then.
    const dayList = useMemo(
        () =>
            Object.entries(days)
                .map(([n, long]) => ({ n: Number(n), long, short: long.slice(0, 3) }))
                .filter((d) => d.n <= 5 || entries.some((e) => e.days.includes(d.n))),
        [days, entries],
    );
    const dayShort = (n) => dayList.find((d) => d.n === n)?.short ?? '';
    const dayLong = (n) => days[n] ?? '';

    const colors = useMemo(() => {
        const sorted = [...subjects].sort((a, b) => a.id - b.id);
        return Object.fromEntries(sorted.map((s, i) => [s.id, PALETTE[i % PALETTE.length]]));
    }, [subjects]);

    // The grid follows the "Timetable starts at / ends at" preferences, and still
    // grows if a class starts earlier or ends later so nothing is ever hidden.
    const prefStart = Number(preferences?.timetableStart ?? DEFAULT_START_HOUR);
    const prefEnd = Number(preferences?.timetableEnd ?? DEFAULT_END_HOUR);

    const range = useMemo(() => {
        if (!entries.length) return { start: prefStart, end: prefEnd };
        const first = Math.min(...entries.map((e) => toMin(e.start)));
        const last = Math.max(...entries.map((e) => toMin(e.end)));
        return {
            start: Math.min(prefStart, Math.floor(first / 60)),
            end: Math.max(prefEnd, Math.ceil(last / 60)),
        };
    }, [entries, prefStart, prefEnd]);

    const [view, setView] = useState('week');
    const [dayN, setDayN] = useState(dayList.some((d) => d.n === todayN) ? todayN : dayList[0]?.n ?? 1);
    const [sectionFilter, setSectionFilter] = useState('all');
    // `day` remembers which day the user clicked, so removal can target that day only.
    const [dialog, setDialog] = useState({ open: false, entry: null, day: null, key: 0 });
    // { entry, day } while the remove confirmation is open.
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const visible = useMemo(
        () => (sectionFilter === 'all' ? entries : entries.filter((e) => String(e.section_id) === sectionFilter)),
        [entries, sectionFilter],
    );

    const legend = useMemo(() => {
        const seen = new Map();
        visible.forEach((e) => seen.set(e.subject_id, e.subject));
        return [...seen.values()];
    }, [visible]);

    const stats = useMemo(() => {
        const sessions = visible.reduce((n, e) => n + e.days.length, 0);
        const minutes = visible.reduce((n, e) => n + (toMin(e.end) - toMin(e.start)) * e.days.length, 0);
        return { sessions, hours: (minutes / 60).toFixed(1) };
    }, [visible]);

    const openDialog = (entry = null, day = null) =>
        setDialog((d) => ({ open: true, entry, day, key: d.key + 1 }));

    const changeYear = (id) =>
        router.get('/schedule', { academic_year_id: id }, { preserveScroll: true, preserveState: false });

    // From inside the edit dialog: close it, then ask what to remove.
    const removeFromDialog = () => {
        setToDelete({ entry: dialog.entry, day: dialog.day });
        setDialog((d) => ({ ...d, open: false }));
    };

    const confirmDelete = (scope) => {
        const { entry, day } = toDelete;
        // 'day' targets that day's own row; 'all' can use any row of the class.
        const rowId = scope === 'day' ? entry.rows[day] : entry.id;
        if (!rowId) return;

        setDeleting(true);
        router.delete(`/schedule/${rowId}`, {
            data: { scope },
            preserveScroll: true,
            onSuccess: () => {
                toast.success(scope === 'day' ? `Removed from ${dayLong(day)}.` : 'Class removed from all days.');
                setToDelete(null);
            },
            onError: () => toast.error('Could not remove the class. Please try again.'),
            onFinish: () => setDeleting(false),
        });
    };

    const day = dayList.find((d) => d.n === dayN) ?? dayList[0];
    const canEdit = !!academicYear;

    // A class that repeats on only one day needs just one Remove button.
    const deleteMulti =
        !!toDelete && toDelete.entry.days.length > 1 && !!toDelete.day && toDelete.entry.days.includes(toDelete.day);

    return (
        <AppLayout
            title="Schedule"
            description="Your weekly timetable. Overlapping classes are blocked automatically."
            actions={
                <>
                    <Button variant="outline" onClick={() => window.print()} className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1] print:hidden">
                        <Printer className="mr-2 size-4" aria-hidden />Print
                    </Button>
                    <Button onClick={() => openDialog()} disabled={!canEdit} className="bg-[#247A73] text-white hover:bg-[#1d6560] print:hidden">
                        <CalendarPlus className="mr-2 size-4" aria-hidden />Add class
                    </Button>
                </>
            }
        >
            <Head title="Schedule" />

            {!academicYear ? (
                <div className="rounded-lg border border-dashed border-[#D8E0E8] bg-white p-8 text-center">
                    <p className="font-medium text-[#17324D]">No academic year is active.</p>
                    <p className="mt-1 text-sm text-[#607184]">Set up an academic year, sections, and subjects before building your timetable.</p>
                </div>
            ) : (
                <>
                    {/* Print-only heading */}
                    <div className="mb-4 hidden print:block">
                        <h2 className="text-xl font-semibold text-[#17324D]">Weekly Teaching Schedule</h2>
                        <p className="text-sm text-[#607184]">
                            S.Y. {academicYear.name}
                            {sectionFilter !== 'all' ? ` · ${sectionLabel(sections.find((s) => String(s.id) === sectionFilter))}` : ''}
                        </p>
                    </div>

                    <div className="space-y-4">
                        {/* Toolbar */}
                        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                            <div className="flex flex-wrap items-center gap-3">
                                <div role="group" aria-label="Timetable view" className="inline-flex rounded-md border border-[#D8E0E8] bg-white p-0.5">
                                    {[
                                        { id: 'week', label: 'Week', icon: LayoutGrid },
                                        { id: 'day', label: 'Day', icon: List },
                                    ].map((v) => (
                                        <button
                                            key={v.id}
                                            type="button"
                                            aria-pressed={view === v.id}
                                            onClick={() => setView(v.id)}
                                            className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] ${
                                                view === v.id ? 'bg-[#247A73] text-white' : 'text-[#17324D] hover:bg-[#E8F3F1]'
                                            }`}
                                        >
                                            <v.icon className="size-4" aria-hidden />{v.label}
                                        </button>
                                    ))}
                                </div>

                                <div className="w-52">
                                    <label htmlFor="sectionFilter" className="sr-only">Filter by section</label>
                                    <select id="sectionFilter" className={selectCls} value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
                                        <option value="all">All sections</option>
                                        {sections.map((s) => <option key={s.id} value={s.id}>{sectionLabel(s)}</option>)}
                                    </select>
                                </div>

                                {academicYears.length > 1 && (
                                    <div className="w-40">
                                        <label htmlFor="yearFilter" className="sr-only">Academic year</label>
                                        <select id="yearFilter" className={selectCls} value={academicYear.id} onChange={(e) => changeYear(e.target.value)}>
                                            {academicYears.map((y) => (
                                                <option key={y.id} value={y.id}>{y.name}{y.is_active ? ' (active)' : ''}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                            </div>

                            <p className="flex items-center gap-2 text-sm text-[#607184]">
                                <CalendarDays className="size-4" aria-hidden />
                                {stats.sessions} classes per week · {stats.hours} teaching hours
                            </p>
                        </div>

                        {/* Subject legend */}
                        {legend.length > 0 && (
                            <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#607184]">
                                {legend.map((s) => (
                                    <li key={s.id} className="flex items-center gap-1.5">
                                        <span className="size-3 rounded-sm" style={{ backgroundColor: colors[s.id].bg, border: `2px solid ${colors[s.id].border}` }} aria-hidden />
                                        {s.name}
                                    </li>
                                ))}
                            </ul>
                        )}

                        {/* Empty state */}
                        {entries.length === 0 && (
                            <div className="rounded-lg border border-dashed border-[#D8E0E8] bg-white p-6 text-center print:hidden">
                                <p className="text-sm text-[#607184]">Your timetable is empty. Add your first class to get started.</p>
                            </div>
                        )}

                        {/* Week view (also what prints) */}
                        <div className={view === 'week' ? '' : 'hidden print:block'}>
                            <WeekGrid entries={visible} dayList={dayList} colors={colors} todayN={todayN} range={range} onSelect={openDialog} />
                            <p className="mt-2 text-xs text-[#607184] print:hidden">
                                Tip: select a class in the grid to edit or remove it. The visible hours can be changed in Settings &gt; Profile &amp; preferences.
                            </p>
                        </div>

                        {/* Day view */}
                        <div className={view === 'day' ? 'space-y-3 print:hidden' : 'hidden'}>
                            <div role="group" aria-label="Choose a day" className="flex flex-wrap gap-2">
                                {dayList.map((d) => (
                                    <button
                                        key={d.n}
                                        type="button"
                                        aria-pressed={dayN === d.n}
                                        onClick={() => setDayN(d.n)}
                                        className={`rounded-md border px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] ${
                                            dayN === d.n ? 'border-[#247A73] bg-[#247A73] text-white' : 'border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1]'
                                        }`}
                                    >
                                        {d.short}{d.n === todayN ? ' · Today' : ''}
                                    </button>
                                ))}
                            </div>
                            {day && (
                                <DayList
                                    entries={visible}
                                    day={day}
                                    colors={colors}
                                    dayShort={dayShort}
                                    onEdit={(e) => openDialog(e, day.n)}
                                    onDelete={(e) => setToDelete({ entry: e, day: day.n })}
                                    onAdd={() => openDialog()}
                                />
                            )}
                        </div>
                    </div>

                    {/* Add / edit */}
                    <ClassDialog
                        key={dialog.key}
                        open={dialog.open}
                        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
                        initial={dialog.entry}
                        academicYear={academicYear}
                        dayList={dayList}
                        sections={sections}
                        subjects={subjects}
                        onRemove={removeFromDialog}
                    />

                    {/* Remove confirmation */}
                    <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
                        <DialogContent className="border-[#D8E0E8] bg-white text-[#17324D] sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Remove this class?</DialogTitle>
                                <DialogDescription className="text-[#607184]">
                                    {toDelete && (
                                        deleteMulti
                                            ? `${toDelete.entry.subject.name} · ${sectionLabel(toDelete.entry.section)}, ${fmtTime(toDelete.entry.start)} – ${fmtTime(toDelete.entry.end)}, repeats on ${toDelete.entry.days.map(dayShort).join(', ')}. Remove it from ${dayLong(toDelete.day)} only, or from every day? The freed time becomes vacant.`
                                            : `${toDelete.entry.subject.name} · ${sectionLabel(toDelete.entry.section)}, ${fmtTime(toDelete.entry.start)} – ${fmtTime(toDelete.entry.end)} (${toDelete.entry.days.map(dayShort).join(', ')}) will be removed from your timetable. The freed time becomes vacant.`
                                    )}
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="gap-2 sm:gap-2">
                                <Button variant="outline" className="border-[#D8E0E8]" onClick={() => setToDelete(null)}>Keep it</Button>
                                {deleteMulti ? (
                                    <>
                                        <Button
                                            variant="outline"
                                            disabled={deleting}
                                            onClick={() => confirmDelete('day')}
                                            className="border-[#C65353] text-[#C65353] hover:bg-[#F9E6E6]"
                                        >
                                            {deleting ? 'Removing…' : `${dayLong(toDelete.day)} only`}
                                        </Button>
                                        <Button disabled={deleting} onClick={() => confirmDelete('all')} className="bg-[#C65353] text-white hover:bg-[#b04545]">
                                            {deleting ? 'Removing…' : 'All days'}
                                        </Button>
                                    </>
                                ) : (
                                    <Button disabled={deleting} onClick={() => confirmDelete('all')} className="bg-[#C65353] text-white hover:bg-[#b04545]">
                                        {deleting ? 'Removing…' : 'Remove'}
                                    </Button>
                                )}
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </>
            )}
        </AppLayout>
    );
}