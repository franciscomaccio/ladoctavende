import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../lib/supabase';
import { Search, Tag, MessageCircle, MapPin, Globe, Navigation, Loader2, List, Map as MapIcon } from 'lucide-react';
import { linkify } from '../utils/textUtils';
import type { Business, Promotion } from '../types/database';
import { recordBusinessEvent } from '../lib/analytics';
import BusinessMap from '../components/BusinessMap';
import { useAuth } from '../hooks/useAuth';
import { CATEGORIES, categoryIcon, categoryList } from '../lib/categories';
import ChipRow from '../components/public/ChipRow';
import SearchBox from '../components/public/SearchBox';
import DetailSheet from '../components/public/DetailSheet';

interface PromotionWithBusiness extends Promotion {
    businesses: Business;
}

function deg2rad(deg: number) {
    return deg * (Math.PI / 180);
}

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d;
}


export default function Home({ type = 'business' }: { type?: 'business' | 'classified' }) {
    const navigate = useNavigate();
    const { loading: authLoading, isAdmin } = useAuth();
    const [businesses, setBusinesses] = useState<Business[]>([]);
    const [filteredBusinesses, setFilteredBusinesses] = useState<Business[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
    const [viewMode] = useState<'businesses' | 'promotions'>('businesses');
    const [promotions, setPromotions] = useState<PromotionWithBusiness[]>([]);
    const [selectedDay] = useState<number | null>(null);
    const [isMapView, setIsMapView] = useState(false);
    const [sortByProximity, setSortByProximity] = useState(false);
    const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
    const [isLocating, setIsLocating] = useState(false);

    const handleSortByProximityChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const isChecked = e.target.checked;
        if (isChecked) {
            if (!userLocation) {
                if ("geolocation" in navigator) {
                    setIsLocating(true);
                    navigator.geolocation.getCurrentPosition(
                        (position) => {
                            setUserLocation({
                                lat: position.coords.latitude,
                                lng: position.coords.longitude
                            });
                            setSortByProximity(true);
                            setIsLocating(false);
                        },
                        (error) => {
                            console.error("Error getting location", error);
                            alert("No pudimos obtener tu ubicación rápidamente. Por favor, revisá los permisos de tu navegador o dispositivo.");
                            setSortByProximity(false);
                            setIsLocating(false);
                        },
                        {
                            enableHighAccuracy: false, // Much faster, relies on WiFi/IP usually
                            timeout: 10000, // Wait max 10 seconds
                            maximumAge: 600000 // Cache for 10 minutes
                        }
                    );
                } else {
                    alert("Geolocalización no soportada por este navegador.");
                    setSortByProximity(false);
                }
            } else {
                setSortByProximity(true);
            }
        } else {
            setSortByProximity(false);
        }
    };

    useEffect(() => {
        fetchBusinesses();
        fetchPromotions();
    }, [type]);

    useEffect(() => {
        filterContent();
    }, [searchTerm, selectedCategory, selectedDay, businesses, promotions, viewMode, type, sortByProximity, userLocation]);

    async function fetchPromotions() {
        try {
            const { data, error } = await supabase
                .from('promotions')
                .select('*, businesses(*)')
                .returns<PromotionWithBusiness[]>();

            if (error) throw error;
            // Only show promos from active businesses of the current type? 
            // Actually user asked for "promos" to have category filter, 
            // but didn't specify if they should be restricted by type.
            // Usually promos are for businesses, not classifieds.
            // Let's stick to what was there but maybe filter by type if needed?
            // "en la sección de promos, a lo que ya está, agregar el filtro por rubros como está en negocios."
            // For now, let's just make fetchBusinesses filter by type.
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
        }
    }

    async function fetchBusinesses() {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('businesses')
                .select('*')
                .eq('active', true)
                .eq('type', type);

            if (error) throw error;
            const shuffled = (data || []).sort(() => Math.random() - 0.5);
            setBusinesses(shuffled);
        } catch (error) {
            console.error('Error fetching businesses:', error);
        } finally {
            setLoading(false);
        }
    }

    function filterContent() {
        if (viewMode === 'businesses') {
            let filtered = [...businesses];
            if (searchTerm) {
                const lowerSearch = searchTerm.toLowerCase();
                filtered = filtered.filter(b =>
                    b.name.toLowerCase().includes(lowerSearch) ||
                    b.description?.toLowerCase().includes(lowerSearch)
                );
            }
            if (selectedCategory) {
                filtered = filtered.filter(b => b.category?.split(',').map(s => s.trim()).includes(selectedCategory));
            }
            if (sortByProximity && userLocation) {
                filtered.sort((a, b) => {
                    if (!a.location_lat || !a.location_lng) return 1;
                    if (!b.location_lat || !b.location_lng) return -1;
                    const distA = getDistance(userLocation.lat, userLocation.lng, a.location_lat, a.location_lng);
                    const distB = getDistance(userLocation.lat, userLocation.lng, b.location_lat, b.location_lng);
                    return distA - distB;
                });
            }
            setFilteredBusinesses(filtered);
        }
    }

    // Debounce view tracking to avoid flooding the DB while typing
    useEffect(() => {
        if (filteredBusinesses.length === 0 || authLoading || isAdmin) return;

        const timer = setTimeout(() => {
            filteredBusinesses.forEach(b => recordBusinessEvent(b.id, 'view'));
        }, 1000);

        return () => clearTimeout(timer);
    }, [filteredBusinesses, authLoading, isAdmin]);

    const openWhatsApp = (e: React.MouseEvent, businessId: string, phone: string) => {
        e.stopPropagation();
        recordBusinessEvent(businessId, 'whatsapp');
        const cleanPhone = phone.replace(/\D/g, '');
        const message = encodeURIComponent("Hola, te escribo desde ladoctavende.com.ar");
        window.open(`https://wa.me/${cleanPhone}?text=${message}`, '_blank');
    };

    const openMaps = (e: React.MouseEvent, businessId: string, lat: number, lng: number) => {
        e.stopPropagation();
        recordBusinessEvent(businessId, 'map');
        if (lat && lng) {
            window.open(`https://www.google.com/maps?q=${lat},${lng}`, '_blank');
        }
    };

    const isBusiness = type === 'business';
    const accent = isBusiness ? { '--section-accent': '#009b3a', '--section-accent-soft': 'rgba(0,155,58,0.1)' } : { '--section-accent': '#1d4ed8', '--section-accent-soft': 'rgba(29,78,216,0.1)' };
    const promoBusinessIds = new Set(promotions.map(p => p.businesses?.id));
    const noun = isBusiness ? 'negocios' : 'clasificados';

    return (
        <div className="container-wide section-page" style={accent as React.CSSProperties}>
            <Helmet>
                <title>{isBusiness ? 'Negocios en Córdoba - La Docta Vende' : 'Clasificados en Córdoba - La Docta Vende'}</title>
                <meta name="description" content={isBusiness ? 'Explorá los mejores comercios y servicios de Córdoba en un solo lugar.' : 'Encontrá avisos clasificados y productos en Córdoba, Argentina.'} />
            </Helmet>

            <div className="section-head">
                <div>
                    <h1>{isBusiness ? 'Negocios' : 'Clasificados'}</h1>
                    <p>{isBusiness ? 'Comercios y servicios de la zona' : 'Avisos de vecinos: compra, venta y servicios'}</p>
                </div>
                {!loading && <span className="section-count">{filteredBusinesses.length} {noun}</span>}
            </div>

            <div className="filter-bar">
                <div className="search-row">
                    <SearchBox
                        value={searchTerm}
                        onChange={setSearchTerm}
                        placeholder={isBusiness ? 'Buscar negocios...' : 'Buscar clasificados...'}
                    />
                    {isBusiness && (
                        <button
                            type="button"
                            className={`icon-toggle ${isMapView ? 'on' : ''}`}
                            onClick={() => setIsMapView(!isMapView)}
                            aria-pressed={isMapView}
                            title={isMapView ? 'Ver como lista' : 'Ver en mapa'}
                        >
                            {isMapView ? <List size={18} /> : <MapIcon size={18} />}
                            <span>{isMapView ? 'Lista' : 'Mapa'}</span>
                        </button>
                    )}
                </div>
                <ChipRow<string | null>
                    ariaLabel="Rubros"
                    value={selectedCategory}
                    onChange={setSelectedCategory}
                    leading={<>
                        <button
                            type="button"
                            className={`chip ${sortByProximity ? 'active' : ''}`}
                            onClick={() => handleSortByProximityChange({ target: { checked: !sortByProximity } } as React.ChangeEvent<HTMLInputElement>)}
                            disabled={isLocating}
                            aria-pressed={sortByProximity}
                        >
                            {isLocating ? <Loader2 size={15} className="spin" /> : <Navigation size={15} />}
                            {isLocating ? 'Ubicando...' : 'Cerca mío'}
                        </button>
                        <span style={{ width: 1, background: 'var(--border-light)', margin: '6px 2px', flexShrink: 0 }} />
                    </>}
                    options={[
                        { value: null, label: 'Todos' },
                        ...CATEGORIES.map(c => ({ value: c.name, label: c.name, icon: c.icon }))
                    ]}
                />
            </div>

            {loading ? (
                <div className="list-grid">
                    {[0, 1, 2, 3].map(i => <div key={i} className="skeleton" />)}
                </div>
            ) : isMapView && isBusiness ? (
                <div style={{ marginTop: '0.5rem' }}>
                    <BusinessMap
                        businesses={filteredBusinesses}
                        onBusinessClick={(b) => setSelectedBusiness(b)}
                        categoryIcons={CATEGORIES}
                    />
                </div>
            ) : filteredBusinesses.length > 0 ? (
                <div className="list-grid">
                    {filteredBusinesses.map(business => (
                        <div
                            key={business.id}
                            className="list-card"
                            role="button"
                            tabIndex={0}
                            onClick={() => {
                                recordBusinessEvent(business.id, 'open');
                                setSelectedBusiness(business);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    recordBusinessEvent(business.id, 'open');
                                    setSelectedBusiness(business);
                                }
                            }}
                        >
                            <div className="list-card-media">
                                {business.image_url ? (
                                    <img src={business.image_url} alt={business.name} loading="lazy" />
                                ) : (
                                    <span style={{ fontSize: '2rem' }}>{categoryIcon(business.category)}</span>
                                )}
                            </div>
                            <div className="list-card-body">
                                <span className="list-card-eyebrow">{categoryList(business.category).join(' · ')}</span>
                                <h3 className="list-card-title">{business.name}</h3>
                                {business.description && <p className="list-card-desc">{business.description}</p>}
                                {((userLocation && business.location_lat && business.location_lng) || promoBusinessIds.has(business.id)) && (
                                    <div className="list-card-foot">
                                        {promoBusinessIds.has(business.id) && (
                                            <span className="tag tag-promo"><Tag size={11} /> Tiene promo</span>
                                        )}
                                        {userLocation && business.location_lat && business.location_lng && (
                                            <span className="tag"><MapPin size={11} /> {getDistance(userLocation.lat, userLocation.lng, business.location_lat, business.location_lng).toFixed(1)} km</span>
                                        )}
                                    </div>
                                )}
                            </div>
                            {business.phone && (
                                <button
                                    type="button"
                                    className="list-card-quick"
                                    aria-label={`Escribir por WhatsApp a ${business.name}`}
                                    onClick={(e) => openWhatsApp(e, business.id, business.phone || '')}
                                >
                                    <MessageCircle size={20} fill="currentColor" />
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <div className="empty-state">
                    <Search size={36} style={{ opacity: 0.4 }} />
                    <h3>No encontramos {noun}</h3>
                    <p>Probá con otra búsqueda u otro rubro.</p>
                    {(searchTerm || selectedCategory) && (
                        <button type="button" onClick={() => { setSearchTerm(''); setSelectedCategory(null); }}>Limpiar filtros</button>
                    )}
                </div>
            )}

            {selectedBusiness && (
                <DetailSheet
                    onClose={() => setSelectedBusiness(null)}
                    image={selectedBusiness.image_url}
                    imageAlt={selectedBusiness.name}
                    eyebrow={selectedBusiness.category}
                    title={selectedBusiness.name}
                    titleAside={promotions.some(p => p.businesses.id === selectedBusiness.id) && (
                        <button
                            onClick={() => navigate('/promos', { state: { businessName: selectedBusiness.name } })}
                            className="btn-promo-dynamic"
                            style={{
                                color: '#991b1b', border: '1px solid #fecaca', borderRadius: '12px', padding: '8px 12px',
                                display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.8rem',
                                fontWeight: '700', whiteSpace: 'nowrap', marginTop: '4px'
                            }}
                        >
                            <Tag size={16} /> Ver promos
                        </button>
                    )}
                    actions={<>
                        {selectedBusiness.phone && (
                            <button className="btn-whatsapp" onClick={(e) => openWhatsApp(e, selectedBusiness.id, selectedBusiness.phone || '')}>
                                <MessageCircle size={20} fill="currentColor" /> WhatsApp
                            </button>
                        )}
                        {selectedBusiness.website_url && (
                            <button
                                className="btn-web"
                                onClick={() => {
                                    recordBusinessEvent(selectedBusiness.id, 'web');
                                    const url = selectedBusiness.website_url!.startsWith('http') ? selectedBusiness.website_url! : `https://${selectedBusiness.website_url}`;
                                    window.open(url, '_blank');
                                }}
                            >
                                <Globe size={20} /> Web
                            </button>
                        )}
                        {selectedBusiness.location_lat && selectedBusiness.location_lng && (
                            <button className="btn-map" onClick={(e) => openMaps(e, selectedBusiness.id, selectedBusiness.location_lat || 0, selectedBusiness.location_lng || 0)}>
                                <MapPin size={20} /> Mapa
                            </button>
                        )}
                    </>}
                >
                    <p className="sheet-text">{linkify(selectedBusiness.description)}</p>
                </DetailSheet>
            )}
        </div>
    );
}
