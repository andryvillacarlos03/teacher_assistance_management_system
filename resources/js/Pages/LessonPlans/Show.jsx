import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, Check, Copy, Paperclip, Pencil, Printer, Undo2 } from 'lucide-react';
import { toast } from 'sonner';

import { StatusBadge, formatLong, sectionLabel } from '@/components/planner/shared';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/AppLayout';

const hasText = (v) => typeof v === 'string' && v.trim().length > 0;

const heading = 'border-b border-[#D8E0E8] pb-1 text-sm font-semibold uppercase tracking-wide text-[#247A73]';

function DocSection({ title, children }) {
    const text = (children ?? '').trim();
    return (
        <section className="break-inside-avoid">
            <h3 className={heading}>{title}</h3>
            <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#17324D]">
                {text || <span className="text-[#607184]">Not provided.</span>}
            </div>
        </section>
    );
}

/** A labelled paragraph that renders nothing when empty. */
function Detail({ label, value }) {
    if (!hasText(value)) return null;
    return (
        <div>
            <dt className="text-xs font-medium text-[#607184]">{label}</dt>
            <dd className="whitespace-pre-line text-[#17324D]">{value}</dd>
        </div>
    );
}

function Meta({ label, children }) {
    return (
        <div>
            <dt className="text-xs text-[#607184]">{label}</dt>
            <dd className="font-medium">{children}</dd>
        </div>
    );
}

export default function LessonPlanShow({
    plan, plannedMinutes = 0, domainOptions = {}, stageOptions = {}, assessmentTypeOptions = {}, formatOptions = {},
}) {
    const attached = plan.resources ?? [];
    const objectives = plan.learning_objectives ?? [];
    const stages = plan.procedure_stages ?? [];
    const assessments = plan.assessments ?? [];
    const isCompleted = plan.status === 'completed';

    const objectiveNumber = Object.fromEntries(objectives.map((o, n) => [o.id, n + 1]));
    const over = !!plan.duration_minutes && plannedMinutes > plan.duration_minutes;

    const competency = [plan.competency_code, plan.competencies].filter(hasText).join(': ');
    const legacy = [
        ['Objectives (earlier notes)', plan.objectives],
        ['Procedures (earlier notes)', plan.procedures],
        ['Activities', plan.activities],
        ['Assessment (earlier notes)', plan.assessment],
    ].filter(([, v]) => hasText(v));

    const setStatus = (status) =>
        router.patch(`/lesson-plans/${plan.id}/status`, { status }, {
            preserveScroll: true,
            onSuccess: () => toast.success(status === 'completed' ? 'Marked as completed.' : 'Moved back to draft.'),
        });

    const duplicate = () =>
        router.post(`/lesson-plans/${plan.id}/duplicate`, {}, {
            onSuccess: () => toast.success('Plan duplicated as a draft, set one week later.'),
        });

    const outline = 'border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1] print:hidden';

    return (
        <AppLayout
            title="Lesson plan"
            actions={
                <>
                    <Button nativeButton={false} render={<Link href="/lesson-plans" />} variant="outline" className={outline}>
                        <ArrowLeft aria-hidden /><span className="sr-only sm:not-sr-only">Back</span>
                    </Button>
                    <Button nativeButton={false} render={<Link href={`/lesson-plans/${plan.id}/edit`} />} variant="outline" className={outline}>
                        <Pencil aria-hidden /><span className="sr-only sm:not-sr-only">Edit</span>
                    </Button>
                    <Button variant="outline" onClick={duplicate} className={outline}>
                        <Copy aria-hidden /><span className="sr-only sm:not-sr-only">Duplicate</span>
                    </Button>
                    <Button variant="outline" onClick={() => setStatus(isCompleted ? 'draft' : 'completed')} className={outline}>
                        {isCompleted
                            ? <><Undo2 aria-hidden />Back to draft</>
                            : <><Check aria-hidden />Mark completed</>}
                    </Button>
                    <Button onClick={() => window.print()} className="bg-[#247A73] text-white hover:bg-[#1d6560] print:hidden">
                        <Printer aria-hidden />Print
                    </Button>
                </>
            }
        >
            <Head title={plan.topic} />

            <article className="mx-auto max-w-3xl space-y-6 rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm sm:p-6 print:max-w-none print:border-0 print:p-0 print:shadow-none">
                <header className="space-y-3">
                    <p className="text-sm font-medium text-[#607184]">
                        {formatOptions[plan.format] ?? 'Daily'} lesson plan
                    </p>
                    <h2 className="text-2xl font-semibold text-[#17324D]">{plan.topic}</h2>
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-md bg-[#F8FAFC] p-3 text-sm sm:grid-cols-4 print:bg-transparent print:p-0">
                        <Meta label="Date">{formatLong(plan.lesson_date)}</Meta>
                        <Meta label="Subject">{plan.subject?.name}</Meta>
                        <Meta label="Section">{sectionLabel(plan.section)}</Meta>
                        <Meta label="Status"><span className="mt-0.5 inline-block"><StatusBadge status={plan.status} label={plan.status_label} /></span></Meta>
                        {plan.grading_period?.name && <Meta label="Grading period">{plan.grading_period.name}</Meta>}
                        {(plan.duration_minutes || plannedMinutes > 0) && (
                            <Meta label="Time">
                                <span className={over ? 'text-[#C58A2B]' : undefined}>
                                    {plannedMinutes > 0 && plan.duration_minutes
                                        ? `${plannedMinutes} / ${plan.duration_minutes} min`
                                        : `${plannedMinutes || plan.duration_minutes} min`}
                                </span>
                            </Meta>
                        )}
                    </dl>
                    {over && (
                        <p className="flex items-center gap-1.5 text-sm text-[#C58A2B] print:hidden">
                            <AlertTriangle className="size-4" aria-hidden />
                            The stages add up to {plannedMinutes - plan.duration_minutes} min more than the lesson time.
                        </p>
                    )}
                    {plan.duplicated_from && (
                        <p className="text-xs text-[#607184] print:hidden">
                            Copied from{' '}
                            <Link href={`/lesson-plans/${plan.duplicated_from.id}`} className="font-medium text-[#247A73] underline">
                                {plan.duplicated_from.topic}
                            </Link>
                        </p>
                    )}
                </header>

                {/* Subject matter */}
                {hasText(competency) && <DocSection title="Competency">{competency}</DocSection>}
                {hasText(plan.reference_sources) && <DocSection title="References">{plan.reference_sources}</DocSection>}
                {hasText(plan.materials) && <DocSection title="Materials needed">{plan.materials}</DocSection>}
                {hasText(plan.values_integration) && <DocSection title="Values integration">{plan.values_integration}</DocSection>}

                {/* Objectives */}
                <section className="break-inside-avoid">
                    <h3 className={heading}>Learning objectives</h3>
                    {objectives.length ? (
                        <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm text-[#17324D]">
                            {objectives.map((o) => (
                                <li key={o.id}>
                                    <p className="whitespace-pre-line">{o.description}</p>
                                    <p className="text-xs text-[#607184]">
                                        {domainOptions[o.domain] ?? o.domain}
                                        {o.success_indicator ? ` · ${o.success_indicator}` : o.mastery_percentage ? ` · ${o.mastery_percentage}% mastery` : ''}
                                    </p>
                                </li>
                            ))}
                        </ol>
                    ) : <p className="mt-2 text-sm text-[#607184]">Not provided.</p>}
                </section>

                {/* Procedure */}
                <section>
                    <h3 className={heading}>Procedure</h3>
                    {stages.length ? (
                        <ol className="mt-3 space-y-3">
                            {stages.map((s) => (
                                <li key={s.id} className="break-inside-avoid rounded-md border border-[#D8E0E8] p-3 print:border-[#999]">
                                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                                        <p className="font-medium text-[#17324D]">
                                            {stageOptions[s.stage] ?? s.stage}
                                            {hasText(s.title) && <span className="font-normal text-[#607184]"> · {s.title}</span>}
                                        </p>
                                        {s.duration_minutes && <span className="text-sm text-[#607184]">{s.duration_minutes} min</span>}
                                    </div>
                                    <dl className="mt-2 space-y-2 text-sm">
                                        <Detail label="Teacher" value={s.teacher_activity} />
                                        <Detail label="Learners" value={s.learner_activity} />
                                        <Detail label="Guide questions" value={s.guide_questions} />
                                    </dl>
                                </li>
                            ))}
                        </ol>
                    ) : <p className="mt-2 text-sm text-[#607184]">Not provided.</p>}
                </section>

                {/* Assessment */}
                <section>
                    <h3 className={heading}>Assessment</h3>
                    {assessments.length ? (
                        <ol className="mt-3 space-y-3">
                            {assessments.map((a) => {
                                const items = a.items ?? [];
                                const rubric = a.rubric ?? [];
                                const objNo = objectiveNumber[a.lesson_plan_objective_id];
                                return (
                                    <li key={a.id} className="break-inside-avoid space-y-2 rounded-md border border-[#D8E0E8] p-3 text-sm print:border-[#999]">
                                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                                            <p className="font-medium text-[#17324D]">
                                                {a.title || assessmentTypeOptions[a.type] || a.type}
                                                <span className="font-normal text-[#607184]"> · {assessmentTypeOptions[a.type] ?? a.type}{a.is_group ? ', group' : ''}</span>
                                            </p>
                                            {a.total_points > 0 && <span className="text-[#607184]">{a.total_points} pts</span>}
                                        </div>
                                        {objNo && <p className="text-xs text-[#607184]">Measures objective {objNo}</p>}
                                        {hasText(a.instructions) && <p className="whitespace-pre-line text-[#17324D]">{a.instructions}</p>}

                                        {items.length > 0 && (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left">
                                                    <thead className="text-xs text-[#607184]">
                                                        <tr>
                                                            <th scope="col" className="py-1 pr-2 font-medium">#</th>
                                                            <th scope="col" className="py-1 pr-2 font-medium">Question</th>
                                                            <th scope="col" className="py-1 pr-2 font-medium">Answer</th>
                                                            <th scope="col" className="py-1 text-right font-medium">Pts</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-[#D8E0E8]">
                                                        {items.map((it, n) => (
                                                            <tr key={n} className="align-top">
                                                                <td className="py-1 pr-2 text-[#607184]">{n + 1}</td>
                                                                <td className="py-1 pr-2">{it.question}</td>
                                                                <td className="py-1 pr-2">{it.answer}</td>
                                                                <td className="py-1 text-right">{it.points}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}

                                        {rubric.length > 0 && (
                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left">
                                                    <thead className="text-xs text-[#607184]">
                                                        <tr>
                                                            <th scope="col" className="py-1 pr-2 font-medium">Criterion</th>
                                                            <th scope="col" className="py-1 text-right font-medium">Max</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-[#D8E0E8]">
                                                        {rubric.map((r, n) => (
                                                            <tr key={n}>
                                                                <td className="py-1 pr-2">{r.criterion}</td>
                                                                <td className="py-1 text-right">{r.max}</td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        )}
                                    </li>
                                );
                            })}
                        </ol>
                    ) : <p className="mt-2 text-sm text-[#607184]">Not provided.</p>}
                </section>

                {hasText(plan.assignment) && <DocSection title="Assignment">{plan.assignment}</DocSection>}

                {/* Earlier free-text content from before the structured sections */}
                {legacy.map(([title, value]) => <DocSection key={title} title={title}>{value}</DocSection>)}

                {/* Teaching materials */}
                <section className="break-inside-avoid">
                    <h3 className={heading}>Teaching materials</h3>
                    {attached.length ? (
                        <ul className="mt-2 space-y-1.5 text-sm text-[#17324D]">
                            {attached.map((r) => (
                                <li key={r.id} className="flex items-start gap-2">
                                    <Paperclip className="mt-0.5 size-3.5 shrink-0 text-[#607184]" aria-hidden />
                                    <span>
                                        <a
                                            href={`/materials/${r.id}/${r.is_previewable ? 'open' : 'download'}`}
                                            target={r.is_previewable ? '_blank' : undefined}
                                            rel="noreferrer"
                                            className="rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] print:no-underline"
                                        >
                                            {r.title}
                                        </a>
                                        <span className="text-xs text-[#607184]"> ({(r.extension ?? '').toUpperCase()})</span>
                                        {hasText(r.pivot?.usage_note) && <span className="block text-xs text-[#607184]">{r.pivot.usage_note}</span>}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="mt-2 text-sm text-[#607184]">No materials attached.</p>}
                </section>

                {hasText(plan.notes) && (
                    <section className="break-inside-avoid print:hidden">
                        <h3 className="border-b border-[#D8E0E8] pb-1 text-sm font-semibold uppercase tracking-wide text-[#607184]">Private notes</h3>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#17324D]">{plan.notes}</p>
                    </section>
                )}
            </article>
        </AppLayout>
    );
}