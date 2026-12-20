import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DetailSheetProps {
    onClose: () => void;
    image?: string | null;
    imageAlt: string;
    eyebrow?: ReactNode;
    title: string;
    titleAside?: ReactNode;
    children?: ReactNode;
    actions?: ReactNode;
}

export default function DetailSheet({ onClose, image, imageAlt, eyebrow, title, titleAside, children, actions }: DetailSheetProps) {
    useEffect(() => {
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener('keydown', onKey);
        };
    }, [onClose]);

    return (
        <div className="sheet-overlay" onClick={onClose}>
            <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
                {image && <div className="sheet-handle" />}
                <button type="button" className="sheet-close" onClick={onClose} aria-label="Cerrar">
                    <X size={22} />
                </button>
                <div className="sheet-scroll">
                    {image && <img className="sheet-hero" src={image} alt={imageAlt} />}
                    <div className={`sheet-body ${image ? '' : 'no-hero'}`}>
                        <div className="sheet-title-row">
                            <div style={{ minWidth: 0 }}>
                                {eyebrow && <div className="sheet-eyebrow">{eyebrow}</div>}
                                <h2>{title}</h2>
                            </div>
                            {titleAside}
                        </div>
                        {children}
                    </div>
                </div>
                {actions && <div className="sheet-actions">{actions}</div>}
            </div>
        </div>
    );
}
