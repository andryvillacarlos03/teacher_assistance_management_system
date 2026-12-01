import { Head, Link, router } from '@inertiajs/react';
import { Copy, Eye, FilePlus2, FileText, Paperclip, Pencil, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import {
    Pagination, StatusBadge, SubjectChip, buildColors, formatDate, sectionLabel, selectCls,
} from '@/components/planner/shared';
import { Button } from '@/components/ui/button';
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/AppLayout';

/* ---------- row actions ---------- */

function RowActions({ plan, onDuplicate, onDelete }) {
    const btn = 'size-8 text-[#607184] hover:bg-[#E8F3F1]';
    return (
        <div className="flex gap-0.5">
            <Button asChild variant="ghost" size="icon" className={btn}>
                <Link href={`/lesson-plans/${plan.id}`} aria-label={`View ${plan.topic}`}><Eye className="size-4" /></Link>
            </Button>
            <Button asChild variant="ghost" size="icon" className={btn}>
                <Link href={`/lesson-plans/${plan.id}/edit`} aria-label={`Edit ${plan.topic}`}><Pencil className="size-4" /></Link>
            </Button>
            <Button variant="ghost" size="icon" className={btn} aria-label={`Duplicate ${plan.topic}`} onClick={() => onDuplicate(plan)}>
                <Copy className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" className="size-8 text-[#C65353] hover:bg-[#F9E6E6]" aria-label={`Delete ${plan.topic}`} onClick={() => onDelete(plan)}>
                <Trash2 className="size-4" />
            </Button>
        </div>
    );
}

function PlanTable({ plans, colors, actions }) {
    return (
        <div className="hidden overflow-x-auto rounded-lg border border-[#D8E0E8] bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
                <thead className="border-b border-[#D8E0E8] bg-[#F8FAFC] text-[#607184]">
                    <tr>
                        <th scope="col" className="px-4 py-3 font-medium">Date</th>
                        <th scope="col" className="px-4 py-3 font-medium">Topic</th>
                        <th scope="col" className="px-4 py-3 font-medium">Section</th>
                        <th scope="col" className="px-4 py-3 font-medium">Files</th>
                        <th scope="col" className="px-4 py-3 font-medium">Status</th>
                        <th scope="col" className="px-4 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[#D8E0E8]">
                    {plans.map((p) => (
                        <tr key={p.id} className="hover:bg-[#F4FAF9]">
                            <td className="whitespace-nowrap px-4 py-3 text-[#17324D]">{formatDate(p.lesson_date)}</td>
                            <td className="max-w-xs px-4 py-3">
                                <Link href={`/lesson-plans/${p.id}`} className="block max-w-full truncate rounded font-medium text-[#17324D] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]">
                                    {p.topic}
                                </Link>
                                <div className="mt-1"><SubjectChip subject={p.subject} colors={colors} /></div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3 text-[#607184]">{sectionLabel(p.section)}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-[#607184]">
                                {p.resources_count > 0 ? (
                                    <span className="inline-flex items-center gap-1"><Paperclip className="size-3.5" aria-hidden />{p.resources_count}</span>
                                ) : '—'}
                            </td>
                            <td className="px-4 py-3"><StatusBadge status={p.status} label={p.status_label} /></td>
                            <td className="px-4 py-3"><div className="flex justify-end"><RowActions plan={p} {...actions} /></div></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function PlanCards({ plans, colors, actions }) {
    return (
        <ul className="space-y-3 md:hidden">
            {plans.map((p) => (
                <li key={p.id} className="rounded-lg border border-[#D8E0E8] bg-white p-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                        <Link href={`/lesson-plans/${p.id}`} className="font-medium text-[#17324D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]">
                            {p.topic}
                        </Link>
                        <StatusBadge status={p.status} label={p.status_label} />
                    </div>
                    <div className="mt-1.5"><SubjectChip subject={p.subject} colors={colors} /></div>
                    <p className="mt-2 text-sm text-[#607184]">
                        {formatDate(p.lesson_date)} · {sectionLabel(p.section)}
                        {p.resources_count > 0 && ` · ${p.resources_count} file${p.resources_count > 1 ? 's' : ''}`}
                    </p>
                    <div className="mt-2 flex justify-end border-t border-[#D8E0E8] pt-2"><RowActions plan={p} {...actions} /></div>
                </li>
            ))}
        </ul>
    );
}

/* ---------- page ---------- */

export default function LessonPlans({ academicYear, academicYears, plans, filters, stats, statuses, sections, subjects }) {
    const items = plans.data;
    const colors = useMemo(() => buildColors(subjects), [subjects]);

    const [search, setSearch] = useState(filters.search ?? '');
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const timer = useRef();
    useEffect(() => () => clearTimeout(timer.current), []);

    // Filters live in the URL and the server does the filtering, so they work across pages.
    const visit = (patch) => {
        const next = { ...filters, ...patch, academic_year_id: academicYear?.id };
        const params = Object.fromEntries(Object.entries(next).filter(([, v]) => v && v !== 'all'));
        router.get('/lesson-plans', params, { preserveState: true, preserveScroll: true, replace: true });
    };

    const onSearch = (value) => {
        setSearch(value);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => visit({ search: value }), 350);
    };

    const hasFilters = !!(filters.search || filters.subject_id || filters.section_id || filters.status);
    const clear = () => {
        setSearch('');
        router.get('/lesson-plans', { academic_year_id: academicYear?.id }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const duplicate = (plan) =>
        router.post(`/lesson-plans/${plan.id}/duplicate`, {}, {
            onSuccess: () => toast.success('Plan duplicated as a draft, set one week later.'),
        });

    const confirmDelete = () => {
        setDeleting(true);
        router.delete(`/lesson-plans/${toDelete.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Lesson plan deleted.');
                setToDelete(null);
            },
            onFinish: () => setDeleting(false),
        });
    };

    const actions = { onDuplicate: duplicate, onDelete: setToDelete };
    const status = filters.status ?? 'all';

    return (
      <AppLayout
  title="Lesson Plans"
  description="Create, reuse and print your daily lesson plans."
  actions={
    academicYear ? (
      <Button
        nativeButton={false}
        render={<Link href="/lesson-plans/create" />}
        className="w-full bg-[#247A73] text-white hover:bg-[#1d6560] sm:w-auto"
      >
        <FilePlus2 aria-hidden />
        <span className="sm:hidden">New plan</span>
        <span className="hidden sm:inline">New lesson plan</span>
      </Button>
    ) : (
      <Button disabled className="w-full sm:w-auto">
        <FilePlus2 aria-hidden />
        <span className="sm:hidden">New plan</span>
        <span className="hidden sm:inline">New lesson plan</span>
      </Button>
    )
  }
>
            <Head title="Lesson Plans" />

            {!academicYear ? (
                <div className="rounded-lg border border-dashed border-[#D8E0E8] bg-white p-8 text-center">
                    <p className="font-medium text-[#17324D]">No academic year is active.</p>
                    <p className="mt-1 text-sm text-[#607184]">Set up an academic year, sections, and subjects before writing lesson plans.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-end gap-3">
                        <div className="relative w-full sm:w-64">
                            <Label htmlFor="search" className="sr-only">Search lesson plans</Label>
                            <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-[#607184]" aria-hidden />
                            <Input id="search" placeholder="Search by topic" value={search} onChange={(e) => onSearch(e.target.value)} className="border-[#D8E0E8] bg-white pl-9" />
                        </div>
                        <div className="w-full sm:w-44">
                            <label htmlFor="f-subject" className="sr-only">Subject</label>
                            <select id="f-subject" className={selectCls} value={filters.subject_id ?? 'all'} onChange={(e) => visit({ subject_id: e.target.value })}>
                                <option value="all">All subjects</option>
                                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </div>
                        <div className="w-full sm:w-52">
                            <label htmlFor="f-section" className="sr-only">Section</label>
                            <select id="f-section" className={selectCls} value={filters.section_id ?? 'all'} onChange={(e) => visit({ section_id: e.target.value })}>
                                <option value="all">All sections</option>
                                {sections.map((s) => <option key={s.id} value={s.id}>{sectionLabel(s)}</option>)}
                            </select>
                        </div>
                        <div role="group" aria-label="Status" className="inline-flex rounded-md border border-[#D8E0E8] bg-white p-0.5">
                            {[['all', 'All'], ...Object.entries(statuses).map(([k, l]) => [k, k === 'draft' ? 'Drafts' : l])].map(([id, label]) => (
                                <button
                                    key={id} type="button" aria-pressed={status === id} onClick={() => visit({ status: id })}
                                    className={`rounded px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] ${
                                        status === id ? 'bg-[#247A73] text-white' : 'text-[#17324D] hover:bg-[#E8F3F1]'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        {academicYears.length > 1 && (
                            <div className="w-full sm:w-40">
                                <label htmlFor="f-year" className="sr-only">Academic year</label>
                                <select
                                    id="f-year" className={selectCls} value={academicYear.id}
                                    onChange={(e) => router.get('/lesson-plans', { academic_year_id: e.target.value }, { preserveScroll: true })}
                                >
                                    {academicYears.map((y) => <option key={y.id} value={y.id}>{y.name}{y.is_active ? ' (active)' : ''}</option>)}
                                </select>
                            </div>
                        )}
                    </div>

                    <p className="text-sm text-[#607184]" aria-live="polite">
                        Showing {plans.total} of {stats.total} plans · {stats.drafts} draft{stats.drafts === 1 ? '' : 's'} to finish
                    </p>

                    {items.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-[#D8E0E8] bg-white p-10 text-center">
                            <FileText className="mx-auto size-8 text-[#607184]" aria-hidden />
                            <p className="mt-2 font-medium text-[#17324D]">{stats.total === 0 ? 'No lesson plans yet' : 'No plans match your filters'}</p>
                            <p className="mt-1 text-sm text-[#607184]">
                                {stats.total === 0 ? 'Create your first lesson plan to get started.' : 'Try a different search or clear the filters.'}
                            </p>
                            <div className="mt-4 flex justify-center gap-2">
                                {hasFilters && <Button variant="outline" className="border-[#D8E0E8]" onClick={clear}>Clear filters</Button>}
                            <Button
                            nativeButton={false}
                            render={<Link href="/lesson-plans/create" />}
                            className="w-full bg-[#247A73] text-white hover:bg-[#1d6560] sm:w-auto"
                            >
                            <FilePlus2 aria-hidden />
                            <span className="sm:hidden">New plan</span>
                            <span className="hidden sm:inline">New lesson plan</span>
                            </Button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <PlanTable plans={items} colors={colors} actions={actions} />
                            <PlanCards plans={items} colors={colors} actions={actions} />
                        </>
                    )}

                    <Pagination paginator={plans} />
                </div>
            )}

            <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
                <DialogContent className="border-[#D8E0E8] bg-white text-[#17324D] sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete this lesson plan?</DialogTitle>
                        <DialogDescription className="text-[#607184]">
                            {toDelete && `“${toDelete.topic}” will be removed. Its attached materials stay in your library. This cannot be undone.`}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button variant="outline" className="border-[#D8E0E8]" onClick={() => setToDelete(null)}>Keep it</Button>
                        <Button onClick={confirmDelete} disabled={deleting} className="bg-[#C65353] text-white hover:bg-[#b04545]">
                            {deleting ? 'Deleting…' : 'Delete'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}