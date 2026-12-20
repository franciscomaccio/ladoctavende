import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import type { Business, Promotion } from '../types/database';
import { Plus, Edit2, Trash2, Tag } from 'lucide-react';
import BusinessForm from '../components/BusinessForm';
import PromotionForm from '../components/PromotionForm';
import BusinessStats from '../components/BusinessStats';
import UpdatePasswordForm from '../components/UpdatePasswordForm';
import { BarChart2, Key } from 'lucide-react';
import { translateError } from '../utils/translateError';
import { formatDate, isSubscriptionExpired } from '../utils/dateUtils';
import PromoPopup from '../components/PromoPopup';

interface BusinessWithPromos extends Business {
    promotions: Promotion[];
}

export default function Dashboard() {
    const { user, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [businesses, setBusinesses] = useState<BusinessWithPromos[]>([]);
    const [paymentDetails, setPaymentDetails] = useState<{ status: string, businessId?: string } | null>(null);
    const [loading, setLoading] = useState(true);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingBusiness, setEditingBusiness] = useState<Business | null>(null);
    const [isPromoFormOpen, setIsPromoFormOpen] = useState(false);
    const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
    const [statsBusiness, setStatsBusiness] = useState<{ id: string, name: string, promoId?: string, promoTitle?: string } | null>(null);
    const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);
    const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);

    useEffect(() => {
        if (user) fetchUserBusinesses();
    }, [user]);

    useEffect(() => {
        if (!authLoading && !user) {
            navigate('/auth');
        }
    }, [user, authLoading, navigate]);

    useEffect(() => {
        const hash = window.location.hash;
        if (hash.includes('?')) {
            const params = new URLSearchParams(hash.split('?')[1]);
            const status = params.get('status');
            const businessId = params.get('external_reference');
            if (status) {
                setPaymentDetails({ status, businessId: businessId || undefined });
                window.history.replaceState(null, '', hash.split('?')[0]);

                if (status === 'success') {
                    // Refresh multiple times to ensure we catch the webhook update
                    setTimeout(() => fetchUserBusinesses(), 2000);
                    setTimeout(() => fetchUserBusinesses(), 5000);
                }
            }
        }
        if (user) fetchUserBusinesses();
    }, [user]);

    async function fetchUserBusinesses() {
        try {
            const { data, error } = await supabase
                .from('businesses')
                .select('*, promotions(*)')
                .eq('owner_id', user?.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setBusinesses(data as BusinessWithPromos[] || []);
        } catch (error) {
            console.error('Error fetching businesses:', error);
        } finally {
            setLoading(false);
        }
    }

    async function deleteBusiness(id: string) {
        if (!confirm('¿Estás seguro de que quieres eliminar este negocio?')) return;

        try {
            const { error } = await supabase.from('businesses').delete().eq('id', id);
            if (error) throw error;
            setBusinesses(businesses.filter(b => b.id !== id));
        } catch (error: any) {
            alert(translateError(error.message));
        }
    }

    async function deletePromotion(id: string) {
        if (!confirm('¿Estás seguro de que quieres eliminar esta promoción?')) return;
        try {
            const { error } = await supabase.from('promotions').delete().eq('id', id);
            if (error) throw error;
            fetchUserBusinesses();
        } catch (error: any) {
            alert(translateError(error.message));
        }
    }

    if (authLoading) {
        return (
            <div className="container-wide" style={{ textAlign: 'center', marginTop: '2rem' }}>
                <p>Cargando...</p>
            </div>
        );
    }

    if (!user) {
        return null; // Will redirect
    }

    return (
        <div className="container-wide section-page" style={{ paddingBottom: '100px' }}>
            <div className="section-head" style={{ marginTop: '1rem' }}>
                <div style={{ minWidth: 0 }}>
                    <h1>Publicar</h1>
                    <p style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <button type="button" className="icon-toggle" onClick={() => setIsPasswordFormOpen(true)} title="Cambiar contraseña" aria-label="Cambiar contraseña">
                        <Key size={18} />
                    </button>
                    <button
                        type="button"
                        className="icon-toggle on"
                        onClick={() => { setEditingBusiness(null); setIsFormOpen(true); }}
                        title="Agregar negocio o clasificado"
                    >
                        <Plus size={18} /> Nuevo
                    </button>
                </div>
            </div>

            {paymentDetails && (
                <div style={{
                    padding: '1.5rem',
                    background: paymentDetails.status === 'success' ? '#dcfce7' : paymentDetails.status === 'pending' ? '#fef9c3' : '#fee2e2',
                    color: paymentDetails.status === 'success' ? '#166534' : paymentDetails.status === 'pending' ? '#854d0e' : '#991b1b',
                    borderRadius: '16px',
                    marginBottom: '1.5rem',
                    textAlign: 'center',
                    border: '1px solid',
                    borderColor: paymentDetails.status === 'success' ? '#bbf7d0' : paymentDetails.status === 'pending' ? '#fef08a' : '#fecaca',
                    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
                }}>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: '800', marginBottom: '0.5rem' }}>
                        {paymentDetails.status === 'success' ? '¡Pago Aprobado!' :
                            paymentDetails.status === 'pending' ? 'Pago Pendiente' : 'Hubo un error con el pago'}
                    </h3>
                    <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                        {paymentDetails.status === 'success' ? 'Tu suscripción ha sido activada/renovada exitosamente.' :
                            paymentDetails.status === 'pending' ? 'Estamos esperando la confirmación de Mercado Pago. El negocio se activará automáticamente en unos minutos.' :
                            'No pudimos procesar tu pago. Por favor, intentá nuevamente o contactanos si el problema persiste.'}
                    </p>
                    {paymentDetails.status === 'success' && paymentDetails.businessId && (
                        <div style={{ marginTop: '0.75rem', fontWeight: '700', fontSize: '0.9rem' }}>
                            {(() => {
                                const b = businesses.find(bus => bus.id === paymentDetails.businessId);
                                if (b?.subscription_expires_at) {
                                    return `Nueva fecha de vencimiento: ${formatDate(b.subscription_expires_at)}`;
                                }
                                return 'Actualizando fecha de vencimiento...';
                            })()}
                        </div>
                    )}
                </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {loading ? (
                    <div className="skeleton" style={{ height: 180 }} />
                ) : businesses.length > 0 ? (
                    businesses.map(business => {
                        const isExpired = isSubscriptionExpired(business.subscription_expires_at);
                        const status = !business.active ? 'Oculto' : isExpired ? 'Vencido' : 'Visible';
                        return (
                            <div key={business.id} className="owner-card">
                                <div className="owner-card-head">
                                    {business.image_url ? (
                                        <img src={business.image_url} alt={business.name} />
                                    ) : (
                                        <div className="owner-thumb"><Tag size={22} color="#9ca3af" /></div>
                                    )}
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <h3>{business.name}</h3>
                                        <div className="owner-card-meta">
                                            {business.type === 'classified' ? 'Clasificado' : 'Negocio'} · {business.category}
                                        </div>
                                        {business.subscription_expires_at && (
                                            <div className="owner-card-meta" style={{ color: isExpired ? 'var(--error)' : undefined }}>
                                                {isExpired ? 'Venció el ' : 'Vence el '}{formatDate(business.subscription_expires_at)}
                                            </div>
                                        )}
                                    </div>
                                    <span className={`status-pill ${status === 'Visible' ? 'ok' : 'off'}`}>{status}</span>
                                </div>

                                <div className="owner-actions">
                                    <button
                                        type="button"
                                        style={{ color: 'var(--primary)' }}
                                        onClick={() => {
                                            if (business.promotions && business.promotions.length >= 2) {
                                                alert('Sólo se permiten 2 promos por negocio.');
                                                return;
                                            }
                                            setActiveBusinessId(business.id);
                                            setIsPromoFormOpen(true);
                                        }}
                                    >
                                        <Plus size={20} /> Promo
                                    </button>
                                    <button type="button" style={{ color: '#7c3aed' }} onClick={() => setStatsBusiness({ id: business.id, name: business.name })}>
                                        <BarChart2 size={20} /> Estadísticas
                                    </button>
                                    <button type="button" onClick={() => { setEditingBusiness(business); setIsFormOpen(true); }}>
                                        <Edit2 size={20} /> Editar
                                    </button>
                                    <button type="button" style={{ color: 'var(--error)' }} onClick={() => deleteBusiness(business.id)}>
                                        <Trash2 size={20} /> Eliminar
                                    </button>
                                </div>

                                <div className="owner-promos">
                                    <div className="owner-promos-title"><Tag size={12} /> Promociones ({business.promotions?.length || 0}/2)</div>
                                    {business.promotions && business.promotions.length > 0 ? (
                                        business.promotions.map(promo => (
                                            <div key={promo.id} className="owner-promo">
                                                <span className="name">
                                                    {promo.title}
                                                    {promo.valid_until && isSubscriptionExpired(promo.valid_until) && (
                                                        <span style={{ color: 'var(--error)', fontSize: '0.65rem', marginLeft: '6px', fontWeight: '800' }}>VENCIDA</span>
                                                    )}
                                                </span>
                                                <button
                                                    type="button"
                                                    style={{ color: '#7c3aed' }}
                                                    title="Ver estadísticas"
                                                    aria-label="Ver estadísticas de la promo"
                                                    onClick={() => setStatsBusiness({ id: business.id, name: business.name, promoId: promo.id, promoTitle: promo.title })}
                                                >
                                                    <BarChart2 size={16} />
                                                </button>
                                                <button
                                                    type="button"
                                                    title="Editar promo"
                                                    aria-label="Editar promo"
                                                    onClick={() => { setEditingPromotion(promo); setActiveBusinessId(business.id); setIsPromoFormOpen(true); }}
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                                <button
                                                    type="button"
                                                    style={{ color: 'var(--error)' }}
                                                    title="Eliminar promo"
                                                    aria-label="Eliminar promo"
                                                    onClick={() => deletePromotion(promo.id)}
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        ))
                                    ) : (
                                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Todavía no cargaste promos.</div>
                                    )}
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="publish-hero" style={{ flexDirection: 'column', alignItems: 'stretch', textAlign: 'center', padding: '1.75rem 1.25rem' }}>
                        <h2>Publicá tu negocio o clasificado</h2>
                        <p>Aparecé en La Docta Vende y recibí consultas por WhatsApp de vecinos de la zona.</p>
                        <button
                            className="btn-primary"
                            style={{ margin: '1rem auto 0', background: 'white', color: 'var(--primary)', borderRadius: '999px', padding: '12px 22px' }}
                            onClick={() => setIsFormOpen(true)}
                        >
                            <Plus size={18} /> Crear mi primera publicación
                        </button>
                    </div>
                )}
            </div>

            {isFormOpen && (
                <BusinessForm
                    userId={user.id}
                    business={editingBusiness}
                    onClose={() => setIsFormOpen(false)}
                    onSave={() => { fetchUserBusinesses(); setIsFormOpen(false); }}
                />
            )}

            {isPromoFormOpen && activeBusinessId && (
                <PromotionForm
                    businessId={activeBusinessId}
                    promotion={editingPromotion}
                    onClose={() => { setIsPromoFormOpen(false); setActiveBusinessId(null); setEditingPromotion(null); }}
                    onSave={() => { fetchUserBusinesses(); setIsPromoFormOpen(false); setActiveBusinessId(null); setEditingPromotion(null); }}
                />
            )}

            {statsBusiness && (
                <BusinessStats
                    businessId={statsBusiness.id}
                    businessName={statsBusiness.name}
                    promotionId={statsBusiness.promoId}
                    promotionTitle={statsBusiness.promoTitle}
                    onClose={() => setStatsBusiness(null)}
                />
            )}


            {isPasswordFormOpen && (
                <UpdatePasswordForm onClose={() => setIsPasswordFormOpen(false)} />
            )}

            <PromoPopup />
        </div>
    );
}
