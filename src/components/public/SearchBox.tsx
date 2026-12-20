import { Search, X } from 'lucide-react';

interface SearchBoxProps {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
}

export default function SearchBox({ value, onChange, placeholder }: SearchBoxProps) {
    return (
        <div className="search-box">
            <Search size={18} className="search-icon" />
            <input
                type="search"
                inputMode="search"
                enterKeyHint="search"
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                aria-label={placeholder}
            />
            {value && (
                <button type="button" className="search-clear" onClick={() => onChange('')} aria-label="Borrar búsqueda">
                    <X size={16} />
                </button>
            )}
        </div>
    );
}
