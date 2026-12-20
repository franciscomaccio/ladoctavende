import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { supabase } from '../lib/supabase';
import { MessageCircle, MapPin, Globe, Info, ChevronRight } from 'lucide-react';
import SearchBox from '../components/public/SearchBox';
import DetailSheet from '../components/public/DetailSheet';
import { linkify } from '../utils/textUtils';

interface UsefulNote {
    id: string;
    title: string;
    caption: string | null;
    content: string | null;
    image_url: string | null;
    whatsapp_url: string | null;
    website_url: string | null;
    map_url: string | null;
    created_at: string;
}

export default function UsefulInfo() {
    const [notes, setNotes] = useState<UsefulNote[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedNote, setSelectedNote] = useState<UsefulNote | null>(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchNotes();
    }, []);

    async function fetchNotes() {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('useful_notes')
                .select('*')
                .eq('is_visible', true)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setNotes(data || []);
        } catch (error) {
            console.error('Error fetching notes:', error);
        } finally {
            setLoading(false);
        }
    }

    const openLink = (e: React.MouseEvent, url: string) => {
        e.stopPropagation();
        if (url) {
            let absoluteUrl = url.startsWith('http') ? url : `https://${url}`;
            
            // Check if the URL is just a phone number (numeric and long enough)
            const isNumeric = /^\d+$/.test(url);
            if (isNumeric && url.length >= 8) {
                absoluteUrl = `https://wa.me/${url}`;
            }
            
            window.open(absoluteUrl, '_blank');
        }
    };

    const accent = { '--section-accent': '#0f766e', '--section-accent-soft': 'rgba(15,118,110,0.1)' } as React.CSSProperties;
    const lower = searchTerm.toLowerCase();
    const visibleNotes = notes.filter(n =>
        !lower ||
        n.title.toLowerCase().includes(lower) ||
        n.caption?.toLowerCase().includes(lower) ||
        n.content?.toLowerCase().includes(lower)
    );
    const sn = selectedNote;

    return (
        <div className="container-wide section-page" style={accent}>
            <Helmet>
                <title>Información Útil - La Docta Vende</title>
                <meta name="description" content="Información importante y útil para la comunidad en Córdoba." />
            </Helmet>

            <div className="section-head">
                <div>
                    <h1>Info útil</h1>
                    <p>Datos prácticos para el día a día en la zona</p>
                </div>
                {!loading && notes.length > 0 && <span className="section-count">{visibleNotes.length} notas</span>}
            </div>

            {notes.length > 4 && (
                <div className="filter-bar">
                    <SearchBox value={searchTerm} onChange={setSearchTerm} placeholder="Buscar en info útil..." />
                </div>
            )}

            {loading ? (
                <div className="list-grid">
                    {[0, 1, 2].map(i => <div key={i} className="skeleton" />)}
                </div>
            ) : visibleNotes.length > 0 ? (
                <div className="list-grid">
                    {visibleNotes.map(note => (
                        <button type="button" key={note.id} className="list-card" onClick={() => setSelectedNote(note)}>
                            <div className="list-card-media">
                                {note.image_url ? (
                                    <img src={note.image_url} alt={note.title} loading="lazy" />
                                ) : (
                                    <Info size={30} />
                                )}
                            </div>
                            <div className="list-card-body">
                                {note.caption && <span className="list-card-eyebrow">{note.caption}</span>}
                                <h3 className="list-card-title">{note.title}</h3>
                                {note.content && <p className="list-card-desc">{note.content}</p>}
                                {(note.whatsapp_url || note.website_url || note.map_url) && (
                                    <div className="list-card-foot">
                                        {note.whatsapp_url && <span className="tag"><MessageCircle size={11} /> WhatsApp</span>}
                                        {note.website_url && <span className="tag"><Globe size={11} /> Web</span>}
                                        {note.map_url && <span className="tag"><MapPin size={11} /> Mapa</span>}
                                    </div>
                                )}
                            </div>
                            <ChevronRight size={20} style={{ alignSelf: 'center', color: '#9ca3af', flexShrink: 0 }} />
                        </button>
                    ))}
                </div>
            ) : (
                <div className="empty-state">
                    <Info size={36} style={{ opacity: 0.4 }} />
                    <h3>{searchTerm ? 'Sin resultados' : 'Sin novedades'}</h3>
                    <p>{searchTerm ? 'Probá buscando otra cosa.' : 'Por el momento no hay información útil disponible.'}</p>
                </div>
            )}

            {sn && (
                <DetailSheet
                    onClose={() => setSelectedNote(null)}
                    image={sn.image_url}
                    imageAlt={sn.title}
                    eyebrow={sn.caption}
                    title={sn.title}
                    actions={(sn.whatsapp_url || sn.website_url || sn.map_url) ? <>
                        {sn.whatsapp_url && (
                            <button className="btn-whatsapp" onClick={(e) => openLink(e, sn.whatsapp_url!)}>
                                <MessageCircle size={20} fill="currentColor" /> WhatsApp
                            </button>
                        )}
                        {sn.website_url && (
                            <button className="btn-web" onClick={(e) => openLink(e, sn.website_url!)}>
                                <Globe size={20} /> Web
                            </button>
                        )}
                        {sn.map_url && (
                            <button className="btn-map" onClick={(e) => openLink(e, sn.map_url!)}>
                                <MapPin size={20} /> Mapa
                            </button>
                        )}
                    </> : undefined}
                >
                    {sn.content && <p className="sheet-text">{linkify(sn.content)}</p>}
                </DetailSheet>
            )}
        </div>
    );
}
