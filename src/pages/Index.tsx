import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../lib/supabase';
import { recordSiteVisit } from '../lib/analytics';
import { Home, Tag, ShoppingBag, PlusCircle, Info } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import WeatherWidget from '../components/WeatherWidget';

const Index: React.FC = () => {
    const navigate = useNavigate();

    const { loading, isAdmin } = useAuth();

    useEffect(() => {
        if (!loading && !isAdmin) {
            recordSiteVisit('/');
        }
    }, [loading, isAdmin]);

    return (
        <div style={{
            minHeight: '100vh',
            background: 'radial-gradient(circle at center, #111827 0%, #000000 100%)',
            color: 'white',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'flex-start',
            padding: '0.5rem 1rem 1rem 1rem',
            position: 'relative',
            overflow: 'hidden'
        }}>
            <Helmet>
                <title>La Docta Vende | Publicá tu negocio en Córdoba</title>
                <meta name="description" content="La plataforma para potenciar tu comercio o servicio en Córdoba. Registrate gratis y empezá a vender hoy mismo." />
            </Helmet>
            {/* Glow effect matching the image */}
            <div className="landing-glow" style={{ top: '20%', left: '50%', transform: 'translate(-50%, -50%)' }} />

            {/* Logo with entry animation */}
            <div className="animate-fade-in" style={{ marginBottom: '0.1rem', textAlign: 'center' }}>
                <img
                    src="landing-logo.png"
                    alt="La Docta Vende"
                    style={{
                        width: '100%',
                        maxWidth: '170px',
                        height: 'auto',
                        filter: 'drop-shadow(0 0 20px rgba(234, 179, 8, 0.3))'
                    }}
                />
            </div>

            {/* Weather */}
            <div className="animate-fade-in" style={{ marginBottom: '0.6rem', animationDelay: '0.15s', position: 'relative', zIndex: 10 }}>
                <WeatherWidget label="Clima en Docta" variant="dark" />
            </div>

            {/* Slogan */}
            <div className="animate-slide-up" style={{ textAlign: 'center', marginBottom: '0.5rem', animationDelay: '0.3s', opacity: 0 }}>
                <h1 style={{
                    fontSize: '0.95rem',
                    fontWeight: '500',
                    lineHeight: '1.4',
                    maxWidth: '400px',
                    margin: '0 auto',
                    opacity: 0.7
                }}>
                    Entrá, descubrí, comprá
                </h1>
            </div>

            {/* Buttons Grid Container */}
            <div className="animate-slide-up" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: '0.6rem',
                width: '100%',
                maxWidth: '300px',
                animationDelay: '0.6s',
                opacity: 0
            }}>
                <button
                    onClick={() => navigate('/negocios')}
                    style={{
                        background: 'linear-gradient(135deg, #009b3a 0%, #007b2e 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '1.2rem 1rem',
                        borderRadius: '16px',
                        fontSize: '0.9rem',
                        fontWeight: '700',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        cursor: 'pointer',
                        boxShadow: '0 8px 15px -3px rgba(0, 155, 58, 0.3)',
                        transition: 'transform 0.2s',
                        aspectRatio: '1 / 1'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                    <Home size={32} /> <span>Negocios</span>
                </button>

                <button
                    onClick={() => navigate('/promos')}
                    style={{
                        background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '1.2rem 1rem',
                        borderRadius: '16px',
                        fontSize: '0.9rem',
                        fontWeight: '700',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        cursor: 'pointer',
                        boxShadow: '0 8px 15px -3px rgba(127, 29, 29, 0.3)',
                        transition: 'transform 0.2s',
                        aspectRatio: '1 / 1'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                    <Tag size={32} /> <span>Promos</span>
                </button>

                <button
                    onClick={() => navigate('/clasificados')}
                    style={{
                        background: 'linear-gradient(135deg, #1e3a8a 0%, #172554 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '1.2rem 1rem',
                        borderRadius: '16px',
                        fontSize: '0.9rem',
                        fontWeight: '700',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        cursor: 'pointer',
                        boxShadow: '0 8px 15px -3px rgba(30, 58, 138, 0.3)',
                        transition: 'transform 0.2s',
                        aspectRatio: '1 / 1'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                    <ShoppingBag size={32} /> <span>Clasificados</span>
                </button>

                <button
                    onClick={() => navigate('/info-util')}
                    style={{
                        background: 'linear-gradient(135deg, #ca8a04 0%, #a16207 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '1.2rem 1rem',
                        borderRadius: '16px',
                        fontSize: '0.9rem',
                        fontWeight: '700',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.5rem',
                        cursor: 'pointer',
                        boxShadow: '0 8px 15px -3px rgba(202, 138, 4, 0.3)',
                        transition: 'transform 0.2s',
                        aspectRatio: '1 / 1'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                    <Info size={32} /> <span>Info Util</span>
                </button>

                <button
                    onClick={() => navigate('/dashboard')}
                    style={{
                        background: 'linear-gradient(135deg, #ea1d7b 0%, #be123c 100%)',
                        color: 'white',
                        border: 'none',
                        padding: '1rem',
                        borderRadius: '16px',
                        fontSize: '0.9rem',
                        fontWeight: '700',
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.8rem',
                        cursor: 'pointer',
                        boxShadow: '0 8px 15px -3px rgba(234, 29, 123, 0.3)',
                        transition: 'transform 0.2s',
                        gridColumn: 'span 2'
                    }}
                    onMouseOver={(e) => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={(e) => e.currentTarget.style.transform = 'scale(1)'}
                >
                    <PlusCircle size={32} /> <span>Publicar</span>
                </button>
            </div>

            {/* Bottom Credit */}
            <div style={{ position: 'absolute', bottom: '2rem', opacity: 0.5, fontSize: '0.8rem' }}>
                ladoctavende.com.ar
            </div>
        </div>
    );
}

export default Index;
