export const CATEGORIES = [
    { name: 'Almacén', icon: '🛒' },
    { name: 'Casa/Construcción', icon: '🏠' },
    { name: 'Deportes', icon: '⚽' },
    { name: 'Educación', icon: '📚' },
    { name: 'Estética', icon: '💄' },
    { name: 'Gastronomía', icon: '🍔' },
    { name: 'Inmobiliaria', icon: '🏢' },
    { name: 'Librería/Regalería', icon: '🎁' },
    { name: 'Mascotas', icon: '🐾' },
    { name: 'Moda', icon: '👕' },
    { name: 'Otros', icon: '✨' },
    { name: 'Salud', icon: '🏥' },
    { name: 'Servicios', icon: '🛠️' },
    { name: 'Tecnología', icon: '💻' },
    { name: 'Vehículos', icon: '🚗' }
];

export function categoryList(category: string | null | undefined): string[] {
    return (category || '').split(',').map(s => s.trim()).filter(Boolean);
}

export function categoryIcon(category: string | null | undefined): string {
    const first = categoryList(category)[0];
    return CATEGORIES.find(c => c.name === first)?.icon || '🏷️';
}
