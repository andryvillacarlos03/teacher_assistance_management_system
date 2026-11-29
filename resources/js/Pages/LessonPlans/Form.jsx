import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Field, sectionLabel, selectCls, todayISO } from '@/components/planner/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/AppLayout';

/**
 * Used for both create (plan = null) and edit.
 * `defaults` carries optional prefill from the timetable: ?section_id=&subject_id=&lesson_date=
 */
export default function LessonPlanForm({ academicYear, plan, defaults, statuses, sections, subjects, resources }) {
    const isEdit = !!plan;

    const form = useForm({
        academic_year_id: academicYear.id,
        section_id: String(plan?.section_id ?? defaults?.section_id ?? ''),
        subject_id: String(plan?.subject_id ?? defaults?.subject_id ?? ''),
        lesson_date: plan?.lesson_date ?? defaults?.lesson_date ?? todayISO(),
        topic: plan?.topic ?? '',
        objectives: plan?.objectives ?? '',
        competencies: plan?.competencies ?? '',
        procedures: plan?.procedures ?? '',
        activities: plan?.activities ?? '',
        assessment: plan?.assessment ?? '',
        notes: plan?.notes ?? '',
        status: plan?.status ?? 'draft',
        resource_ids: plan?.resources?.map((r) => r.id) ?? [],
    });
    const { data, setData, errors, processing } = form;

    const [pickerSearch, setPickerSearch] = useState('');

    const section = sections.find((s) => String(s.id) === data.section_id);
    // The server requires the subject to belong to the section's grade level.
    const subjectOptions = section ? subjects.filter((s) => s.grade_level_id === section.grade_level_id) : [];

    const changeSection = (value) => {
        const next = sections.find((s) => String(s.id) === value);
        const stillValid = next && subjects.some(
            (s) => String(s.id) === data.subject_id && s.grade_level_id === next.grade_level_id,
        );
        setData((d) => ({ ...d, section_id: value, subject_id: stillValid ? d.subject_id : '' }));
    };

    const toggleResource = (id) =>
        setData('resource_ids', data.resource_ids.includes(id) ? data.resource_ids.filter((r) => r !== id) : [...data.resource_ids, id]);

    // Materials for the chosen subject come first
    const pickerItems = useMemo(() => {
        const q = pickerSearch.trim().toLowerCase();
        const sid = Number(data.subject_id) || null;
        return resources
            .filter((r) => !q || r.title.toLowerCase().includes(q))
            .sort((a, b) => Number(sid !== null && b.subject_id === sid) - Number(sid !== null && a.subject_id === sid) || a.title.localeCompare(b.title));
    }, [resources, pickerSearch, data.subject_id]);

    const submit = (e) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => toast.success(isEdit ? 'Lesson plan saved.' : 'Lesson plan created.'),
            onError: () => toast.error('Please fix the highlighted fields.'),
        };
        if (isEdit) form.put(`/lesson-plans/${plan.id}`, options);
        else form.post('/lesson-plans', options);
    };

    const resourceError = errors.resource_ids ?? Object.entries(errors).find(([k]) => k.startsWith('resource_ids.'))?.[1];
    const ta = 'min-h-28 border-[#D8E0E8] bg-white';
    const cancelHref = isEdit ? `/lesson-plans/${plan.id}` : '/lesson-plans';

    return (
        <AppLayout
            title={isEdit ? 'Edit lesson plan' : 'New lesson plan'}
            description="Draft now and finish later. Mark it completed when it is ready to teach."
            actions={
                <Button asChild variant="outline" className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1]">
                    <Link href={cancelHref}><ArrowLeft className="mr-2 size-4" aria-hidden />{isEdit ? 'Back to plan' : 'Back to list'}</Link>
                </Button>
            }
        >
            <Head title={isEdit ? 'Edit lesson plan' : 'New lesson plan'} />

            <form onSubmit={submit} noValidate className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-4 rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm lg:col-span-2">
                    <Field id="topic" label="Topic" error={errors.topic}>
                        <Input id="topic" value={data.topic} onChange={(e) => setData('topic', e.target.value)} placeholder="e.g. Adding Unlike Fractions" className="border-[#D8E0E8]" aria-invalid={!!errors.topic} />
                    </Field>
                    <Field id="objectives" label="Objectives" hint="What should learners be able to do by the end of the lesson?" error={errors.objectives}>
                        <Textarea id="objectives" className={ta} value={data.objectives} onChange={(e) => setData('objectives', e.target.value)} />
                    </Field>
                    <Field id="competencies" label="Competencies" hint="Learning competency from your curriculum guide." error={errors.competencies}>
                        <Textarea id="competencies" className={`${ta} min-h-20`} value={data.competencies} onChange={(e) => setData('competencies', e.target.value)} />
                    </Field>
                    <Field id="procedures" label="Procedures" hint="Step-by-step flow with time per step." error={errors.procedures}>
                        <Textarea id="procedures" className={`${ta} min-h-40`} value={data.procedures} onChange={(e) => setData('procedures', e.target.value)} />
                    </Field>
                    <Field id="activities" label="Activities" error={errors.activities}>
                        <Textarea id="activities" className={`${ta} min-h-20`} value={data.activities} onChange={(e) => setData('activities', e.target.value)} />
                    </Field>
                    <Field id="assessment" label="Assessment" hint="How will you check learning? (quiz, seatwork, oral questions)" error={errors.assessment}>
                        <Textarea id="assessment" className={`${ta} min-h-20`} value={data.assessment} onChange={(e) => setData('assessment', e.target.value)} />
                    </Field>
                    <Field id="notes" label="Notes (optional)" hint="Reminders for yourself. Not part of the lesson itself." error={errors.notes}>
                        <Textarea id="notes" className={`${ta} min-h-20`} value={data.notes} onChange={(e) => setData('notes', e.target.value)} />
                    </Field>
                </div>

                <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
                    <div className="space-y-4 rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm">
                        <Field id="date" label="Lesson date" error={errors.lesson_date}>
                            <Input id="date" type="date" value={data.lesson_date} onChange={(e) => setData('lesson_date', e.target.value)} className="border-[#D8E0E8]" />
                        </Field>
                        <Field id="section" label="Section" error={errors.section_id ?? errors.academic_year_id}>
                            <select id="section" className={selectCls} value={data.section_id} onChange={(e) => changeSection(e.target.value)}>
                                <option value="">Select section</option>
                                {sections.map((s) => <option key={s.id} value={s.id}>{sectionLabel(s)}</option>)}
                            </select>
                        </Field>
                        <Field id="subject" label="Subject" error={errors.subject_id}>
                            <select id="subject" className={selectCls} value={data.subject_id} disabled={!section} onChange={(e) => setData('subject_id', e.target.value)}>
                                <option value="">{section ? 'Select subject' : 'Choose a section first'}</option>
                                {subjectOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </Field>
                        <fieldset className="space-y-1.5">
                            <legend className="text-sm font-medium">Status</legend>
                            <div className="inline-flex rounded-md border border-[#D8E0E8] p-0.5">
                                {Object.entries(statuses).map(([key, label]) => (
                                    <button
                                        key={key} type="button" aria-pressed={data.status === key} onClick={() => setData('status', key)}
                                        className={`rounded px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] ${
                                            data.status === key ? 'bg-[#247A73] text-white' : 'text-[#17324D] hover:bg-[#E8F3F1]'
                                        }`}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>
                            {errors.status && <p className="text-sm text-[#C65353]">{errors.status}</p>}
                        </fieldset>
                    </div>

                    <fieldset className="rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm">
                        <legend className="px-1 text-sm font-medium">
                            Teaching materials{data.resource_ids.length > 0 && <span className="text-[#607184]"> · {data.resource_ids.length} selected</span>}
                        </legend>

                        {resources.length === 0 ? (
                            <p className="mt-1 text-sm text-[#607184]">
                                Your library is empty. <Link href="/materials" className="font-medium text-[#247A73] underline">Upload a material</Link> first.
                            </p>
                        ) : (
                            <>
                                <label htmlFor="picker-search" className="sr-only">Search materials</label>
                                <Input id="picker-search" placeholder="Search materials" value={pickerSearch} onChange={(e) => setPickerSearch(e.target.value)} className="mt-1 h-8 border-[#D8E0E8]" />
                                <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto">
                                    {pickerItems.map((r) => (
                                        <li key={r.id}>
                                            <label className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1.5 text-sm hover:bg-[#E8F3F1]">
                                                <input
                                                    type="checkbox" className="mt-0.5 size-4 accent-[#247A73]"
                                                    checked={data.resource_ids.includes(r.id)} onChange={() => toggleResource(r.id)}
                                                />
                                                <span className="min-w-0">
                                                    <span className="block truncate text-[#17324D]">{r.title}</span>
                                                    <span className="text-xs text-[#607184]">{r.category_label} · {(r.extension ?? '').toUpperCase()}</span>
                                                </span>
                                            </label>
                                        </li>
                                    ))}
                                    {pickerItems.length === 0 && <li className="px-1.5 py-2 text-sm text-[#607184]">No materials match.</li>}
                                </ul>
                            </>
                        )}
                        {resourceError && <p className="mt-2 text-sm text-[#C65353]">{resourceError}</p>}
                    </fieldset>

                    <div className="flex gap-2">
                        <Button asChild type="button" variant="outline" className="flex-1 border-[#D8E0E8]">
                            <Link href={cancelHref}>Cancel</Link>
                        </Button>
                        <Button type="submit" disabled={processing} className="flex-1 bg-[#247A73] text-white hover:bg-[#1d6560]">
                            {processing ? 'Saving…' : 'Save plan'}
                        </Button>
                    </div>
                </div>
            </form>
        </AppLayout>
    );
}