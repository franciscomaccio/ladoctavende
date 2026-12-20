import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Tag, MessageCircle, MapPin, Globe, CalendarClock } from 'lucide-react';
import { linkify } from '../utils/textUtils';
import type { Business, Promotion } from '../types/database';
import { recordBusinessEvent } from '../lib/analytics';
import { useAuth } from '../hooks/useAuth';

interface PromotionWithBusiness extends Promotion {
    businesses: Business;
}

import { CATEGORIES } from '../lib/categories';
import { formatDate } from '../utils/dateUtils';
import ChipRow from '../components/public/ChipRow';
import SearchBox from '../components/public/SearchBox';
import DetailSheet from '../components/public/DetailSheet';
const DAYS = [
    { id: 0, name: 'Dom' },
    { id: 1, name: 'Lun' },
    { id: 2, name: 'Mar' },
    { id: 3, name: 'Mié' },
    { id: 4, name: 'Jue' },
    { id: 5, name: 'Vie' },
    { id: 6, name: 'Sáb' }
];


export default function Promotions() {
    const { loading: authLoading, isAdmin } = useAuth();
    const [promotions, setPromotions] = useState<PromotionWithBusiness[]>([]);
    const [filteredPromos, setFilteredPromos] = useState<PromotionWithBusiness[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDay, setSelectedDay] = useState<number | null>(new Date().getDay());
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedPromotion, setSelectedPromotion] = useState<PromotionWithBusiness | null>(null);
    const location = useLocation();

    useEffect(() => {
        const state = location.state as { businessName?: string };
        if (state?.businessName) {
            setSearchTerm(state.businessName);
            setSelectedDay(null); // Set to "Todos"
            // Clear location state to avoid re-applying on manual refreshes if needed, 
            // though React Router state persisted in location is usually fine for one-off hit.
            // But actually, we want it to stay for as long as the user is on this page from that hit.
        }
    }, [location.state]);

    useEffect(() => {
        fetchPromotions();
    }, []);

    useEffect(() => {
        filterPromos();
    }, [searchTerm, promotions, selectedDay, selectedCategory]);

    function filterPromos() {
        const lowerSearch = searchTerm.toLowerCase();
        let filtered = promotions.filter(p =>
            p.title.toLowerCase().includes(lowerSearch) ||
            p.description?.toLowerCase().includes(lowerSearch) ||
            p.businesses.name.toLowerCase().includes(lowerSearch)
        );

        if (selectedDay !== null) {
            filtered = filtered.filter(p => p.days_of_week.includes(selectedDay));
        }

        if (selectedCategory) {
            filtered = filtered.filter(p => p.businesses.category?.split(',').map(s => s.trim()).includes(selectedCategory));
        }

        setFilteredPromos(filtered);
    }

    // Debounce view tracking to avoid flooding the DB
    useEffect(() => {
        if (filteredPromos.length === 0 || authLoading || isAdmin) return;

        const timer = setTimeout(() => {
            filteredPromos.forEach(p => recordBusinessEvent(p.businesses.id, 'view', p.id));
        }, 1000);

        return () => clearTimeout(timer);
    }, [filteredPromos, authLoading, isAdmin]);

    async function fetchPromotions() {
        try {
            const { data, error } = await supabase
                .from('promotions')
                .select('*, businesses(*)')
                .returns<PromotionWithBusiness[]>();

            if (error) throw error;
            // Only show promos from active businesses and those that haven't expired
            const now = new Date();
            now.setHours(0, 0, 0, 0);

            const promos = data?.filter(p => {
                const isActive = p.businesses?.active;
                const isNotExpired = !p.valid_until || new Date(p.valid_until) >= now;
                return isActive && isNotExpired;
            }) || [];

            setPromotions(promos.sort(() => Math.random() - 0.5));
        } catch (error) {
            console.error('Error fetching promotions:', error);
        } finally {
            setLoading(false);
        }
    }

    const openWhatsApp = (e: React.MouseEvent, businessId: string, phone: string, promoId?: string) => {
        e.stopPropagation();
        recordBusinessEvent(businessId, 'whatsapp', promoId);
        const cleanPhone = phone.replace(/\D/g, '');
        const message = encodeURIComponent("Hola, te escribo desde ladoctavende.com.ar");
        window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
    };

    const openMaps = (e: React.MouseEvent, businessId: string, lat: number, lng: number, promoId?: string) => {
        e.stopPropagation();
        recordBusinessEvent(businessId, 'map', promoId);
        window.open(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, '_blank');
    };

    const today = new Date().getDay();
    const accent = { '--section-accent': '#dc2626', '--section-accent-soft': 'rgba(220,38,38,0.1)' } as React.CSSProperties;
    const countForDay = (d: number) => promotions.filter(p => p.days_of_week.includes(d)).length;
    const sp = selectedPromotion;

    return (
        <div className="container-wide section-page" style={accent}>
            <div className="section-head">
                <div>
                    <h1>Promos</h1>
                    <p>Descuentos y ofertas de negocios de la zona</p>
                </div>
                {!loading && <span className="section-count">{filteredPromos.length} promos</span>}
            </div>

            <div className="filter-bar">
                <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Buscar promos o negocios..." />
                <ChipRow<number | null>
                    ariaLabel="Día"
                    value={selectedDay}
                    onChange={setSelectedDay}
                    options={[
                        { value: null, label: 'Todos los días' },
                        ...[0, 1, 2, 3, 4, 5, 6].map(i => (today + i) % 7).map(d => ({
                            value: d,
                            label: d === today ? 'Hoy' : DAYS[d].name,
                            badge: !loading ? <small>{countForDay(d)}</small> : undefined
                        }))
                    ]}
                />
                <ChipRow<string | null>
                    ariaLabel="Rubros"
                    value={selectedCategory}
                    onChange={setSelectedCategory}
                    options={[
                        { value: null, label: 'Todos los rubros' },
                        ...CATEGORIES.map(c => ({ value: c.name, label: c.name, icon: c.icon }))
                    ]}
                />
            </div>

            {loading ? (
                <div className="list-grid">
                    {[0, 1, 2].map(i => <div key={i} className="skeleton" style={{ height: 150 }} />)}
                </div>
            ) : filteredPromos.length > 0 ? (
                <div className="list-grid">
                    {filteredPromos.map(promo => (
                        <button
                            type="button"
                            key={promo.id}
                            className="promo-card"
                            onClick={() => {
                                recordBusinessEvent(promo.businesses.id, 'open', promo.id);
                                setSelectedPromotion(promo);
                            }}
                        >
                            <div className="promo-card-top">
                                <div className="promo-media">
                                    {(promo.image_url || promo.businesses.image_url) ? (
                                        <img src={promo.image_url || promo.businesses.image_url!} alt={promo.title} loading="lazy" />
                                    ) : (
                                        <Tag size={28} color="#fecaca" />
                                    )}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                    <div className="promo-biz">{promo.businesses.name}</div>
                                    <h3>{promo.title}</h3>
                                </div>
                            </div>
                            <div className="promo-card-bottom">
                                {promo.description && <p>{promo.description}</p>}
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                    <div className="promo-days" aria-label="Días de la promo">
                                        {[1, 2, 3, 4, 5, 6, 0].map(d => (
                                            <span key={d} className={`${promo.days_of_week.includes(d) ? 'on' : ''} ${d === today ? 'today' : ''}`}>
                                                {DAYS[d].name[0]}
                                            </span>
                                        ))}
                                    </div>
                                    {promo.valid_until && (
                                        <span className="tag"><CalendarClock size={11} /> Hasta {formatDate(promo.valid_until)}</span>
                                    )}
                                </div>
                            </div>
                        </button>
                    ))}
                </div>
            ) : (
                <div className="empty-state">
                    <Tag size={36} style={{ opacity: 0.4 }} />
                    <h3>{selectedDay === today ? 'No hay promos para hoy' : 'No hay promos con estos filtros'}</h3>
                    <p>Probá con otro día, otro rubro o buscando algo específico.</p>
                    {(searchTerm || selectedCategory || selectedDay !== null) && (
                        <button type="button" onClick={() => { setSearchTerm(''); setSelectedCategory(null); setSelectedDay(null); }}>Ver todas las promos</button>
                    )}
                </div>
            )}

            {sp && (
                <DetailSheet
                    onClose={() => setSelectedPromotion(null)}
                    image={sp.image_url || sp.businesses.image_url}
                    imageAlt={sp.title}
                    eyebrow={sp.businesses.name}
                    title={sp.title}
                    actions={<>
                        {sp.businesses.phone && (
                            <button className="btn-whatsapp" onClick={(e) => openWhatsApp(e, sp.businesses.id, sp.businesses.phone || '', sp.id)}>
                                <MessageCircle size={20} fill="currentColor" /> WhatsApp
                            </button>
                        )}
                        {sp.businesses.website_url && (
                            <button
                                className="btn-web"
                                onClick={() => {
                                    recordBusinessEvent(sp.businesses.id, 'web', sp.id);
                                    const url = sp.businesses.website_url!.startsWith('http') ? sp.businesses.website_url! : `https://${sp.businesses.website_url}`;
                                    window.open(url, '_blank');
                                }}
                            >
                                <Globe size={20} /> Web
                            </button>
                        )}
                        {sp.businesses.location_lat && sp.businesses.location_lng && (
                            <button className="btn-map" onClick={(e) => openMaps(e, sp.businesses.id, sp.businesses.location_lat || 0, sp.businesses.location_lng || 0, sp.id)}>
                                <MapPin size={20} /> Mapa
                            </button>
                        )}
                    </>}
                >
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                        <span className="tag tag-accent">
                            <CalendarClock size={11} /> {sp.days_of_week.length === 7 ? 'Todos los días' : [1, 2, 3, 4, 5, 6, 0].filter(d => sp.days_of_week.includes(d)).map(d => DAYS[d].name).join(', ')}
                        </span>
                        {sp.valid_until && <span className="tag">Válida hasta {formatDate(sp.valid_until)}</span>}
                    </div>
                    <p className="sheet-text">{linkify(sp.description)}</p>
                </DetailSheet>
            )}
        </div>
    );
}
