import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, Share, SquarePlus, X } from 'lucide-react';

// Evento que Chrome/Edge en Android disparan cuando la web se puede instalar.
interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'ladocta_install_dismissed_at';
const DISMISS_DAYS = 14;
const SHOW_DELAY_MS = 4000;

function isStandalone() {
    return (
        window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as unknown as { standalone?: boolean }).standalone === true
    );
}

function isIOS() {
    const ua = navigator.userAgent;
    return /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
}

function isInAppBrowser() {
    return /Instagram|FBAN|FBAV|FB_IAB|Line\//i.test(navigator.userAgent);
}

function recentlyDismissed() {
    const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
    return at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60 * 1000;
}

export default function InstallAppPrompt() {
    const location = useLocation();
    const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
    const [mode, setMode] = useState<'android' | 'ios' | null>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        if (isStandalone() || recentlyDismissed()) return;

        let timer: number | undefined;
        const show = (m: 'android' | 'ios') => {
            setMode(m);
            timer = window.setTimeout(() => setVisible(true), SHOW_DELAY_MS);
        };

        const onPrompt = (e: Event) => {
            e.preventDefault();
            setDeferred(e as BeforeInstallPromptEvent);
            show('android');
        };
        const onInstalled = () => {
            setVisible(false);
            setDeferred(null);
        };

        window.addEventListener('beforeinstallprompt', onPrompt);
        window.addEventListener('appinstalled', onInstalled);
        if (isIOS()) show('ios');

        return () => {
            window.removeEventListener('beforeinstallprompt', onPrompt);
            window.removeEventListener('appinstalled', onInstalled);
            if (timer) window.clearTimeout(timer);
        };
    }, []);

    // No molestar en el panel de administración.
    if (!visible || !mode || location.pathname === '/admin') return null;

    const dismiss = () => {
        localStorage.setItem(DISMISS_KEY, String(Date.now()));
        setVisible(false);
    };

    const install = async () => {
        if (!deferred) return;
        await deferred.prompt();
        const { outcome } = await deferred.userChoice;
        setDeferred(null);
        if (outcome === 'accepted') setVisible(false);
        else dismiss();
    };

    const hasBottomNav = location.pathname !== '/';
    const inApp = isInAppBrowser();

    return (
        <div
            role="dialog"
            aria-label="Instalar La Docta Vende"
            style={{
                position: 'fixed',
                left: '0.75rem',
                right: '0.75rem',
                bottom: `calc(${hasBottomNav ? '80px' : '1rem'} + env(safe-area-inset-bottom, 0px))`,
                maxWidth: '460px',
                margin: '0 auto',
                zIndex: 9000,
                background: 'var(--bg-card)',
                borderRadius: '16px',
                boxShadow: '0 12px 32px rgba(0,0,0,0.22)',
                border: '1px solid var(--border-light)',
                padding: '0.9rem 1rem',
                display: 'flex',
                gap: '0.8rem',
                alignItems: 'flex-start',
                animation: 'installSlideUp 0.35s ease-out',
            }}
        >
            <img
                src="icons/icon-192.png"
                alt=""
                style={{ width: 48, height: 48, borderRadius: 12, flexShrink: 0, border: '1px solid var(--border-light)' }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                    Instalá La Docta Vende
                </div>

                {mode === 'android' && (
                    <>
                        <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '0.6rem' }}>
                            Tenela en tu pantalla de inicio y abrila como una app.
                        </div>
                        <button
                            onClick={install}
                            className="btn-primary"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.5rem 1rem', fontSize: '0.9rem' }}
                        >
                            <Download size={18} /> Instalar app
                        </button>
                    </>
                )}

                {mode === 'ios' && inApp && (
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                        Para instalarla, abrí esta página en <b>Safari</b> (menú <b>···</b> → “Abrir en el navegador”).
                    </div>
                )}

                {mode === 'ios' && !inApp && (
                    <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                        1. Tocá <Share size={16} style={{ verticalAlign: '-3px', color: '#007aff' }} /> <b>Compartir</b> en la barra del navegador.
                        <br />
                        2. Elegí <SquarePlus size={16} style={{ verticalAlign: '-3px' }} /> <b>Agregar a inicio</b>.
                    </div>
                )}
            </div>
            <button
                onClick={dismiss}
                aria-label="Cerrar"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 2, display: 'flex' }}
            >
                <X size={20} />
            </button>
        </div>
    );
}
