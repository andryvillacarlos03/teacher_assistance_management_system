import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Check, Copy, Paperclip, Pencil, Printer, Undo2 } from 'lucide-react';
import { toast } from 'sonner';

import { StatusBadge, formatLong, sectionLabel } from '@/components/planner/shared';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/AppLayout';

function DocSection({ title, children }) {
    const text = (children ?? '').trim();
    return (
        <section className="break-inside-avoid">
            <h3 className="border-b border-[#D8E0E8] pb-1 text-sm font-semibold uppercase tracking-wide text-[#247A73]">{title}</h3>
            <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#17324D]">
                {text || <span className="text-[#607184]">Not provided.</span>}
            </div>
        </section>
    );
}

export default function LessonPlanShow({ plan }) {
    const attached = plan.resources ?? [];
    const isCompleted = plan.status === 'completed';

    const setStatus = (status) =>
        router.patch(`/lesson-plans/${plan.id}/status`, { status }, {
            preserveScroll: true,
            onSuccess: () => toast.success(status === 'completed' ? 'Marked as completed.' : 'Moved back to draft.'),
        });

    const duplicate = () =>
        router.post(`/lesson-plans/${plan.id}/duplicate`, {}, {
            onSuccess: () => toast.success('Plan duplicated as a draft, set one week later.'),
        });

    return (
        <AppLayout
            title="Lesson plan"
            actions={
                <>
                    <Button asChild variant="outline" className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1] print:hidden">
                        <Link href="/lesson-plans"><ArrowLeft className="mr-2 size-4" aria-hidden />Back</Link>
                    </Button>
                    <Button asChild variant="outline" className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1] print:hidden">
                        <Link href={`/lesson-plans/${plan.id}/edit`}><Pencil className="mr-2 size-4" aria-hidden />Edit</Link>
                    </Button>
                    <Button variant="outline" onClick={duplicate} className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1] print:hidden">
                        <Copy className="mr-2 size-4" aria-hidden />Duplicate
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => setStatus(isCompleted ? 'draft' : 'completed')}
                        className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1] print:hidden"
                    >
                        {isCompleted
                            ? <><Undo2 className="mr-2 size-4" aria-hidden />Back to draft</>
                            : <><Check className="mr-2 size-4" aria-hidden />Mark completed</>}
                    </Button>
                    <Button onClick={() => window.print()} className="bg-[#247A73] text-white hover:bg-[#1d6560] print:hidden">
                        <Printer className="mr-2 size-4" aria-hidden />Print
                    </Button>
                </>
            }
        >
            <Head title={plan.topic} />

            <article className="mx-auto max-w-3xl space-y-6 rounded-lg border border-[#D8E0E8] bg-white p-6 shadow-sm print:max-w-none print:border-0 print:p-0 print:shadow-none">
                <header className="space-y-3">
                    <p className="text-sm font-medium text-[#607184]">Daily Lesson Plan</p>
                    <h2 className="text-2xl font-semibold text-[#17324D]">{plan.topic}</h2>
                    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-md bg-[#F8FAFC] p-3 text-sm sm:grid-cols-4 print:bg-transparent print:p-0">
                        <div><dt className="text-xs text-[#607184]">Date</dt><dd className="font-medium">{formatLong(plan.lesson_date)}</dd></div>
                        <div><dt className="text-xs text-[#607184]">Subject</dt><dd className="font-medium">{plan.subject?.name}</dd></div>
                        <div><dt className="text-xs text-[#607184]">Section</dt><dd className="font-medium">{sectionLabel(plan.section)}</dd></div>
                        <div><dt className="text-xs text-[#607184]">Status</dt><dd className="mt-0.5"><StatusBadge status={plan.status} label={plan.status_label} /></dd></div>
                    </dl>
                    {plan.duplicated_from && (
                        <p className="text-xs text-[#607184] print:hidden">
                            Copied from{' '}
                            <Link href={`/lesson-plans/${plan.duplicated_from.id}`} className="font-medium text-[#247A73] underline">
                                {plan.duplicated_from.topic}
                            </Link>
                        </p>
                    )}
                </header>

                <DocSection title="Objectives">{plan.objectives}</DocSection>
                <DocSection title="Competencies">{plan.competencies}</DocSection>
                <DocSection title="Procedures">{plan.procedures}</DocSection>
                <DocSection title="Activities">{plan.activities}</DocSection>
                <DocSection title="Assessment">{plan.assessment}</DocSection>

                <section className="break-inside-avoid">
                    <h3 className="border-b border-[#D8E0E8] pb-1 text-sm font-semibold uppercase tracking-wide text-[#247A73]">Teaching materials</h3>
                    {attached.length ? (
                        <ul className="mt-2 space-y-1 text-sm text-[#17324D]">
                            {attached.map((r) => (
                                <li key={r.id} className="flex items-center gap-2">
                                    <Paperclip className="size-3.5 text-[#607184]" aria-hidden />
                                    <a
                                        href={`/materials/${r.id}/${r.is_previewable ? 'open' : 'download'}`}
                                        target={r.is_previewable ? '_blank' : undefined}
                                        rel="noreferrer"
                                        className="rounded hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] print:no-underline"
                                    >
                                        {r.title}
                                    </a>
                                    <span className="text-xs text-[#607184]">({(r.extension ?? '').toUpperCase()})</span>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="mt-2 text-sm text-[#607184]">No materials attached.</p>}
                </section>

                {plan.notes?.trim() && (
                    <section className="break-inside-avoid print:hidden">
                        <h3 className="border-b border-[#D8E0E8] pb-1 text-sm font-semibold uppercase tracking-wide text-[#607184]">Private notes</h3>
                        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#17324D]">{plan.notes}</p>
                    </section>
                )}
            </article>
        </AppLayout>
    );
}