import { useEffect, useRef, useState } from 'react';
import type { ElementType } from 'react';
import { Sun, Cloud, CloudSun, CloudFog, CloudDrizzle, CloudRain, CloudSnow, CloudLightning, Droplets, Wind } from 'lucide-react';

// Docta - Urbanización Inteligente (zona oeste de Córdoba, autopista a Carlos Paz)
const WEATHER_LAT = -31.4629099;
const WEATHER_LON = -64.3051004;
const WEATHER_TZ = 'America/Argentina/Cordoba';

const WEATHER_MAP: Record<number, [string, ElementType]> = {
    0: ['Despejado', Sun], 1: ['Mayormente despejado', CloudSun], 2: ['Parcialmente nublado', CloudSun], 3: ['Nublado', Cloud],
    45: ['Niebla', CloudFog], 48: ['Niebla', CloudFog],
    51: ['Llovizna leve', CloudDrizzle], 53: ['Llovizna', CloudDrizzle], 55: ['Llovizna intensa', CloudDrizzle],
    56: ['Llovizna helada', CloudDrizzle], 57: ['Llovizna helada', CloudDrizzle],
    61: ['Lluvia leve', CloudRain], 63: ['Lluvia', CloudRain], 65: ['Lluvia intensa', CloudRain],
    66: ['Lluvia helada', CloudRain], 67: ['Lluvia helada', CloudRain],
    71: ['Nevada leve', CloudSnow], 73: ['Nevada', CloudSnow], 75: ['Nevada intensa', CloudSnow], 77: ['Granizo fino', CloudSnow],
    80: ['Chubascos leves', CloudRain], 81: ['Chubascos', CloudRain], 82: ['Chubascos intensos', CloudRain],
    85: ['Chubascos de nieve', CloudSnow], 86: ['Chubascos de nieve', CloudSnow],
    95: ['Tormenta', CloudLightning], 96: ['Tormenta con granizo', CloudLightning], 99: ['Tormenta con granizo', CloudLightning],
};

function weatherInfo(code: number): [string, ElementType] {
    return WEATHER_MAP[code] || ['—', Cloud];
}

function compass(deg: number) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
    return dirs[Math.round(deg / 45) % 8];
}

interface CurrentWeather {
    temperature_2m: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    wind_direction_10m: number;
    weather_code: number;
}

interface WeatherWidgetProps {
    label?: string;
    variant?: 'light' | 'dark';
}

export default function WeatherWidget({ label, variant = 'light' }: WeatherWidgetProps) {
    const [weather, setWeather] = useState<CurrentWeather | null>(null);
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let cancelled = false;

        async function fetchWeather() {
            try {
                const url = `https://api.open-meteo.com/v1/forecast?latitude=${WEATHER_LAT}&longitude=${WEATHER_LON}` +
                    `&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code` +
                    `&timezone=${encodeURIComponent(WEATHER_TZ)}`;
                const res = await fetch(url);
                if (!res.ok) throw new Error('http ' + res.status);
                const data = await res.json();
                if (!cancelled) setWeather(data.current);
            } catch (error) {
                console.error('Error fetching weather:', error);
            }
        }

        fetchWeather();
        const interval = setInterval(fetchWeather, 15 * 60 * 1000);
        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, []);

    useEffect(() => {
        function handleClickOutside(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    if (!weather) return null;

    const [condLabel, Icon] = weatherInfo(weather.weather_code);
    const isDark = variant === 'dark';

    return (
        <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
            <button
                type="button"
                onClick={() => setOpen(o => !o)}
                title={condLabel}
                style={{
                    display: 'flex', alignItems: 'center', gap: '6px',
                    background: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0, 155, 58, 0.08)',
                    border: isDark ? '1px solid rgba(255,255,255,0.15)' : 'none',
                    borderRadius: '999px',
                    padding: label ? '6px 14px' : '5px 10px', cursor: 'pointer',
                    color: isDark ? 'rgba(255,255,255,0.9)' : 'var(--text-main)'
                }}
            >
                <Icon size={18} color={isDark ? '#fedf00' : 'var(--primary)'} />
                {label && <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{label}</span>}
                <span style={{ fontSize: '0.85rem', fontWeight: 700 }}>{Math.round(weather.temperature_2m)}°C</span>
            </button>

            {open && (
                <div style={{
                    position: 'absolute', top: 'calc(100% + 8px)', left: '50%', transform: 'translateX(-50%)',
                    background: 'white', borderRadius: '16px', border: '1px solid var(--border-light)',
                    boxShadow: '0 20px 25px -5px rgba(0,0,0,0.15)', padding: '1rem', width: '220px', zIndex: 200
                }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: '0.6rem' }}>
                        CLIMA ACTUAL
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                        <Icon size={36} color="var(--primary)" />
                        <div>
                            <div style={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1 }}>{Math.round(weather.temperature_2m)}°C</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{condLabel}</div>
                        </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Droplets size={14} /> Humedad <b style={{ color: 'var(--text-main)' }}>{Math.round(weather.relative_humidity_2m)}%</b>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                            <Wind size={14} /> Viento <b style={{ color: 'var(--text-main)' }}>{Math.round(weather.wind_speed_10m)} km/h ({compass(weather.wind_direction_10m)})</b>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
