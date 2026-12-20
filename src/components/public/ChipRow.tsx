import type { ReactNode } from 'react';
import { useHorizontalScroll } from '../../hooks/useHorizontalScroll';

export interface ChipOption<T> {
    value: T;
    label: string;
    icon?: ReactNode;
    badge?: ReactNode;
}

interface ChipRowProps<T> {
    options: ChipOption<T>[];
    value: T;
    onChange: (value: T) => void;
    ariaLabel: string;
    leading?: ReactNode;
}

export default function ChipRow<T extends string | number | null>({ options, value, onChange, ariaLabel, leading }: ChipRowProps<T>) {
    const ref = useHorizontalScroll();

    return (
        <div className="chip-scroller">
            <div className="chip-row" ref={ref} role="tablist" aria-label={ariaLabel}>
                {leading}
                {options.map(opt => {
                    const active = opt.value === value;
                    return (
                        <button
                            key={String(opt.value)}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            className={`chip ${active ? 'active' : ''}`}
                            onClick={() => onChange(opt.value)}
                        >
                            {opt.icon && <span className="chip-emoji">{opt.icon}</span>}
                            {opt.label}
                            {opt.badge}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
