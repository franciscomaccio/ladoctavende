import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Shuffle, Share2, Download, Instagram, Loader2 } from 'lucide-react';
import { isSubscriptionExpired } from '../utils/dateUtils';

// Misma ubicación que el WeatherWidget (Docta, Córdoba)
const WEATHER_LAT = -31.4629099;
const WEATHER_LON = -64.3051004;
const TZ = 'America/Argentina/Cordoba';

const W = 1080;
const H = 1920;
const FONT = "'Poppins', 'Outfit', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

interface StoryBusiness {
    id: string;
    name: string;
    active: boolean;
    subscription_expires_at: string | null;
    category: string;
    description?: string;
    image_url?: string;
    type?: 'business' | 'classified';
}

interface Props {
    businesses: StoryBusiness[];
    categoryIcons: Record<string, string>;
}

type Moment = 'mañana' | 'mediodía' | 'tarde' | 'noche';
type Sky = 'lluvia' | 'tormenta' | 'nublado' | 'despejado';

interface Weather {
    temperature: number;
    code: number;
    isDay: boolean;
}

interface StoryContext {
    moment: Moment;
    sky: Sky;
    temp: number | null;
    hot: boolean;
    cold: boolean;
    timeLabel: string;
    dateLabel: string;
    weatherLabel: string;
    weatherEmoji: string;
}

const SKY_FROM_CODE = (code: number): Sky => {
    if (code >= 95) return 'tormenta';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 86) || (code >= 71 && code <= 77)) return 'lluvia';
    if (code === 3 || code === 45 || code === 48) return 'nublado';
    return 'despejado';
};

const WEATHER_TEXT: Record<Sky, string> = {
    tormenta: 'Tormenta',
    lluvia: 'Lluvia',
    nublado: 'Nublado',
    despejado: 'Despejado'
};

function momentFromHour(h: number): Moment {
    if (h >= 6 && h < 12) return 'mañana';
    if (h >= 12 && h < 15) return 'mediodía';
    if (h >= 15 && h < 20) return 'tarde';
    return 'noche';
}

function buildContext(weather: Weather | null): StoryContext {
    const now = new Date();
    const hour = Number(new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(now));
    const moment = momentFromHour(hour);
    const sky = weather ? SKY_FROM_CODE(weather.code) : 'despejado';
    const temp = weather ? Math.round(weather.temperature) : null;
    const isNight = moment === 'noche';
    const weatherEmoji =
        sky === 'tormenta' ? '⛈️' :
        sky === 'lluvia' ? '🌧️' :
        sky === 'nublado' ? '☁️' :
        isNight ? '🌙' : '☀️';
    const dateLabel = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: TZ }).format(now);
    return {
        moment,
        sky,
        temp,
        hot: temp !== null && temp >= 28,
        cold: temp !== null && temp <= 12,
        timeLabel: new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }).format(now),
        dateLabel: dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1),
        weatherLabel: weather ? WEATHER_TEXT[sky] : '',
        weatherEmoji
    };
}

// Rubros que mejor encajan según el momento y el clima (en orden de preferencia)
const MOMENT_PREFS: Record<Moment, string[]> = {
    'mañana': ['Almacén', 'Gastronomía', 'Salud', 'Servicios', 'Educación', 'Mascotas'],
    'mediodía': ['Gastronomía', 'Almacén', 'Servicios', 'Salud'],
    'tarde': ['Moda', 'Estética', 'Deportes', 'Librería/Regalería', 'Mascotas', 'Gastronomía'],
    'noche': ['Gastronomía', 'Tecnología', 'Moda', 'Inmobiliaria', 'Casa/Construcción']
};

function suggestCategory(ctx: StoryContext, counts: Record<string, number>): string | null {
    let prefs: string[] = [];
    if (ctx.sky === 'lluvia' || ctx.sky === 'tormenta') prefs.push('Gastronomía', 'Tecnología', 'Librería/Regalería', 'Servicios', 'Casa/Construcción');
    if (ctx.hot) prefs.push('Deportes', 'Estética', 'Moda', 'Gastronomía');
    if (ctx.cold) prefs.push('Moda', 'Gastronomía', 'Salud', 'Casa/Construcción');
    prefs = [...prefs, ...MOMENT_PREFS[ctx.moment]];
    // Prioriza rubros con 3 o más negocios, si no, con al menos 1
    const withThree = prefs.filter(c => (counts[c] || 0) >= 3);
    if (withThree.length) {
        // un poco de variedad entre los dos primeros candidatos
        const top = withThree.slice(0, 2);
        return top[Math.floor(Math.random() * top.length)];
    }
    const withAny = prefs.find(c => (counts[c] || 0) > 0);
    if (withAny) return withAny;
    const all = Object.keys(counts).filter(c => counts[c] > 0);
    return all.length ? all[0] : null;
}

const CATEGORY_TAGLINE: Record<string, string> = {
    'Almacén': 'para hacer las compras',
    'Casa/Construcción': 'para tu casa',
    'Deportes': 'para moverte',
    'Educación': 'para aprender',
    'Estética': 'para mimarte',
    'Gastronomía': 'para comer rico',
    'Inmobiliaria': 'para encontrar tu lugar',
    'Librería/Regalería': 'para regalar',
    'Mascotas': 'para tu mascota',
    'Moda': 'para renovar el placard',
    'Otros': 'que tenés que conocer',
    'Salud': 'para cuidarte',
    'Servicios': 'que te resuelven',
    'Tecnología': 'para estar conectado',
    'Vehículos': 'para tu vehículo'
};

function headlineFor(ctx: StoryContext, category: string): string {
    const t = ctx.temp;
    if (ctx.sky === 'tormenta') return 'Tarde de tormenta ⛈️';
    if (ctx.sky === 'lluvia') return category === 'Gastronomía' ? 'Día de lluvia, ¿pedimos algo? 🌧️' : 'Día de lluvia 🌧️';
    if (ctx.hot && ctx.moment !== 'noche') return `¡Hace ${t}°C en La Docta! 🔥`;
    if (ctx.cold) return `Brrr… ${t}°C afuera 🥶`;
    switch (ctx.moment) {
        case 'mañana': return '¡Buen día, Docta! ☀️';
        case 'mediodía': return category === 'Gastronomía' ? '¿Qué comemos hoy? 🍽️' : '¡Buen mediodía! 🌤️';
        case 'tarde': return 'Plan para esta tarde 🌇';
        default: return '¡Buenas noches! 🌙';
    }
}

interface Theme {
    stops: [string, string, string];
    accent: string;
    deco: 'sun' | 'moon' | 'rain' | 'clouds' | 'sunset';
}

function themeFor(ctx: StoryContext): Theme {
    if (ctx.sky === 'lluvia' || ctx.sky === 'tormenta') return { stops: ['#0f2b46', '#24557d', '#5f93bd'], accent: '#7dd3fc', deco: 'rain' };
    if (ctx.moment === 'noche') return { stops: ['#0b1026', '#2a2370', '#6d28d9'], accent: '#c4b5fd', deco: 'moon' };
    if (ctx.sky === 'nublado') return { stops: ['#4b6584', '#6c8eaa', '#0d9488'], accent: '#99f6e4', deco: 'clouds' };
    if (ctx.hot) return { stops: ['#ff8a00', '#f6511d', '#d7263d'], accent: '#fedf00', deco: 'sun' };
    if (ctx.cold) return { stops: ['#5b8def', '#4f46e5', '#312e81'], accent: '#bae6fd', deco: 'clouds' };
    switch (ctx.moment) {
        case 'mañana': return { stops: ['#ffae42', '#ff7a59', '#e94e77'], accent: '#ffffff', deco: 'sun' };
        case 'mediodía': return { stops: ['#19c6b4', '#0d9488', '#009b3a'], accent: '#fedf00', deco: 'sun' };
        default: return { stops: ['#ff9a3c', '#f2547d', '#7b4bd6'], accent: '#ffd6a5', deco: 'sunset' };
    }
}

function shuffle<T>(arr: T[]): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function pickThree(list: StoryBusiness[]): StoryBusiness[] {
    // Al azar, pero priorizando los que tienen imagen
    const shuffled = shuffle(list);
    shuffled.sort((a, b) => Number(!!b.image_url) - Number(!!a.image_url));
    return shuffled.slice(0, 3);
}

function loadImage(src: string, cors = true): Promise<HTMLImageElement | null> {
    return new Promise(resolve => {
        const img = new Image();
        if (cors) img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
    });
}

let fontPromise: Promise<void> | null = null;
function ensureFont(): Promise<void> {
    if (!fontPromise) {
        fontPromise = new Promise<void>(resolve => {
            if (!document.getElementById('story-font')) {
                const link = document.createElement('link');
                link.id = 'story-font';
                link.rel = 'stylesheet';
                link.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;800&display=swap';
                document.head.appendChild(link);
            }
            Promise.all([
                document.fonts.load(`800 80px Poppins`),
                document.fonts.load(`600 40px Poppins`),
                document.fonts.load(`500 30px Poppins`)
            ]).then(() => resolve(), () => resolve());
            setTimeout(resolve, 2500);
        });
    }
    return fontPromise;
}

// ---------- Helpers de dibujo ----------
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
    const words = text.replace(/\s+/g, ' ').trim().split(' ');
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width <= maxWidth || !line) {
            line = test;
        } else {
            lines.push(line);
            line = word;
            if (lines.length === maxLines) break;
        }
    }
    if (lines.length < maxLines && line) lines.push(line);
    const consumed = lines.join(' ').length;
    if (consumed < text.replace(/\s+/g, ' ').trim().length && lines.length) {
        let last = lines[lines.length - 1];
        while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) last = last.slice(0, -1);
        lines[lines.length - 1] = last.replace(/[\s,.;:]+$/, '') + '…';
    }
    // Una sola palabra más ancha que el máximo
    return lines.map(l => {
        if (ctx.measureText(l).width <= maxWidth) return l;
        let s = l;
        while (s.length > 1 && ctx.measureText(s + '…').width > maxWidth) s = s.slice(0, -1);
        return s + '…';
    });
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
    const scale = Math.max(w / img.width, h / img.height);
    const sw = w / scale;
    const sh = h / scale;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function drawDecorations(ctx: CanvasRenderingContext2D, theme: Theme) {
    // Burbujas suaves de fondo
    ctx.save();
    const blobs: [number, number, number, number][] = [
        [-120, 520, 360, 0.08], [1180, 900, 420, 0.07], [180, 1780, 300, 0.07], [960, 1650, 200, 0.06]
    ];
    for (const [x, y, r, a] of blobs) {
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    ctx.save();
    if (theme.deco === 'sun' || theme.deco === 'sunset') {
        const cx = 970, cy = theme.deco === 'sunset' ? 260 : 170, r = 110;
        const glow = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 2.6);
        glow.addColorStop(0, 'rgba(255,240,150,0.55)');
        glow.addColorStop(1, 'rgba(255,240,150,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.deco === 'sunset' ? '#ffd28a' : '#fff1a8';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
    } else if (theme.deco === 'moon') {
        // Estrellas
        const stars = [[90, 300], [240, 420], [420, 260], [700, 380], [820, 210], [990, 560], [140, 640], [610, 560], [1010, 760], [60, 900]];
        for (const [x, y] of stars) {
            ctx.fillStyle = 'rgba(255,255,255,0.85)';
            ctx.beginPath();
            ctx.arc(x, y, 4 + ((x + y) % 4), 0, Math.PI * 2);
            ctx.fill();
        }
        const cx = 960, cy = 230;
        const glow = ctx.createRadialGradient(cx, cy, 60, cx, cy, 260);
        glow.addColorStop(0, 'rgba(255,255,230,0.35)');
        glow.addColorStop(1, 'rgba(255,255,230,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, 260, 0, Math.PI * 2);
        ctx.fill();
        const moon = document.createElement('canvas');
        moon.width = moon.height = 220;
        const m = moon.getContext('2d')!;
        m.fillStyle = '#fff8dc';
        m.beginPath();
        m.arc(110, 110, 105, 0, Math.PI * 2);
        m.fill();
        m.globalCompositeOperation = 'destination-out';
        m.beginPath();
        m.arc(160, 75, 95, 0, Math.PI * 2);
        m.fill();
        ctx.drawImage(moon, cx - 110, cy - 110);
    } else if (theme.deco === 'rain') {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        for (let i = 0; i < 70; i++) {
            const x = (i * 157) % W;
            const y = (i * 263) % H;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 18, y + 55);
            ctx.stroke();
        }
    }
    if (theme.deco === 'rain' || theme.deco === 'clouds') {
        const cloud = (x: number, y: number, s: number, a: number) => {
            ctx.fillStyle = `rgba(255,255,255,${a})`;
            ctx.beginPath();
            ctx.arc(x, y, 70 * s, 0, Math.PI * 2);
            ctx.arc(x + 80 * s, y - 35 * s, 90 * s, 0, Math.PI * 2);
            ctx.arc(x + 180 * s, y, 70 * s, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(x, y - 10 * s, 180 * s, 80 * s);
        };
        cloud(820, 150, 1.0, 0.25);
        cloud(-80, 560, 0.9, 0.15);
    }
    ctx.restore();
}

async function renderStory(
    canvas: HTMLCanvasElement,
    picks: StoryBusiness[],
    category: string,
    icon: string,
    sctx: StoryContext
) {
    await ensureFont();
    const [logo, ...imgs] = await Promise.all([
        loadImage('/header-logo.png', false),
        ...picks.map(b => (b.image_url ? loadImage(b.image_url) : Promise.resolve(null)))
    ]);

    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;
    const theme = themeFor(sctx);

    // Fondo
    const bg = ctx.createLinearGradient(0, 0, W * 0.35, H);
    bg.addColorStop(0, theme.stops[0]);
    bg.addColorStop(0.55, theme.stops[1]);
    bg.addColorStop(1, theme.stops[2]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    drawDecorations(ctx, theme);

    // Logo en una pastilla blanca
    const pillW = 600, pillH = 176, pillX = (W - pillW) / 2, pillY = 110;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.18)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.restore();
    if (logo) {
        const lw = 500;
        const lh = lw * (logo.height / logo.width);
        ctx.drawImage(logo, (W - lw) / 2, pillY + (pillH - lh) / 2, lw, lh);
    }

    // Chip de hora + clima
    ctx.font = `600 34px ${FONT}`;
    const chipText = [
        `🕒 ${sctx.timeLabel}`,
        sctx.temp !== null ? `${sctx.weatherEmoji} ${sctx.temp}°C ${sctx.weatherLabel}` : null
    ].filter(Boolean).join('   ·   ');
    const chipW = ctx.measureText(chipText).width + 70;
    const chipY = 320;
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    roundRect(ctx, (W - chipW) / 2, chipY, chipW, 70, 35);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(chipText, W / 2, chipY + 37);

    ctx.font = `500 30px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(sctx.dateLabel, W / 2, chipY + 112);

    // Titular
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = '#ffffff';
    let headSize = 84;
    const headline = headlineFor(sctx, category);
    ctx.font = `800 ${headSize}px ${FONT}`;
    let headLines = wrapLines(ctx, headline, W - 140, 2);
    while (headLines.some(l => l.endsWith('…')) && headSize > 60) {
        headSize -= 6;
        ctx.font = `800 ${headSize}px ${FONT}`;
        headLines = wrapLines(ctx, headline, W - 140, 2);
    }
    let y = 520;
    for (const line of headLines) {
        ctx.fillText(line, W / 2, y);
        y += headSize * 1.12;
    }
    ctx.restore();

    // Subtítulo
    const n = picks.length;
    const sub = `${n === 1 ? 'Uno' : n} de ${icon} ${category} ${CATEGORY_TAGLINE[category] || ''}`.trim();
    ctx.font = `600 36px ${FONT}`;
    ctx.fillStyle = theme.accent;
    const subLines = wrapLines(ctx, sub, W - 160, 2);
    y += 6;
    for (const line of subLines) {
        ctx.fillText(line, W / 2, y);
        y += 48;
    }

    // Tarjetas
    const cardX = 70, cardW = W - 140, cardH = 240, gap = 24, img = 196;
    const blockH = n * cardH + (n - 1) * gap;
    const areaTop = y + 24;
    const areaBottom = 1600;
    let cy = areaTop + Math.max(0, (areaBottom - areaTop - blockH) / 2);

    picks.forEach((b, i) => {
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.22)';
        ctx.shadowBlur = 40;
        ctx.shadowOffsetY = 14;
        ctx.fillStyle = '#ffffff';
        roundRect(ctx, cardX, cy, cardW, cardH, 40);
        ctx.fill();
        ctx.restore();

        // Imagen
        const ix = cardX + 24, iy = cy + (cardH - img) / 2;
        ctx.save();
        roundRect(ctx, ix, iy, img, img, 30);
        ctx.clip();
        const picture = imgs[i];
        if (picture) {
            drawCover(ctx, picture, ix, iy, img, img);
        } else {
            const g = ctx.createLinearGradient(ix, iy, ix + img, iy + img);
            g.addColorStop(0, theme.stops[0]);
            g.addColorStop(1, theme.stops[2]);
            ctx.fillStyle = g;
            ctx.fillRect(ix, iy, img, img);
            ctx.font = `100px ${FONT}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(icon, ix + img / 2, iy + img / 2 + 6);
        }
        ctx.restore();

        // Número
        ctx.fillStyle = '#009b3a';
        ctx.beginPath();
        ctx.arc(ix + 14, iy + 14, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = `800 32px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), ix + 14, iy + 16);

        // Texto
        const tx = ix + img + 34;
        const tw = cardX + cardW - tx - 30;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        ctx.font = `800 46px ${FONT}`;
        const nameLines = wrapLines(ctx, b.name, tw, 2);
        ctx.font = `500 28px ${FONT}`;
        const descLines = b.description ? wrapLines(ctx, b.description, tw, nameLines.length > 1 ? 2 : 3) : [];
        const textH = nameLines.length * 52 + (descLines.length ? 12 + descLines.length * 36 : 0);
        let ty = cy + (cardH - textH) / 2 + 40;

        ctx.font = `800 46px ${FONT}`;
        ctx.fillStyle = '#111827';
        for (const line of nameLines) {
            ctx.fillText(line, tx, ty);
            ty += 52;
        }
        if (descLines.length) {
            ty += 4;
            ctx.font = `500 28px ${FONT}`;
            ctx.fillStyle = '#6b7280';
            for (const line of descLines) {
                ctx.fillText(line, tx, ty);
                ty += 36;
            }
        }
        cy += cardH + gap;
    });

    // CTA
    const ctaY = Math.max(cy + 16, 1620);
    ctx.font = `800 40px ${FONT}`;
    const ctaText = '👉 ladoctavende.com.ar';
    const ctaW = ctx.measureText(ctaText).width + 100;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.2)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#fedf00';
    roundRect(ctx, (W - ctaW) / 2, ctaY, ctaW, 96, 48);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#1a1a1a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, W / 2, ctaY + 50);
    ctx.font = `600 30px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText('Encontrá estos y más negocios de La Docta', W / 2, ctaY + 150);
}

export default function InstagramStoryGenerator({ businesses, categoryIcons }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [weather, setWeather] = useState<Weather | null>(null);
    const [weatherLoaded, setWeatherLoaded] = useState(false);
    const [categoryMode, setCategoryMode] = useState<string>('auto');
    const [autoCategory, setAutoCategory] = useState<string | null>(null);
    const [picks, setPicks] = useState<StoryBusiness[]>([]);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [rendering, setRendering] = useState(false);
    const [sharing, setSharing] = useState(false);
    const [renderKey, setRenderKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${WEATHER_LAT}&longitude=${WEATHER_LON}` +
            `&current=temperature_2m,weather_code,is_day&timezone=${encodeURIComponent(TZ)}`;
        fetch(url)
            .then(r => r.json())
            .then(d => {
                if (!cancelled && d?.current) {
                    setWeather({ temperature: d.current.temperature_2m, code: d.current.weather_code, isDay: !!d.current.is_day });
                }
            })
            .catch(err => console.error('Error clima historia:', err))
            .finally(() => !cancelled && setWeatherLoaded(true));
        return () => { cancelled = true; };
    }, []);

    const eligible = useMemo(
        () => businesses.filter(b => b.active && b.type !== 'classified' && !isSubscriptionExpired(b.subscription_expires_at)),
        [businesses]
    );

    const counts = useMemo(() => {
        const c: Record<string, number> = {};
        eligible.forEach(b => b.category.split(',').forEach(cat => {
            const k = cat.trim();
            if (k) c[k] = (c[k] || 0) + 1;
        }));
        return c;
    }, [eligible]);

    const sctx = useMemo(() => buildContext(weather), [weather, renderKey]); // renderKey refresca la hora

    useEffect(() => {
        if (!weatherLoaded) return;
        setAutoCategory(suggestCategory(sctx, counts));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [weatherLoaded, counts]);

    const category = categoryMode === 'auto' ? autoCategory : categoryMode;

    const reshuffle = useCallback(() => {
        if (!category) return;
        const list = eligible.filter(b => b.category.split(',').map(c => c.trim()).includes(category));
        setPicks(pickThree(list));
        setRenderKey(k => k + 1);
    }, [category, eligible]);

    useEffect(() => { reshuffle(); }, [reshuffle]);

    useEffect(() => {
        if (!category || !picks.length || !canvasRef.current) return;
        let cancelled = false;
        setRendering(true);
        renderStory(canvasRef.current, picks, category, categoryIcons[category] || '✨', sctx)
            .then(() => {
                if (cancelled || !canvasRef.current) return;
                canvasRef.current.toBlob(blob => {
                    if (!blob || cancelled) return;
                    setPreviewUrl(prev => {
                        if (prev) URL.revokeObjectURL(prev);
                        return URL.createObjectURL(blob);
                    });
                }, 'image/png');
            })
            .catch(err => console.error('Error generando historia:', err))
            .finally(() => !cancelled && setRendering(false));
        return () => { cancelled = true; };
    }, [picks, category, sctx, categoryIcons]);

    const fileName = `historia-${(category || 'ladoctavende').toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.png`;

    const getBlob = (): Promise<Blob | null> =>
        new Promise(resolve => canvasRef.current ? canvasRef.current.toBlob(resolve, 'image/png') : resolve(null));

    const handleDownload = async () => {
        const blob = await getBlob();
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    };

    const handleShare = async () => {
        const blob = await getBlob();
        if (!blob) return;
        const file = new File([blob], fileName, { type: 'image/png' });
        const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
        if (nav.share && nav.canShare?.({ files: [file] })) {
            setSharing(true);
            try {
                await nav.share({ files: [file], title: 'La Docta Vende' });
            } catch {
                // el usuario canceló
            } finally {
                setSharing(false);
            }
        } else {
            await handleDownload();
            alert('Tu navegador no permite compartir directo. La imagen se descargó: subila como historia desde Instagram.');
        }
    };

    const sortedCats = Object.keys(counts).sort();

    return (
        <div className="story-gen">
            <div className="glass-card story-controls">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Instagram size={20} color="#e1306c" />
                    <h2 style={{ fontSize: '1.05rem', margin: 0 }}>Historia de Instagram</h2>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: 0 }}>
                    Arma una imagen 1080×1920 con 3 negocios activos al azar del rubro elegido. El diseño y el texto cambian según la hora y el clima actual de La Docta.
                </p>

                <div className="story-context">
                    <span>🕒 {sctx.timeLabel} · {sctx.moment}</span>
                    {weather ? <span>{sctx.weatherEmoji} {sctx.temp}°C {sctx.weatherLabel}</span> : <span>{weatherLoaded ? 'Sin datos de clima' : 'Cargando clima…'}</span>}
                </div>

                <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)' }}>RUBRO</label>
                <select
                    className="input-field"
                    value={categoryMode}
                    onChange={e => setCategoryMode(e.target.value)}
                    style={{ margin: 0, padding: '10px 12px', fontSize: '0.95rem' }}
                >
                    <option value="auto">
                        ✨ Automático{autoCategory ? `: ${categoryIcons[autoCategory] || ''} ${autoCategory}` : ''}
                    </option>
                    {sortedCats.map(c => (
                        <option key={c} value={c}>
                            {categoryIcons[c] || '✨'} {c} ({counts[c]})
                        </option>
                    ))}
                </select>
                {category && (counts[category] || 0) < 3 && (
                    <p style={{ fontSize: '0.78rem', color: '#b45309', margin: 0 }}>
                        Este rubro tiene solo {counts[category] || 0} negocio{(counts[category] || 0) === 1 ? '' : 's'} activo{(counts[category] || 0) === 1 ? '' : 's'}.
                    </p>
                )}

                <div className="story-actions">
                    <button className="btn-primary story-btn-ig" onClick={handleShare} disabled={rendering || sharing || !previewUrl}>
                        <Share2 size={18} /> Compartir
                    </button>
                    <button className="btn-primary story-btn-secondary" onClick={reshuffle} disabled={rendering || !category}>
                        <Shuffle size={18} /> Otra combinación
                    </button>
                    <button className="btn-primary story-btn-secondary" onClick={handleDownload} disabled={rendering || !previewUrl}>
                        <Download size={18} /> Descargar
                    </button>
                </div>
                {picks.length > 0 && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        En la imagen: {picks.map(p => p.name).join(' · ')}
                    </div>
                )}
            </div>

            <div className="story-preview">
                {!category && weatherLoaded && <p style={{ color: 'var(--text-muted)' }}>No hay negocios activos para armar la historia.</p>}
                {previewUrl && <img src={previewUrl} alt="Vista previa de la historia" style={{ opacity: rendering ? 0.5 : 1 }} />}
                {rendering && (
                    <div className="story-loading"><Loader2 size={28} className="spin" /></div>
                )}
                <canvas ref={canvasRef} style={{ display: 'none' }} />
            </div>
        </div>
    );
}
