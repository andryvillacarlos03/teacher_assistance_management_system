import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Download, ExternalLink, FileImage, FileSpreadsheet, FileText, FolderOpen, LayoutGrid, List,
    Paperclip, Pencil, Presentation, Search, Trash2, Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

import {
    Chip, Field, Pagination, SubjectChip, buildColors, formatDate, selectCls,
} from '@/components/planner/shared';
import { Button } from '@/components/ui/button';
import {
    Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/AppLayout';

/* ---------- config & helpers ---------- */

// Must match MaterialRequest (max:20480 KB, mimes:...)
const MAX_BYTES = 20 * 1024 * 1024;
const ACCEPT = '.pdf,.doc,.docx,.txt,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp';

const fileTypes = {
    pdf:          { label: 'PDF',          icon: FileText,        bg: '#F9E6E6', fg: '#A63F3F' },
    document:     { label: 'Document',     icon: FileText,        bg: '#E6EDF5', fg: '#17324D' },
    presentation: { label: 'Presentation', icon: Presentation,    bg: '#FBF1DB', fg: '#6F4B0E' },
    spreadsheet:  { label: 'Spreadsheet',  icon: FileSpreadsheet, bg: '#E3F3EA', fg: '#1F6B4B' },
    image:        { label: 'Image',        icon: FileImage,       bg: '#E8F3F1', fg: '#1B5F59' },
};

const typeOfExt = (ext = '') => {
    const e = ext.toLowerCase();
    if (e === 'pdf') return 'pdf';
    if (['doc', 'docx', 'txt'].includes(e)) return 'document';
    if (['ppt', 'pptx'].includes(e)) return 'presentation';
    if (['xls', 'xlsx'].includes(e)) return 'spreadsheet';
    if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(e)) return 'image';
    return null;
};

const extOf = (name) => (name.includes('.') ? name.split('.').pop() : '');

const formatBytes = (n) => {
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
    if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
    return `${(n / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};

const prettyTitle = (fileName) =>
    fileName.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
        .replace(/^./, (c) => c.toUpperCase());

const plans = (n) => (n === 0 ? 'Not attached' : `${n} lesson plan${n > 1 ? 's' : ''}`);

/* ---------- building blocks ---------- */

function TypeIcon({ ext, size = 'size-12' }) {
    const t = fileTypes[typeOfExt(ext)] ?? fileTypes.document;
    const Icon = t.icon;
    return (
        <div className={`flex ${size} shrink-0 items-center justify-center rounded-lg`} style={{ backgroundColor: t.bg, color: t.fg }} aria-hidden>
            <Icon className="size-1/2" />
        </div>
    );
}

function ItemActions({ m, handlers }) {
    const btn = 'size-8 text-[#607184] hover:bg-[#E8F3F1]';
    return (
        <div className="flex gap-0.5">
            <Button asChild variant="ghost" size="icon" className={btn}>
                <a
                    href={m.is_previewable ? `/materials/${m.id}/open` : `/materials/${m.id}/download`}
                    target={m.is_previewable ? '_blank' : undefined}
                    rel="noreferrer"
                    aria-label={`${m.is_previewable ? 'Open' : 'Download'} ${m.title}`}
                >
                    {m.is_previewable ? <ExternalLink className="size-4" /> : <Download className="size-4" />}
                </a>
            </Button>
            <Button variant="ghost" size="icon" className={btn} aria-label={`Edit details of ${m.title}`} onClick={() => handlers.onEdit(m)}>
                <Pencil className="size-4" />
            </Button>
            <Button variant="ghost" size="icon" className="size-8 text-[#C65353] hover:bg-[#F9E6E6]" aria-label={`Delete ${m.title}`} onClick={() => handlers.onDelete(m)}>
                <Trash2 className="size-4" />
            </Button>
        </div>
    );
}

function GridView({ items, colors, handlers }) {
    return (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {items.map((m) => (
                <li key={m.id} className="flex flex-col rounded-lg border border-[#D8E0E8] bg-white p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                        <TypeIcon ext={m.extension} />
                        <div className="min-w-0 flex-1">
                            <button
                                type="button" onClick={() => handlers.onDetails(m)} title={m.title}
                                className="block max-w-full truncate rounded text-left font-medium text-[#17324D] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]"
                            >
                                {m.title}
                            </button>
                            <p className="mt-0.5 truncate text-xs text-[#607184]">
                                {fileTypes[typeOfExt(m.extension)]?.label ?? m.extension.toUpperCase()} · {m.file_size_human}
                            </p>
                        </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                        <Chip>{m.category_label}</Chip>
                        <SubjectChip subject={m.subject} colors={colors} />
                    </div>

                    <p className="mb-4 mt-3 line-clamp-2 min-h-10 text-sm text-[#607184]">{m.description}</p>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#D8E0E8] pt-3">
                        <p className="flex items-center gap-1 text-xs text-[#607184]">
                            <Paperclip className="size-3.5" aria-hidden />{plans(m.lesson_plans_count)}
                        </p>
                        <ItemActions m={m} handlers={handlers} />
                    </div>
                </li>
            ))}
        </ul>
    );
}

function ListView({ items, colors, handlers }) {
    return (
        <div className="overflow-x-auto rounded-lg border border-[#D8E0E8] bg-white shadow-sm">
            <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-[#D8E0E8] bg-[#F8FAFC] text-[#607184]">
                    <tr>
                        <th scope="col" className="px-4 py-3 font-medium">File</th>
                        <th scope="col" className="px-4 py-3 font-medium">Category</th>
                        <th scope="col" className="px-4 py-3 font-medium">Subject</th>
                        <th scope="col" className="px-4 py-3 font-medium">Size</th>
                        <th scope="col" className="px-4 py-3 font-medium">Added</th>
                        <th scope="col" className="px-4 py-3 font-medium">Used in</th>
                        <th scope="col" className="px-4 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-[#D8E0E8]">
                    {items.map((m) => (
                        <tr key={m.id} className="hover:bg-[#F4FAF9]">
                            <td className="max-w-xs px-4 py-3">
                                <div className="flex items-center gap-3">
                                    <TypeIcon ext={m.extension} size="size-9" />
                                    <div className="min-w-0">
                                        <button type="button" onClick={() => handlers.onDetails(m)} className="block max-w-full truncate rounded text-left font-medium text-[#17324D] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]">
                                            {m.title}
                                        </button>
                                        <p className="truncate text-xs text-[#607184]">{m.original_name}</p>
                                    </div>
                                </div>
                            </td>
                            <td className="px-4 py-3"><Chip>{m.category_label}</Chip></td>
                            <td className="px-4 py-3"><SubjectChip subject={m.subject} colors={colors} /></td>
                            <td className="whitespace-nowrap px-4 py-3 text-[#607184]">{m.file_size_human}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-[#607184]">{formatDate(m.created_at)}</td>
                            <td className="whitespace-nowrap px-4 py-3 text-[#607184]">{m.lesson_plans_count ? plans(m.lesson_plans_count) : '—'}</td>
                            <td className="px-4 py-3"><div className="flex justify-end"><ItemActions m={m} handlers={handlers} /></div></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

/* ---------- upload / edit dialog ---------- */

function MaterialDialog({ open, onOpenChange, initial, categories, subjects }) {
    const form = useForm({
        ...(initial ? { _method: 'put' } : {}), // browsers cannot send files with a real PUT
        file: null,
        title: initial?.title ?? '',
        category: initial?.category ?? Object.keys(categories)[0],
        subject_id: initial?.subject_id ? String(initial.subject_id) : '',
        description: initial?.description ?? '',
    });
    const { data, setData, errors, processing } = form;
    const [dragging, setDragging] = useState(false);
    const [fileError, setFileError] = useState(null);

    const pick = (f) => {
        if (!f) return;
        const ext = extOf(f.name);
        let problem = null;
        if (!typeOfExt(ext)) problem = 'This file type is not supported. Use PDF, Word, PowerPoint, Excel or an image.';
        else if (f.size > MAX_BYTES) problem = `This file is ${formatBytes(f.size)}. The limit is 20 MB.`;

        setFileError(problem);
        if (problem) {
            setData('file', null);
            return;
        }
        setData((d) => ({ ...d, file: f, title: d.title.trim() ? d.title : prettyTitle(f.name) }));
    };

    const submit = (e) => {
        e.preventDefault();
        if (!initial && !data.file) {
            setFileError('Choose a file to upload.');
            return;
        }
        form.post(initial ? `/materials/${initial.id}` : '/materials', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                onOpenChange(false);
                toast.success(initial ? 'Details saved.' : 'Material added to your library.');
            },
        });
    };

    const shownFileError = fileError ?? errors.file;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto border-[#D8E0E8] bg-white text-[#17324D] sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{initial ? 'Edit material' : 'Upload material'}</DialogTitle>
                    <DialogDescription className="text-[#607184]">
                        {initial ? 'Change how this file is labelled, or replace the file itself.' : 'Files are stored on this computer. Maximum size 20 MB.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} noValidate className="space-y-4">
                    {initial && (
                        <div className="flex items-center gap-3 rounded-md bg-[#F8FAFC] p-3">
                            <TypeIcon ext={initial.extension} size="size-10" />
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{initial.original_name}</p>
                                <p className="text-xs text-[#607184]">{initial.file_size_human} · added {formatDate(initial.created_at)}</p>
                            </div>
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <p className="text-sm font-medium">{initial ? 'Replace file (optional)' : 'File'}</p>
                        <label
                            htmlFor="m-file"
                            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                            onDragLeave={() => setDragging(false)}
                            onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); }}
                            className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-6 text-center focus-within:ring-2 focus-within:ring-[#247A73] ${
                                dragging ? 'border-[#247A73] bg-[#E8F3F1]' : 'border-[#D8E0E8] bg-[#F8FAFC] hover:bg-[#E8F3F1]'
                            }`}
                        >
                            <Upload className="size-6 text-[#247A73]" aria-hidden />
                            {data.file ? (
                                <>
                                    <span className="max-w-full truncate text-sm font-medium">{data.file.name}</span>
                                    <span className="text-xs text-[#607184]">{formatBytes(data.file.size)} · click to choose a different file</span>
                                </>
                            ) : (
                                <>
                                    <span className="text-sm font-medium">Drop a file here or click to browse</span>
                                    <span className="text-xs text-[#607184]">PDF, Word, PowerPoint, Excel or images</span>
                                </>
                            )}
                            <input id="m-file" type="file" accept={ACCEPT} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
                        </label>
                        {shownFileError && <p className="text-sm text-[#C65353]" role="alert">{shownFileError}</p>}
                    </div>

                    <Field id="m-title" label="Title" error={errors.title}>
                        <Input id="m-title" value={data.title} onChange={(e) => setData('title', e.target.value)} className="border-[#D8E0E8]" aria-invalid={!!errors.title} />
                    </Field>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field id="m-category" label="Category" error={errors.category}>
                            <select id="m-category" className={selectCls} value={data.category} onChange={(e) => setData('category', e.target.value)}>
                                {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                            </select>
                        </Field>
                        <Field id="m-subject" label="Subject" error={errors.subject_id}>
                            <select id="m-subject" className={selectCls} value={data.subject_id} onChange={(e) => setData('subject_id', e.target.value)}>
                                <option value="">All subjects</option>
                                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            </select>
                        </Field>
                    </div>

                    <Field id="m-desc" label="Description (optional)" hint="A short note helps you find this file later." error={errors.description}>
                        <Textarea id="m-desc" value={data.description} onChange={(e) => setData('description', e.target.value)} className="min-h-20 border-[#D8E0E8]" />
                    </Field>

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button type="button" variant="outline" className="border-[#D8E0E8]" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={processing} className="bg-[#247A73] text-white hover:bg-[#1d6560]">
                            {processing ? (initial ? 'Saving…' : 'Uploading…') : initial ? 'Save changes' : 'Add material'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/* ---------- details ---------- */

function DetailDialog({ material, colors, onClose, onEdit, onDelete }) {
    const t = fileTypes[typeOfExt(material.extension)];
    const linked = material.lesson_plans ?? [];

    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto border-[#D8E0E8] bg-white text-[#17324D] sm:max-w-xl">
                <DialogHeader>
                    <div className="flex items-start gap-3 pr-6">
                        <TypeIcon ext={material.extension} />
                        <div className="min-w-0">
                            <DialogTitle className="leading-snug">{material.title}</DialogTitle>
                            <DialogDescription asChild>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                    <Chip>{material.category_label}</Chip>
                                    <SubjectChip subject={material.subject} colors={colors} />
                                </div>
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {material.description && <p className="text-sm leading-relaxed">{material.description}</p>}

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-md bg-[#F8FAFC] p-3 text-sm sm:grid-cols-4">
                    <div className="col-span-2"><dt className="text-xs text-[#607184]">File name</dt><dd className="break-all font-medium">{material.original_name}</dd></div>
                    <div><dt className="text-xs text-[#607184]">Type</dt><dd className="font-medium">{t?.label ?? material.extension.toUpperCase()}</dd></div>
                    <div><dt className="text-xs text-[#607184]">Size</dt><dd className="font-medium">{material.file_size_human}</dd></div>
                    <div><dt className="text-xs text-[#607184]">Added</dt><dd className="font-medium">{formatDate(material.created_at)}</dd></div>
                </dl>

                <div className="flex flex-wrap gap-2">
                    {material.is_previewable && (
                        <Button asChild className="bg-[#247A73] text-white hover:bg-[#1d6560]">
                            <a href={`/materials/${material.id}/open`} target="_blank" rel="noreferrer">
                                <ExternalLink className="mr-2 size-4" aria-hidden />Open file
                            </a>
                        </Button>
                    )}
                    <Button
                        asChild
                        variant={material.is_previewable ? 'outline' : 'default'}
                        className={material.is_previewable ? 'border-[#D8E0E8]' : 'bg-[#247A73] text-white hover:bg-[#1d6560]'}
                    >
                        <a href={`/materials/${material.id}/download`}><Download className="mr-2 size-4" aria-hidden />Download</a>
                    </Button>
                </div>

                <section className="space-y-2">
                    <h3 className="text-sm font-semibold">Lesson plans using this file</h3>
                    {linked.length === 0 ? (
                        <p className="text-sm text-[#607184]">Not attached to any lesson plan yet. Attach it from the lesson plan form.</p>
                    ) : (
                        <ul className="divide-y divide-[#D8E0E8] rounded-md border border-[#D8E0E8]">
                            {linked.map((p) => (
                                <li key={p.id}>
                                    <Link href={`/lesson-plans/${p.id}`} className="block px-3 py-2 hover:bg-[#F4FAF9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73]">
                                        <p className="truncate text-sm font-medium">{p.topic}</p>
                                        <p className="text-xs text-[#607184]">{formatDate(p.lesson_date)}{p.section ? ` · ${p.section.name}` : ''}</p>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <DialogFooter className="gap-2 sm:justify-between sm:gap-0">
                    <Button variant="ghost" className="text-[#C65353] hover:bg-[#F9E6E6]" onClick={() => onDelete(material)}>
                        <Trash2 className="mr-2 size-4" aria-hidden />Delete
                    </Button>
                    <Button variant="outline" className="border-[#D8E0E8]" onClick={() => onEdit(material)}>
                        <Pencil className="mr-2 size-4" aria-hidden />Edit details
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

/* ---------- page ---------- */

export default function Materials({ resources, filters, categories, categoryCounts, stats, subjects }) {
    const items = resources.data;
    const colors = useMemo(() => buildColors(subjects), [subjects]);

    const [search, setSearch] = useState(filters.search ?? '');
    const [view, setView] = useState('grid');
    const [form, setForm] = useState({ open: false, material: null, key: 0 });
    const [detailId, setDetailId] = useState(null);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const timer = useRef();
    useEffect(() => () => clearTimeout(timer.current), []);

    // Filters live in the URL (and the server does the filtering), so they work across pages.
    const visit = (patch) => {
        const next = { ...filters, ...patch };
        const params = Object.fromEntries(
            Object.entries(next).filter(([, v]) => v && v !== 'all' && v !== 'newest'),
        );
        router.get('/materials', params, { preserveState: true, preserveScroll: true, replace: true });
    };

    const onSearch = (value) => {
        setSearch(value);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => visit({ search: value }), 350);
    };

    const hasFilters = !!(filters.search || filters.subject_id || filters.type || filters.category);
    const clear = () => {
        setSearch('');
        router.get('/materials', {}, { preserveState: true, preserveScroll: true, replace: true });
    };

    const detail = items.find((m) => m.id === detailId) ?? null;

    const handlers = {
        onDetails: (m) => setDetailId(m.id),
        onEdit: (m) => { setDetailId(null); setForm((f) => ({ open: true, material: m, key: f.key + 1 })); },
        onDelete: (m) => { setDetailId(null); setToDelete(m); },
    };
    const openUpload = () => setForm((f) => ({ open: true, material: null, key: f.key + 1 }));

    const confirmDelete = () => {
        setDeleting(true);
        router.delete(`/materials/${toDelete.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Material deleted.');
                setToDelete(null);
            },
            onFinish: () => setDeleting(false),
        });
    };

    const chip = (id, label, count) => {
        const active = (filters.category ?? 'all') === id;
        return (
            <button
                key={id} type="button" aria-pressed={active} onClick={() => visit({ category: id })}
                className={`shrink-0 rounded-full border px-3 py-1 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] ${
                    active ? 'border-[#247A73] bg-[#247A73] text-white' : 'border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1]'
                }`}
            >
                {label} <span className={active ? 'text-white/80' : 'text-[#607184]'}>{count}</span>
            </button>
        );
    };

    return (
        <AppLayout
            title="Materials"
            description="Your teaching files, organized by subject and category."
            actions={
                <Button onClick={openUpload} className="bg-[#247A73] text-white hover:bg-[#1d6560]">
                    <Upload className="mr-2 size-4" aria-hidden />Upload material
                </Button>
            }
        >
            <Head title="Materials" />

            <div className="space-y-4">
                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative w-full sm:w-64">
                        <Label htmlFor="mat-search" className="sr-only">Search materials</Label>
                        <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-[#607184]" aria-hidden />
                        <Input id="mat-search" placeholder="Search title, file name or notes" value={search} onChange={(e) => onSearch(e.target.value)} className="border-[#D8E0E8] bg-white pl-9" />
                    </div>
                    <div className="w-full sm:w-44">
                        <label htmlFor="mat-subject" className="sr-only">Subject</label>
                        <select id="mat-subject" className={selectCls} value={filters.subject_id ?? 'all'} onChange={(e) => visit({ subject_id: e.target.value })}>
                            <option value="all">All subjects</option>
                            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                            <option value="none">Not tied to a subject</option>
                        </select>
                    </div>
                    <div className="w-full sm:w-40">
                        <label htmlFor="mat-type" className="sr-only">File type</label>
                        <select id="mat-type" className={selectCls} value={filters.type ?? 'all'} onChange={(e) => visit({ type: e.target.value })}>
                            <option value="all">All file types</option>
                            {Object.entries(fileTypes).map(([id, t]) => <option key={id} value={id}>{t.label}</option>)}
                        </select>
                    </div>
                    <div className="w-full sm:w-40">
                        <label htmlFor="mat-sort" className="sr-only">Sort by</label>
                        <select id="mat-sort" className={selectCls} value={filters.sort ?? 'newest'} onChange={(e) => visit({ sort: e.target.value })}>
                            <option value="newest">Newest first</option>
                            <option value="name">Name A–Z</option>
                            <option value="size">Largest first</option>
                        </select>
                    </div>
                    <div role="group" aria-label="Layout" className="ml-auto inline-flex rounded-md border border-[#D8E0E8] bg-white p-0.5">
                        {[['grid', 'Grid', LayoutGrid], ['list', 'List', List]].map(([id, label, Icon]) => (
                            <button
                                key={id} type="button" aria-pressed={view === id} aria-label={`${label} view`} onClick={() => setView(id)}
                                className={`rounded p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] ${view === id ? 'bg-[#247A73] text-white' : 'text-[#17324D] hover:bg-[#E8F3F1]'}`}
                            >
                                <Icon className="size-4" aria-hidden />
                            </button>
                        ))}
                    </div>
                </div>

                {/* Category chips (counts cover the whole library) */}
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Category">
                    {chip('all', 'All', stats.count)}
                    {Object.entries(categories)
                        .filter(([key]) => categoryCounts[key])
                        .map(([key, label]) => chip(key, label, categoryCounts[key]))}
                </div>

                <p className="text-sm text-[#607184]" aria-live="polite">
                    Showing {resources.total} of {stats.count} files · {formatBytes(stats.size)} stored
                </p>

                {items.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#D8E0E8] bg-white p-10 text-center">
                        <FolderOpen className="mx-auto size-8 text-[#607184]" aria-hidden />
                        <p className="mt-2 font-medium text-[#17324D]">{stats.count === 0 ? 'No materials yet' : 'No files match your search'}</p>
                        <p className="mt-1 text-sm text-[#607184]">{stats.count === 0 ? 'Upload worksheets, slides and visual aids to build your library.' : 'Try another search term or clear the filters.'}</p>
                        <div className="mt-4 flex justify-center gap-2">
                            {hasFilters && <Button variant="outline" className="border-[#D8E0E8]" onClick={clear}>Clear filters</Button>}
                            <Button onClick={openUpload} className="bg-[#247A73] text-white hover:bg-[#1d6560]"><Upload className="mr-2 size-4" aria-hidden />Upload material</Button>
                        </div>
                    </div>
                ) : view === 'grid' ? (
                    <GridView items={items} colors={colors} handlers={handlers} />
                ) : (
                    <ListView items={items} colors={colors} handlers={handlers} />
                )}

                <Pagination paginator={resources} />
            </div>

            <MaterialDialog
                key={form.key}
                open={form.open}
                onOpenChange={(open) => setForm((f) => ({ ...f, open }))}
                initial={form.material}
                categories={categories}
                subjects={subjects}
            />

            {detail && (
                <DetailDialog
                    key={detail.id}
                    material={detail}
                    colors={colors}
                    onClose={() => setDetailId(null)}
                    onEdit={handlers.onEdit}
                    onDelete={handlers.onDelete}
                />
            )}

            <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
                <DialogContent className="border-[#D8E0E8] bg-white text-[#17324D] sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete this material?</DialogTitle>
                        <DialogDescription className="text-[#607184]">
                            {toDelete && (() => {
                                const n = toDelete.lesson_plans_count;
                                return `“${toDelete.title}” and its file will be removed from this computer${n ? ` and detached from ${n} lesson plan${n > 1 ? 's' : ''}` : ''}. This cannot be undone.`;
                            })()}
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