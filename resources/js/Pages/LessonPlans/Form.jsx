import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Field, sectionLabel, selectCls, todayISO } from '@/components/planner/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/AppLayout';

/* ---------- helpers ---------- */

const STANDARD_STAGES = [
    'preparation', 'motivation', 'presentation', 'practice',
    'application', 'generalization', 'evaluation', 'assignment',
];

// Client-side keys keep React lists stable and let assessments point at objectives
// that are not saved yet. They are stripped before the request is sent.
let counter = 0;
const newKey = (prefix) => `${prefix}-new-${++counter}`;

const blankObjective = () => ({ _key: newKey('o'), domain: 'cognitive', description: '', mastery_percentage: 75, success_indicator: '' });
const blankStage = (stage = 'preparation') => ({ _key: newKey('s'), stage, title: '', teacher_activity: '', learner_activity: '', guide_questions: '', duration_minutes: '' });
const blankAssessment = () => ({ _key: newKey('a'), type: 'quiz', title: '', instructions: '', is_group: false, objective_key: '', total_points: '', items: [], rubric: [] });
const blankItem = () => ({ _key: newKey('i'), question: '', answer: '', points: 1 });
const blankCriterion = () => ({ _key: newKey('r'), criterion: '', max: 1 });

const sum = (list, key) => list.reduce((t, r) => t + (Number(r[key]) || 0), 0);

/** Turns the form state into the shape LessonPlanRequest expects. */
function buildPayload(d) {
    const objectiveKeys = d.learning_objectives.map((o) => o._key);

    return {
        ...d,
        learning_objectives: d.learning_objectives.map(({ _key, ...o }) => o),
        procedure_stages: d.procedure_stages.map(({ _key, ...s }) => s),
        assessments: d.assessments.map(({ _key, objective_key, items, rubric, total_points, ...a }) => {
            const index = objectiveKeys.indexOf(objective_key);
            // Items are totalled by the server; a rubric is totalled here so the two never disagree.
            const fromRubric = !items.length && rubric.length ? sum(rubric, 'max') : null;

            return {
                ...a,
                objective_index: index >= 0 ? index : null,
                total_points: fromRubric ?? total_points,
                items: items.map(({ _key: k, ...it }) => it),
                rubric: rubric.map(({ _key: k, ...r }) => r),
            };
        }),
    };
}

/* ---------- small building blocks ---------- */

function Section({ title, hint, aside, children }) {
    return (
        <section className="space-y-4 rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h3 className="font-semibold text-[#17324D]">{title}</h3>
                    {hint && <p className="text-sm text-[#607184]">{hint}</p>}
                </div>
                {aside}
            </div>
            {children}
        </section>
    );
}

function RowToolbar({ label, index, count, onMove, onRemove }) {
    const btn = 'size-8 text-[#607184] hover:bg-[#E8F3F1]';
    return (
        <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-[#17324D]">{label}</p>
            <div className="flex gap-0.5">
                <Button type="button" variant="ghost" size="icon" className={btn} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${label} up`}>
                    <ChevronUp aria-hidden />
                </Button>
                <Button type="button" variant="ghost" size="icon" className={btn} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${label} down`}>
                    <ChevronDown aria-hidden />
                </Button>
                <Button type="button" variant="ghost" size="icon" className="size-8 text-[#C65353] hover:bg-[#F9E6E6]" onClick={onRemove} aria-label={`Remove ${label}`}>
                    <Trash2 aria-hidden />
                </Button>
            </div>
        </div>
    );
}

function AddButton({ onClick, children }) {
    return (
        <Button type="button" variant="outline" onClick={onClick} className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1]">
            <Plus aria-hidden />{children}
        </Button>
    );
}

const rowCard = 'space-y-3 rounded-md border border-[#D8E0E8] bg-[#F8FAFC] p-3';
const ta = 'min-h-20 border-[#D8E0E8] bg-white';

/* ---------- repeatable rows ---------- */

function ObjectiveRow({ o, index, count, errors, domainOptions, patch, onMove, onRemove }) {
    const err = (k) => errors[`learning_objectives.${index}.${k}`];
    const id = `obj-${o._key}`;
    return (
        <li className={rowCard}>
            <RowToolbar label={`Objective ${index + 1}`} index={index} count={count} onMove={onMove} onRemove={onRemove} />
            <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
                <Field id={`${id}-domain`} label="Type" error={err('domain')}>
                    <select id={`${id}-domain`} className={selectCls} value={o.domain} onChange={(e) => patch({ domain: e.target.value })}>
                        {Object.entries(domainOptions).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                </Field>
                <Field id={`${id}-mastery`} label="Mastery %" error={err('mastery_percentage')}>
                    <Input id={`${id}-mastery`} type="number" min="0" max="100" value={o.mastery_percentage} onChange={(e) => patch({ mastery_percentage: e.target.value })} className="border-[#D8E0E8] bg-white" />
                </Field>
            </div>
            <Field id={`${id}-desc`} label="Objective" error={err('description')}>
                <Textarea id={`${id}-desc`} className={ta} value={o.description} onChange={(e) => patch({ description: e.target.value })} aria-invalid={!!err('description')} />
            </Field>
            <Field id={`${id}-indicator`} label="Success indicator" hint="How will you know it was met?" error={err('success_indicator')}>
                <Input id={`${id}-indicator`} value={o.success_indicator} onChange={(e) => patch({ success_indicator: e.target.value })} className="border-[#D8E0E8] bg-white" />
            </Field>
        </li>
    );
}

function StageRow({ s, index, count, errors, stageOptions, patch, onMove, onRemove }) {
    const err = (k) => errors[`procedure_stages.${index}.${k}`];
    const id = `stage-${s._key}`;
    return (
        <li className={rowCard}>
            <RowToolbar label={`Stage ${index + 1}`} index={index} count={count} onMove={onMove} onRemove={onRemove} />
            <div className="grid gap-3 sm:grid-cols-[1fr_1fr_7rem]">
                <Field id={`${id}-stage`} label="Stage" error={err('stage')}>
                    <select id={`${id}-stage`} className={selectCls} value={s.stage} onChange={(e) => patch({ stage: e.target.value })}>
                        {Object.entries(stageOptions).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                </Field>
                <Field id={`${id}-title`} label="Activity name" error={err('title')}>
                    <Input id={`${id}-title`} value={s.title} onChange={(e) => patch({ title: e.target.value })} className="border-[#D8E0E8] bg-white" />
                </Field>
                <Field id={`${id}-min`} label="Minutes" error={err('duration_minutes')}>
                    <Input id={`${id}-min`} type="number" min="1" max="480" value={s.duration_minutes} onChange={(e) => patch({ duration_minutes: e.target.value })} className="border-[#D8E0E8] bg-white" />
                </Field>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
                <Field id={`${id}-teacher`} label="Teacher activity" error={err('teacher_activity')}>
                    <Textarea id={`${id}-teacher`} className={ta} value={s.teacher_activity} onChange={(e) => patch({ teacher_activity: e.target.value })} />
                </Field>
                <Field id={`${id}-learner`} label="Learner activity" error={err('learner_activity')}>
                    <Textarea id={`${id}-learner`} className={ta} value={s.learner_activity} onChange={(e) => patch({ learner_activity: e.target.value })} />
                </Field>
            </div>
            <Field id={`${id}-guide`} label="Guide questions" hint="One question per line." error={err('guide_questions')}>
                <Textarea id={`${id}-guide`} className={ta} value={s.guide_questions} onChange={(e) => patch({ guide_questions: e.target.value })} />
            </Field>
        </li>
    );
}

function AssessmentRow({ a, index, count, errors, objectiveOptions, typeOptions, edit, onMove, onRemove }) {
    const err = (k) => errors[`assessments.${index}.${k}`];
    const id = `asm-${a._key}`;

    const hasItems = a.items.length > 0;
    const hasRubric = a.rubric.length > 0;
    const derivedTotal = hasItems ? sum(a.items, 'points') : hasRubric ? sum(a.rubric, 'max') : null;

    const patchItem = (n, patch) => edit((row) => ({ items: row.items.map((it, m) => (m === n ? { ...it, ...patch } : it)) }));
    const patchCriterion = (n, patch) => edit((row) => ({ rubric: row.rubric.map((r, m) => (m === n ? { ...r, ...patch } : r)) }));

    return (
        <li className={rowCard}>
            <RowToolbar label={`Assessment ${index + 1}`} index={index} count={count} onMove={onMove} onRemove={onRemove} />

            <div className="grid gap-3 sm:grid-cols-2">
                <Field id={`${id}-type`} label="Type" error={err('type')}>
                    <select id={`${id}-type`} className={selectCls} value={a.type} onChange={(e) => edit(() => ({ type: e.target.value }))}>
                        {Object.entries(typeOptions).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                    </select>
                </Field>
                <Field id={`${id}-objective`} label="Measures objective" error={err('objective_index')}>
                    <select
                        id={`${id}-objective`} className={selectCls}
                        value={objectiveOptions.some((o) => o.key === a.objective_key) ? a.objective_key : ''}
                        onChange={(e) => edit(() => ({ objective_key: e.target.value }))}
                    >
                        <option value="">{objectiveOptions.length ? 'Not linked' : 'Add an objective first'}</option>
                        {objectiveOptions.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
                    </select>
                </Field>
            </div>

            <Field id={`${id}-title`} label="Title" error={err('title')}>
                <Input id={`${id}-title`} value={a.title} onChange={(e) => edit(() => ({ title: e.target.value }))} className="border-[#D8E0E8] bg-white" />
            </Field>
            <Field id={`${id}-instructions`} label="Instructions" error={err('instructions')}>
                <Textarea id={`${id}-instructions`} className={ta} value={a.instructions} onChange={(e) => edit(() => ({ instructions: e.target.value }))} />
            </Field>

            <div className="flex flex-wrap items-end gap-4">
                <label className="flex items-center gap-2 text-sm text-[#17324D]">
                    <input type="checkbox" className="size-4 accent-[#247A73]" checked={a.is_group} onChange={(e) => edit(() => ({ is_group: e.target.checked }))} />
                    Group activity
                </label>
                <div className="w-32">
                    <Field
                        id={`${id}-total`} label="Total points"
                        hint={derivedTotal !== null ? (hasItems ? 'From questions' : 'From rubric') : undefined}
                        error={err('total_points')}
                    >
                        <Input
                            id={`${id}-total`} type="number" min="0"
                            value={derivedTotal ?? a.total_points} disabled={derivedTotal !== null}
                            onChange={(e) => edit(() => ({ total_points: e.target.value }))}
                            className="border-[#D8E0E8] bg-white"
                        />
                    </Field>
                </div>
            </div>

            {/* Questions */}
            <div className="space-y-2">
                <p className="text-sm font-medium text-[#17324D]">Questions <span className="font-normal text-[#607184]">(optional, for quizzes and seatwork)</span></p>
                {err('items') && <p className="text-sm text-[#C65353]">{err('items')}</p>}
                {a.items.map((it, n) => (
                    <div key={it._key} className="space-y-2 rounded border border-[#D8E0E8] bg-white p-2">
                        <div className="flex items-start gap-2">
                            <div className="min-w-0 flex-1">
                                <label htmlFor={`${id}-q${n}`} className="sr-only">Question {n + 1}</label>
                                <Textarea id={`${id}-q${n}`} placeholder={`Question ${n + 1}`} className="min-h-14 border-[#D8E0E8]" value={it.question} onChange={(e) => patchItem(n, { question: e.target.value })} aria-invalid={!!err(`items.${n}.question`)} />
                            </div>
                            <Button type="button" variant="ghost" size="icon" className="size-8 text-[#C65353] hover:bg-[#F9E6E6]" aria-label={`Remove question ${n + 1}`} onClick={() => edit((row) => ({ items: row.items.filter((_, m) => m !== n) }))}>
                                <Trash2 aria-hidden />
                            </Button>
                        </div>
                        <div className="grid grid-cols-[1fr_5rem] gap-2">
                            <div>
                                <label htmlFor={`${id}-a${n}`} className="sr-only">Answer {n + 1}</label>
                                <Input id={`${id}-a${n}`} placeholder="Answer" className="border-[#D8E0E8]" value={it.answer} onChange={(e) => patchItem(n, { answer: e.target.value })} />
                            </div>
                            <div>
                                <label htmlFor={`${id}-p${n}`} className="sr-only">Points {n + 1}</label>
                                <Input id={`${id}-p${n}`} type="number" min="0" placeholder="Pts" className="border-[#D8E0E8]" value={it.points} onChange={(e) => patchItem(n, { points: e.target.value })} />
                            </div>
                        </div>
                        {err(`items.${n}.question`) && <p className="text-sm text-[#C65353]">{err(`items.${n}.question`)}</p>}
                    </div>
                ))}
                <Button type="button" variant="ghost" size="sm" onClick={() => edit((row) => ({ items: [...row.items, blankItem()] }))} className="text-[#247A73] hover:bg-[#E8F3F1]">
                    <Plus aria-hidden />Add question
                </Button>
            </div>

            {/* Rubric */}
            <div className="space-y-2">
                <p className="text-sm font-medium text-[#17324D]">Rubric <span className="font-normal text-[#607184]">(optional)</span></p>
                {err('rubric') && <p className="text-sm text-[#C65353]">{err('rubric')}</p>}
                {a.rubric.map((r, n) => (
                    <div key={r._key} className="grid grid-cols-[1fr_5rem_auto] items-center gap-2">
                        <div>
                            <label htmlFor={`${id}-rc${n}`} className="sr-only">Criterion {n + 1}</label>
                            <Input id={`${id}-rc${n}`} placeholder="Criterion" className="border-[#D8E0E8] bg-white" value={r.criterion} onChange={(e) => patchCriterion(n, { criterion: e.target.value })} aria-invalid={!!err(`rubric.${n}.criterion`)} />
                        </div>
                        <div>
                            <label htmlFor={`${id}-rm${n}`} className="sr-only">Max points {n + 1}</label>
                            <Input id={`${id}-rm${n}`} type="number" min="1" placeholder="Max" className="border-[#D8E0E8] bg-white" value={r.max} onChange={(e) => patchCriterion(n, { max: e.target.value })} />
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="size-8 text-[#C65353] hover:bg-[#F9E6E6]" aria-label={`Remove criterion ${n + 1}`} onClick={() => edit((row) => ({ rubric: row.rubric.filter((_, m) => m !== n) }))}>
                            <Trash2 aria-hidden />
                        </Button>
                    </div>
                ))}
                <Button type="button" variant="ghost" size="sm" onClick={() => edit((row) => ({ rubric: [...row.rubric, blankCriterion()] }))} className="text-[#247A73] hover:bg-[#E8F3F1]">
                    <Plus aria-hidden />Add criterion
                </Button>
            </div>
        </li>
    );
}

/* ---------- page ---------- */

/**
 * Used for both create (plan = null) and edit.
 * `defaults` carries optional prefill from the timetable: ?section_id=&subject_id=&lesson_date=
 */
export default function LessonPlanForm({
    academicYear, plan, defaults, statuses, formatOptions = {}, domainOptions = {}, stageOptions = {},
    assessmentTypeOptions = {}, sections, gradingPeriods = [], subjects, resources,
}) {
    const isEdit = !!plan;
    const lessonDate = plan?.lesson_date ?? defaults?.lesson_date ?? todayISO();

    // Pre-select the grading period that contains the lesson date (new plans only).
    const periodForDate = gradingPeriods.find((g) => g.start_date && g.end_date
        && String(g.start_date).slice(0, 10) <= lessonDate && lessonDate <= String(g.end_date).slice(0, 10));

    const savedObjectives = plan?.learning_objectives ?? [];

    const form = useForm({
        academic_year_id: academicYear.id,
        grading_period_id: String(plan?.grading_period_id ?? (isEdit ? '' : periodForDate?.id ?? '')),
        section_id: String(plan?.section_id ?? defaults?.section_id ?? ''),
        subject_id: String(plan?.subject_id ?? defaults?.subject_id ?? ''),
        lesson_date: lessonDate,
        topic: plan?.topic ?? '',
        duration_minutes: plan?.duration_minutes ?? '',
        format: plan?.format ?? 'semi_detailed',
        status: plan?.status ?? 'draft',

        competency_code: plan?.competency_code ?? '',
        competencies: plan?.competencies ?? '',
        reference_sources: plan?.reference_sources ?? '',
        materials: plan?.materials ?? '',
        values_integration: plan?.values_integration ?? '',
        assignment: plan?.assignment ?? '',
        notes: plan?.notes ?? '',

        // Earlier free-text fields; only shown below when an older plan still has content.
        objectives: plan?.objectives ?? '',
        procedures: plan?.procedures ?? '',
        activities: plan?.activities ?? '',
        assessment: plan?.assessment ?? '',

        learning_objectives: savedObjectives.map((o) => ({
            _key: `db-o-${o.id}`, id: o.id, domain: o.domain, description: o.description ?? '',
            mastery_percentage: o.mastery_percentage ?? '', success_indicator: o.success_indicator ?? '',
        })),
        procedure_stages: (plan?.procedure_stages ?? []).map((s) => ({
            _key: `db-s-${s.id}`, id: s.id, stage: s.stage, title: s.title ?? '',
            teacher_activity: s.teacher_activity ?? '', learner_activity: s.learner_activity ?? '',
            guide_questions: s.guide_questions ?? '', duration_minutes: s.duration_minutes ?? '',
        })),
        assessments: (plan?.assessments ?? []).map((a) => ({
            _key: `db-a-${a.id}`, id: a.id, type: a.type, title: a.title ?? '', instructions: a.instructions ?? '',
            is_group: !!a.is_group, total_points: a.total_points ?? '',
            objective_key: savedObjectives.some((o) => o.id === a.lesson_plan_objective_id) ? `db-o-${a.lesson_plan_objective_id}` : '',
            items: (a.items ?? []).map((it, n) => ({ _key: `db-i-${a.id}-${n}`, question: it.question ?? '', answer: it.answer ?? '', points: it.points ?? '' })),
            rubric: (a.rubric ?? []).map((r, n) => ({ _key: `db-r-${a.id}-${n}`, criterion: r.criterion ?? '', max: r.max ?? '' })),
        })),

        resources: (plan?.resources ?? []).map((r) => ({ id: r.id, usage_note: r.pivot?.usage_note ?? '' })),
    });
    const { data, setData, errors, processing } = form;

    const [pickerSearch, setPickerSearch] = useState('');

    /* ----- list helpers ----- */
    const setList = (field, fn) => setData((d) => ({ ...d, [field]: fn(d[field]) }));
    const addRow = (field, row) => setList(field, (l) => [...l, row]);
    const removeRow = (field, i) => setList(field, (l) => l.filter((_, n) => n !== i));
    const patchRow = (field, i, patch) => setList(field, (l) => l.map((r, n) => (n === i ? { ...r, ...patch } : r)));
    const moveRow = (field, i, dir) => setList(field, (l) => {
        const j = i + dir;
        if (j < 0 || j >= l.length) return l;
        const copy = [...l];
        [copy[i], copy[j]] = [copy[j], copy[i]];
        return copy;
    });
    const editAssessment = (i, fn) => setList('assessments', (l) => l.map((a, n) => (n === i ? { ...a, ...fn(a) } : a)));

    /* ----- section / subject ----- */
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

    /* ----- objectives, time ----- */
    const objectiveOptions = data.learning_objectives.map((o, n) => ({
        key: o._key,
        label: `Objective ${n + 1}${o.description ? `: ${o.description.slice(0, 60)}${o.description.length > 60 ? '…' : ''}` : ''}`,
    }));

    const planned = sum(data.procedure_stages, 'duration_minutes');
    const total = Number(data.duration_minutes) || 0;
    const over = total > 0 && planned > total;

    /* ----- teaching materials ----- */
    const selectedIds = data.resources.map((r) => r.id);
    const toggleResource = (id) =>
        setList('resources', (l) => (l.some((r) => r.id === id) ? l.filter((r) => r.id !== id) : [...l, { id, usage_note: '' }]));
    const patchResource = (id, usage_note) =>
        setList('resources', (l) => l.map((r) => (r.id === id ? { ...r, usage_note } : r)));

    // Materials for the chosen subject come first
    const pickerItems = useMemo(() => {
        const q = pickerSearch.trim().toLowerCase();
        const sid = Number(data.subject_id) || null;
        return resources
            .filter((r) => !q || r.title.toLowerCase().includes(q))
            .sort((a, b) => Number(sid !== null && b.subject_id === sid) - Number(sid !== null && a.subject_id === sid) || a.title.localeCompare(b.title));
    }, [resources, pickerSearch, data.subject_id]);

    const resourceError = errors.resources ?? Object.entries(errors).find(([k]) => k.startsWith('resources.'))?.[1];

    /* ----- submit ----- */
    const submit = (e) => {
        e.preventDefault();
        form.transform(buildPayload);
        const options = {
            preserveScroll: true,
            onSuccess: () => toast.success(isEdit ? 'Lesson plan saved.' : 'Lesson plan created.'),
            onError: () => toast.error('Please fix the highlighted fields.'),
        };
        if (isEdit) form.put(`/lesson-plans/${plan.id}`, options);
        else form.post('/lesson-plans', options);
    };

    const hasLegacy = isEdit && ['objectives', 'procedures', 'activities', 'assessment'].some((k) => (plan[k] ?? '').trim());
    const cancelHref = isEdit ? `/lesson-plans/${plan.id}` : '/lesson-plans';

    return (
        <AppLayout
            title={isEdit ? 'Edit lesson plan' : 'New lesson plan'}
            description="Draft now and finish later. Mark it completed when it is ready to teach."
            actions={
                <Button
                    nativeButton={false}
                    render={<Link href={cancelHref} />}
                    variant="outline"
                    className="w-full border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1] sm:w-auto"
                >
                    <ArrowLeft aria-hidden />{isEdit ? 'Back to plan' : 'Back to list'}
                </Button>
            }
        >
            <Head title={isEdit ? 'Edit lesson plan' : 'New lesson plan'} />

            <form onSubmit={submit} noValidate className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                    {/* Basics */}
                    <Section title="Lesson basics">
                        <Field id="topic" label="Topic" error={errors.topic}>
                            <Input id="topic" value={data.topic} onChange={(e) => setData('topic', e.target.value)} placeholder="e.g. Konsepto ng Bansa at ang Apat na Elemento Nito" className="border-[#D8E0E8]" aria-invalid={!!errors.topic} />
                        </Field>
                        <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
                            <Field id="competency_code" label="Competency code" error={errors.competency_code}>
                                <Input id="competency_code" value={data.competency_code} onChange={(e) => setData('competency_code', e.target.value)} className="border-[#D8E0E8]" />
                            </Field>
                            <Field id="competencies" label="Competency" hint="Learning competency from your curriculum guide." error={errors.competencies}>
                                <Textarea id="competencies" className={ta} value={data.competencies} onChange={(e) => setData('competencies', e.target.value)} />
                            </Field>
                        </div>
                        <Field id="reference_sources" label="References" error={errors.reference_sources}>
                            <Textarea id="reference_sources" className={ta} value={data.reference_sources} onChange={(e) => setData('reference_sources', e.target.value)} />
                        </Field>
                        <Field id="materials" label="Materials needed" hint="Supplies and visuals for this lesson. Attach files in the side panel." error={errors.materials}>
                            <Textarea id="materials" className={ta} value={data.materials} onChange={(e) => setData('materials', e.target.value)} />
                        </Field>
                        <Field id="values_integration" label="Values integration" error={errors.values_integration}>
                            <Textarea id="values_integration" className={ta} value={data.values_integration} onChange={(e) => setData('values_integration', e.target.value)} />
                        </Field>
                    </Section>

                    {/* Objectives */}
                    <Section
                        title="Learning objectives"
                        hint="Write what learners can do, and how you will know."
                        aside={data.learning_objectives.length > 0 && data.learning_objectives.length < 10 && (
                            <AddButton onClick={() => addRow('learning_objectives', blankObjective())}>Add objective</AddButton>
                        )}
                    >
                        {errors.learning_objectives && <p className="text-sm text-[#C65353]">{errors.learning_objectives}</p>}
                        {data.learning_objectives.length === 0 ? (
                            <div className="rounded-md border border-dashed border-[#D8E0E8] p-6 text-center">
                                <p className="text-sm text-[#607184]">No objectives yet.</p>
                                <div className="mt-3"><AddButton onClick={() => addRow('learning_objectives', blankObjective())}>Add objective</AddButton></div>
                            </div>
                        ) : (
                            <ol className="space-y-3">
                                {data.learning_objectives.map((o, i) => (
                                    <ObjectiveRow
                                        key={o._key} o={o} index={i} count={data.learning_objectives.length}
                                        errors={errors} domainOptions={domainOptions}
                                        patch={(p) => patchRow('learning_objectives', i, p)}
                                        onMove={(dir) => moveRow('learning_objectives', i, dir)}
                                        onRemove={() => removeRow('learning_objectives', i)}
                                    />
                                ))}
                            </ol>
                        )}
                    </Section>

                    {/* Procedure */}
                    <Section
                        title="Procedure"
                        hint="The lesson flow, stage by stage, with minutes for each."
                        aside={data.procedure_stages.length > 0 && (
                            <p className={`text-sm font-medium ${over ? 'text-[#C58A2B]' : 'text-[#607184]'}`}>Total: {planned} min</p>
                        )}
                    >
                        {errors.procedure_stages && <p className="text-sm text-[#C65353]">{errors.procedure_stages}</p>}
                        {data.procedure_stages.length === 0 ? (
                            <div className="rounded-md border border-dashed border-[#D8E0E8] p-6 text-center">
                                <p className="text-sm text-[#607184]">No stages yet.</p>
                                <div className="mt-3 flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center">
                                    <AddButton onClick={() => setData('procedure_stages', STANDARD_STAGES.map((st) => blankStage(st)))}>Use standard stages</AddButton>
                                    <AddButton onClick={() => addRow('procedure_stages', blankStage())}>Add one stage</AddButton>
                                </div>
                            </div>
                        ) : (
                            <>
                                <ol className="space-y-3">
                                    {data.procedure_stages.map((s, i) => (
                                        <StageRow
                                            key={s._key} s={s} index={i} count={data.procedure_stages.length}
                                            errors={errors} stageOptions={stageOptions}
                                            patch={(p) => patchRow('procedure_stages', i, p)}
                                            onMove={(dir) => moveRow('procedure_stages', i, dir)}
                                            onRemove={() => removeRow('procedure_stages', i)}
                                        />
                                    ))}
                                </ol>
                                {data.procedure_stages.length < 20 && (
                                    <AddButton onClick={() => addRow('procedure_stages', blankStage('discussion'))}>Add stage</AddButton>
                                )}
                            </>
                        )}
                    </Section>

                    {/* Assessments */}
                    <Section
                        title="Assessment"
                        hint="Link each assessment to the objective it measures."
                        aside={data.assessments.length > 0 && data.assessments.length < 10 && (
                            <AddButton onClick={() => addRow('assessments', blankAssessment())}>Add assessment</AddButton>
                        )}
                    >
                        {errors.assessments && <p className="text-sm text-[#C65353]">{errors.assessments}</p>}
                        {data.assessments.length === 0 ? (
                            <div className="rounded-md border border-dashed border-[#D8E0E8] p-6 text-center">
                                <p className="text-sm text-[#607184]">No assessments yet.</p>
                                <div className="mt-3"><AddButton onClick={() => addRow('assessments', blankAssessment())}>Add assessment</AddButton></div>
                            </div>
                        ) : (
                            <ol className="space-y-3">
                                {data.assessments.map((a, i) => (
                                    <AssessmentRow
                                        key={a._key} a={a} index={i} count={data.assessments.length}
                                        errors={errors} objectiveOptions={objectiveOptions} typeOptions={assessmentTypeOptions}
                                        edit={(fn) => editAssessment(i, fn)}
                                        onMove={(dir) => moveRow('assessments', i, dir)}
                                        onRemove={() => removeRow('assessments', i)}
                                    />
                                ))}
                            </ol>
                        )}
                    </Section>

                    {/* Assignment and notes */}
                    <Section title="Assignment and notes">
                        <Field id="assignment" label="Assignment (Takdang-Aralin)" error={errors.assignment}>
                            <Textarea id="assignment" className={ta} value={data.assignment} onChange={(e) => setData('assignment', e.target.value)} />
                        </Field>
                        <Field id="notes" label="Notes (optional)" hint="Reminders for yourself. Not part of the lesson itself." error={errors.notes}>
                            <Textarea id="notes" className={ta} value={data.notes} onChange={(e) => setData('notes', e.target.value)} />
                        </Field>
                    </Section>

                    {hasLegacy && (
                        <details className="rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm">
                            <summary className="cursor-pointer text-sm font-medium text-[#17324D]">Earlier free-text content</summary>
                            <p className="mt-2 text-sm text-[#607184]">This plan was written before the structured sections. Move what you need into them, then clear it here.</p>
                            <div className="mt-3 space-y-4">
                                {[['objectives', 'Objectives'], ['procedures', 'Procedures'], ['activities', 'Activities'], ['assessment', 'Assessment']].map(([k, label]) => (
                                    <Field key={k} id={`legacy-${k}`} label={label} error={errors[k]}>
                                        <Textarea id={`legacy-${k}`} className={ta} value={data[k]} onChange={(e) => setData(k, e.target.value)} />
                                    </Field>
                                ))}
                            </div>
                        </details>
                    )}
                </div>

                {/* Side panel */}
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
                        {gradingPeriods.length > 0 && (
                            <Field id="grading_period" label="Grading period" error={errors.grading_period_id}>
                                <select id="grading_period" className={selectCls} value={data.grading_period_id} onChange={(e) => setData('grading_period_id', e.target.value)}>
                                    <option value="">None</option>
                                    {gradingPeriods.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                                </select>
                            </Field>
                        )}
                        <div className="grid grid-cols-2 gap-3">
                            <Field id="duration" label="Minutes" error={errors.duration_minutes}>
                                <Input id="duration" type="number" min="1" max="480" value={data.duration_minutes} onChange={(e) => setData('duration_minutes', e.target.value)} className="border-[#D8E0E8]" />
                            </Field>
                            <Field id="format" label="Format" error={errors.format}>
                                <select id="format" className={selectCls} value={data.format} onChange={(e) => setData('format', e.target.value)}>
                                    {Object.entries(formatOptions).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                                </select>
                            </Field>
                        </div>
                        <fieldset className="space-y-1.5">
                            <legend className="text-sm font-medium">Status</legend>
                            <div className="flex w-full rounded-md border border-[#D8E0E8] p-0.5 sm:inline-flex sm:w-auto">
                                {Object.entries(statuses).map(([key, label]) => (
                                    <button
                                        key={key} type="button" aria-pressed={data.status === key} onClick={() => setData('status', key)}
                                        className={`flex-1 rounded px-3 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] sm:flex-none ${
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

                    {/* Planned time */}
                    <div role="status" aria-live="polite" className="rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm">
                        <p className="text-sm font-medium text-[#17324D]">Planned time</p>
                        <p className={`mt-1 text-lg font-semibold ${over ? 'text-[#C58A2B]' : 'text-[#17324D]'}`}>
                            {planned}{total ? ` / ${total}` : ''} min
                        </p>
                        {total > 0 && (
                            <div className="mt-2 h-2 rounded-full bg-[#E8F3F1]" aria-hidden>
                                <div className={`h-2 rounded-full ${over ? 'bg-[#C58A2B]' : 'bg-[#247A73]'}`} style={{ width: `${Math.min(100, (planned / total) * 100)}%` }} />
                            </div>
                        )}
                        <p className="mt-2 text-xs text-[#607184]">
                            {!total ? 'Enter the lesson minutes to compare.'
                                : over ? `${planned - total} min over the lesson time. Shorten a stage or split the lesson.`
                                    : `${total - planned} min left.`}
                        </p>
                    </div>

                    {/* Teaching materials */}
                    <fieldset className="rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm">
                        <legend className="px-1 text-sm font-medium">
                            Teaching materials{selectedIds.length > 0 && <span className="text-[#607184]"> · {selectedIds.length} selected</span>}
                        </legend>

                        {resources.length === 0 ? (
                            <p className="mt-1 text-sm text-[#607184]">
                                Your library is empty. <Link href="/materials" className="font-medium text-[#247A73] underline">Upload a material</Link> first.
                            </p>
                        ) : (
                            <>
                                <label htmlFor="picker-search" className="sr-only">Search materials</label>
                                <Input id="picker-search" placeholder="Search materials" value={pickerSearch} onChange={(e) => setPickerSearch(e.target.value)} className="mt-1 h-8 border-[#D8E0E8]" />
                                <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto">
                                    {pickerItems.map((r) => {
                                        const picked = data.resources.find((x) => x.id === r.id);
                                        return (
                                            <li key={r.id}>
                                                <label className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1.5 text-sm hover:bg-[#E8F3F1]">
                                                    <input
                                                        type="checkbox" className="mt-0.5 size-4 accent-[#247A73]"
                                                        checked={!!picked} onChange={() => toggleResource(r.id)}
                                                    />
                                                    <span className="min-w-0">
                                                        <span className="block truncate text-[#17324D]">{r.title}</span>
                                                        <span className="text-xs text-[#607184]">{r.category_label} · {(r.extension ?? '').toUpperCase()}</span>
                                                    </span>
                                                </label>
                                                {picked && (
                                                    <div className="px-1.5 pb-1.5 pl-7">
                                                        <label htmlFor={`note-${r.id}`} className="sr-only">How you will use {r.title}</label>
                                                        <Input
                                                            id={`note-${r.id}`} placeholder="How will you use it? (optional)"
                                                            value={picked.usage_note} onChange={(e) => patchResource(r.id, e.target.value)}
                                                            className="h-8 border-[#D8E0E8] text-sm"
                                                        />
                                                    </div>
                                                )}
                                            </li>
                                        );
                                    })}
                                    {pickerItems.length === 0 && <li className="px-1.5 py-2 text-sm text-[#607184]">No materials match.</li>}
                                </ul>
                            </>
                        )}
                        {resourceError && <p className="mt-2 text-sm text-[#C65353]">{resourceError}</p>}
                    </fieldset>

                    <div className="flex gap-2">
                        <Button
                            nativeButton={false}
                            render={<Link href={cancelHref} />}
                            variant="outline"
                            className="flex-1 border-[#D8E0E8]"
                        >
                            Cancel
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