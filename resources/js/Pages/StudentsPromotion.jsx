import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, GraduationCap, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/AppLayout';

/* Theme: Navy #17324D | Teal #247A73 | Mint #E8F3F1 | Border #D8E0E8 | Gray #607184 | Warm #E6B85C */

const selectCls =
    'h-9 w-full rounded-md border border-[#D8E0E8] bg-white px-3 text-sm text-[#17324D] ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]';

/**
 * Props from PromotionController@create:
 *  years:           [{ id, name, active }]
 *  fromId, toId:    selected school years (or null)
 *  targetSections:  [{ id, name }]  sections of the target year
 *  rows:            [{ studentId, name, fromSection, sectionId }]  sectionId = suggested section (or null)
 *  alreadyEnrolled: students of the old year who already have a place in the target year
 */
export default function Promotion({ years = [], fromId = null, toId = null, targetSections = [], rows = [], alreadyEnrolled = 0 }) {
    const [choices, setChoices] = useState({});      // { studentId: sectionId | '' }
    const [selected, setSelected] = useState({});    // { studentId: true }
    const [fromFilter, setFromFilter] = useState('all');
    const [busy, setBusy] = useState(false);

    const suggested = () => Object.fromEntries(rows.map((r) => [r.studentId, r.sectionId ?? '']));
    const nobody = () => Object.fromEntries(rows.map((r) => [r.studentId, '']));

        // Your school decides who your students are, so start with nobody and add the ones on your new list.
    useEffect(() => {
        setChoices(nobody());
        setSelected({});
        setFromFilter('all');
    }, [fromId, toId, rows.length]); // eslint-disable-line react-hooks/exhaustive-deps

    const fromGroups = useMemo(() => {
        const map = new Map();
        rows.forEach((r) => map.set(r.fromSection, (map.get(r.fromSection) ?? 0) + 1));
        return [...map.entries()];
    }, [rows]);

    const visible = rows.filter((r) => fromFilter === 'all' || r.fromSection === fromFilter);
    const selectedIds = Object.keys(selected).filter((id) => selected[id]).map(Number);
    const allVisibleSelected = visible.length > 0 && visible.every((r) => selected[r.studentId]);

    const enrollCount = Object.values(choices).filter(Boolean).length;
    const leftOut = rows.length - enrollCount;
    const fromName = years.find((y) => y.id === fromId)?.name;
    const toName = years.find((y) => y.id === toId)?.name;
    const ready = fromId && toId && fromId !== toId;

    const pickYears = (from, to) => router.get('/students/promotion', { from, to }, { preserveScroll: true });

    const toggleAllVisible = () => {
        setSelected((cur) => {
            const next = { ...cur };
            visible.forEach((r) => { next[r.studentId] = !allVisibleSelected; });
            return next;
        });
    };

    const assignSelected = (sectionId) => {
        setChoices((cur) => {
            const next = { ...cur };
            selectedIds.forEach((id) => { next[id] = sectionId; });
            return next;
        });
        setSelected({});
    };

    const submit = () => {
        router.post('/students/promotion', {
            from_year_id: fromId,
            to_year_id: toId,
            moves: rows.map((r) => ({ student_id: r.studentId, section_id: choices[r.studentId] || null })),
        }, {
            onStart: () => setBusy(true),
            onFinish: () => setBusy(false),
        });
    };

    return (
        <AppLayout
            title="Promote students"
            description="Move last year’s class lists into the new school year."
            actions={
                <Button asChild variant="outline" className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1]">
                    <Link href="/students"><ArrowLeft className="mr-2 size-4" aria-hidden />Back to students</Link>
                </Button>
            }
        >
            <Head title="Promote students" />

            <div className="space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                    <div className="w-full sm:w-48">
                        <Label htmlFor="pr-from">Promote from</Label>
                        <select id="pr-from" className={`${selectCls} mt-1.5`} value={fromId ?? ''} onChange={(e) => pickYears(Number(e.target.value), toId)}>
                            <option value="">Select school year</option>
                            {years.map((y) => <option key={y.id} value={y.id}>S.Y. {y.name}</option>)}
                        </select>
                    </div>
                    <div className="w-full sm:w-48">
                        <Label htmlFor="pr-to">Into</Label>
                        <select id="pr-to" className={`${selectCls} mt-1.5`} value={toId ?? ''} onChange={(e) => pickYears(fromId, Number(e.target.value))}>
                            <option value="">Select school year</option>
                            {years.map((y) => <option key={y.id} value={y.id}>S.Y. {y.name}</option>)}
                        </select>
                    </div>
                </div>

                {!ready && (
                    <p className="rounded-md border border-[#D8E0E8] bg-white px-3 py-2 text-sm text-[#607184]">
                        Choose two different school years to see who can be promoted.
                    </p>
                )}

                {ready && targetSections.length === 0 && (
                    <p className="rounded-md border border-[#E6B85C] bg-[#FBF1DB] px-3 py-2 text-sm text-[#6F4B0E]">
                        S.Y. {toName} has no sections yet. In <Link href="/settings" className="font-medium underline">Settings → Academic setup</Link>, add the sections you will teach, then come back.
                    </p>
                )}

                {ready && alreadyEnrolled > 0 && (
                    <p className="rounded-md border border-[#D8E0E8] bg-[#E8F3F1] px-3 py-2 text-sm text-[#1B5F59]">
                        {alreadyEnrolled} student{alreadyEnrolled === 1 ? ' is' : 's are'} already enrolled in S.Y. {toName} and {alreadyEnrolled === 1 ? 'is' : 'are'} not listed.
                    </p>
                )}

                {ready && targetSections.length > 0 && (
                    rows.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[#D8E0E8] bg-white p-10 text-center">
                            <GraduationCap className="mx-auto size-8 text-[#607184]" aria-hidden />
                            <p className="mt-2 font-medium text-[#17324D]">No one left to promote</p>
                            <p className="mt-1 text-sm text-[#607184]">Every active student of S.Y. {fromName} already has a place in S.Y. {toName}.</p>
                        </div>
                    ) : (
                        <>
                            <div className="rounded-md border border-[#D8E0E8] bg-white p-3 text-sm text-[#607184]">
                                <p>
                                    Your school decides who your students are. Use the class list you were given: tick the students on it and move them to a section together. Everyone else stays left out. A student who is left out keeps all of last year’s records and simply gets no place in S.Y. {toName}.
                                </p>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    <Button size="sm" variant="outline" className="border-[#D8E0E8]" disabled={busy} onClick={() => { setChoices(suggested()); setSelected({}); }}>Use suggestions</Button>
                                    <Button size="sm" variant="outline" className="border-[#D8E0E8]" disabled={busy} onClick={() => { setChoices(nobody()); setSelected({}); }}>Start with nobody</Button>
                                </div>
                            </div>

                            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Last year’s section">
                                {[['all', 'All sections', rows.length], ...fromGroups.map(([label, n]) => [label, label, n])].map(([id, label, n]) => (
                                    <button
                                        key={id} type="button" aria-pressed={fromFilter === id} onClick={() => setFromFilter(id)}
                                        className={`shrink-0 rounded-full border px-3 py-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] ${
                                            fromFilter === id ? 'border-[#247A73] bg-[#247A73] text-white' : 'border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1]'
                                        }`}
                                    >
                                        {label} <span className={fromFilter === id ? 'text-white/80' : 'text-[#607184]'}>{n}</span>
                                    </button>
                                ))}
                            </div>

                            {selectedIds.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 rounded-md border border-[#247A73]/30 bg-[#E8F3F1] px-3 py-2" role="region" aria-label="Actions for selected students">
                                    <span className="text-sm font-medium text-[#17324D]">{selectedIds.length} selected</span>
                                    <div className="w-52">
                                        <label htmlFor="bulk-move" className="sr-only">Move selected students to</label>
                                        <select id="bulk-move" className={selectCls} value="" onChange={(e) => e.target.value && assignSelected(Number(e.target.value))}>
                                            <option value="">Move to section…</option>
                                            {targetSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                        </select>
                                    </div>
                                    <Button size="sm" variant="outline" className="border-[#D8E0E8] bg-white" onClick={() => assignSelected('')}>Leave out</Button>
                                    <Button size="sm" variant="ghost" onClick={() => setSelected({})}>Clear selection</Button>
                                </div>
                            )}

                            <div className="overflow-x-auto rounded-lg border border-[#D8E0E8] bg-white shadow-sm">
                                <table className="w-full text-left text-sm">
                                    <thead className="border-b border-[#D8E0E8] bg-[#F8FAFC] text-[#607184]">
                                        <tr>
                                            <th scope="col" className="w-10 px-4 py-3">
                                                <input type="checkbox" className="size-4 accent-[#247A73]" checked={allVisibleSelected} onChange={toggleAllVisible} aria-label="Select all students shown" />
                                            </th>
                                            <th scope="col" className="px-4 py-3 font-medium">Student</th>
                                            <th scope="col" className="px-4 py-3 font-medium">S.Y. {fromName} section</th>
                                            <th scope="col" className="px-4 py-3 font-medium">S.Y. {toName} section</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#D8E0E8]">
                                        {visible.map((r) => (
                                            <tr key={r.studentId} className={`hover:bg-[#F4FAF9] ${selected[r.studentId] ? 'bg-[#F4FAF9]' : ''}`}>
                                                <td className="px-4 py-2.5">
                                                    <input
                                                        type="checkbox" className="size-4 accent-[#247A73]" checked={!!selected[r.studentId]}
                                                        onChange={() => setSelected((cur) => ({ ...cur, [r.studentId]: !cur[r.studentId] }))}
                                                        aria-label={`Select ${r.name}`}
                                                    />
                                                </td>
                                                <td className="px-4 py-2.5 font-medium text-[#17324D]">{r.name}</td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-[#607184]">{r.fromSection}</td>
                                                <td className="px-4 py-2.5">
                                                    <label htmlFor={`mv-${r.studentId}`} className="sr-only">Section for {r.name}</label>
                                                    <select
                                                        id={`mv-${r.studentId}`} className={`${selectCls} min-w-52`} value={choices[r.studentId] ?? ''}
                                                        onChange={(e) => setChoices((c) => ({ ...c, [r.studentId]: e.target.value === '' ? '' : Number(e.target.value) }))}
                                                    >
                                                        <option value="">Leave out</option>
                                                        {targetSections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                                                    </select>
                                                    {r.sectionId === null && !choices[r.studentId] && (
                                                        <p className="mt-1 text-xs text-[#607184]">No matching section in your setup</p>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-[#17324D]" aria-live="polite">
                                    <strong>{enrollCount}</strong> will be enrolled in S.Y. {toName}
                                    {leftOut > 0 && <span className="text-[#607184]"> · {leftOut} left out</span>}
                                </p>
                                <Button onClick={submit} disabled={busy || enrollCount === 0} className="bg-[#247A73] text-white hover:bg-[#1d6560]">
                                    {busy && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}Enroll {enrollCount} student{enrollCount === 1 ? '' : 's'}
                                </Button>
                            </div>
                        </>
                    )
                )}
            </div>
        </AppLayout>
    );
}