import { Link } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

/* Theme: Navy #17324D | Teal #247A73 | Mint #E8F3F1 | Border #D8E0E8 | Gray #607184 | Danger #C65353 */

/* ---------- classes ---------- */

export const selectCls =
    'h-9 w-full rounded-md border border-[#D8E0E8] bg-white px-3 text-sm text-[#17324D] ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247A73] disabled:cursor-not-allowed disabled:opacity-60';

/* ---------- subject colors (same palette and rule as the Schedule page) ---------- */

export const PALETTE = [
    { bg: '#E8F3F1', fg: '#17324D', border: '#247A73' },
    { bg: '#E6EEF8', fg: '#17324D', border: '#3B6FB6' },
    { bg: '#FBF1DC', fg: '#5C4310', border: '#C58A2B' },
    { bg: '#F3E8F4', fg: '#4A2A50', border: '#8E5A9A' },
    { bg: '#E4F2E9', fg: '#1D4D36', border: '#2E8B65' },
    { bg: '#FBE9E9', fg: '#6B2A2A', border: '#C65353' },
    { bg: '#EAEAF8', fg: '#2B2D5C', border: '#5F63B8' },
    { bg: '#EEF0F2', fg: '#2F3B47', border: '#607184' },
];

export const buildColors = (subjects) => {
    const sorted = [...subjects].sort((a, b) => a.id - b.id);
    return Object.fromEntries(sorted.map((s, i) => [s.id, PALETTE[i % PALETTE.length]]));
};

/* ---------- formatting ---------- */

// "2026-11-29" (a plain date) is read as local time; a full ISO timestamp is read as-is.
export const toDate = (value) => {
    if (value.length > 10) return new Date(value);
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
};
export const formatDate = (value) =>
    toDate(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
export const formatLong = (value) =>
    toDate(value).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
export const todayISO = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time

export const sectionLabel = (s) => (s?.grade_level ? `${s.grade_level.name} – ${s.name}` : s?.name ?? '');

/* ---------- small components ---------- */

const statusStyles = {
    draft:     { bg: '#EEF2F6', fg: '#4A5B6E', dot: '#607184' },
    completed: { bg: '#E3F3EA', fg: '#1F6B4B', dot: '#2E8B65' },
};

export function StatusBadge({ status, label }) {
    const s = statusStyles[status] ?? statusStyles.draft;
    return (
        <span
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{ backgroundColor: s.bg, color: s.fg }}
        >
            <span className="size-1.5 rounded-full" style={{ backgroundColor: s.dot }} aria-hidden />
            {label ?? status}
        </span>
    );
}

export function Chip({ children, bg = '#EEF2F6', fg = '#4A5B6E', border }) {
    return (
        <span
            className="inline-block max-w-full truncate rounded px-2 py-0.5 text-xs font-medium"
            style={{ backgroundColor: bg, color: fg, ...(border ? { borderLeft: `3px solid ${border}` } : {}) }}
        >
            {children}
        </span>
    );
}

export function SubjectChip({ subject, colors, emptyLabel = 'All subjects' }) {
    if (!subject) return <Chip>{emptyLabel}</Chip>;
    const c = colors?.[subject.id];
    return c ? <Chip bg={c.bg} fg={c.fg} border={c.border}>{subject.name}</Chip> : <Chip>{subject.name}</Chip>;
}

export function Field({ id, label, hint, error, children }) {
    return (
        <div className="space-y-1.5">
            <Label htmlFor={id}>{label}</Label>
            {children}
            {hint && !error && <p className="text-xs text-[#607184]">{hint}</p>}
            {error && <p className="text-sm text-[#C65353]">{error}</p>}
        </div>
    );
}

/** Works with Laravel's paginator JSON. Page links already carry the active filters. */
export function Pagination({ paginator }) {
    if (!paginator || paginator.last_page <= 1) return null;

    const nav = (url, label) =>
        url ? (
            <Button asChild variant="outline" className="border-[#D8E0E8] bg-white text-[#17324D] hover:bg-[#E8F3F1]">
                <Link href={url} preserveScroll preserveState>{label}</Link>
            </Button>
        ) : (
            <Button variant="outline" disabled className="border-[#D8E0E8]">{label}</Button>
        );

    return (
        <nav aria-label="Pagination" className="flex items-center justify-between gap-3 pt-2">
            <p className="text-sm text-[#607184]">Page {paginator.current_page} of {paginator.last_page}</p>
            <div className="flex gap-2">
                {nav(paginator.prev_page_url, 'Previous')}
                {nav(paginator.next_page_url, 'Next')}
            </div>
        </nav>
    );
}