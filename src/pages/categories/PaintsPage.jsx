import CategoryShell from './CategoryShell';

export const paintsProducts = [
  { id: 'paint-ultima', brand: 'ASIAN PAINTS', title: 'Apex Ultima Weatherproof, 20L', unit: 'bucket', price: 5890, mrp: 6450, saving: '9% off', stock: 'Only 8 left', image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹5,720 / bucket at 10+', badge: '100% original', approved: true, active: true, category: 'Paints' },
  { id: 'paint-interior', brand: 'BERGER', title: 'Berger Easy Clean Interior Emulsion, 20L', unit: 'bucket', price: 5420, mrp: 5940, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹5,260 / bucket at 10+', badge: 'Interior ready', approved: true, active: true, category: 'Paints' },
  { id: 'paint-primer', brand: 'DULUX', title: 'Dulux Weathershield Primer, 10L', unit: 'bucket', price: 2625, mrp: 2890, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1523217582562-09d0def993a6?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹2,540 / bucket at 15+', badge: 'Prep essential', approved: true, active: true, category: 'Paints' },
  { id: 'paint-putty', brand: 'NIPPON', title: 'Nippon Putty, 20 Kg', unit: 'bag', price: 1460, mrp: 1620, saving: '10% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹1,410 / bag at 20+', badge: 'Smooth finish', approved: true, active: true, category: 'Paints' },
  { id: 'paint-wp', brand: 'ASIAN PAINTS', title: 'Asian Waterproof Exterior Paint, 20L', unit: 'bucket', price: 6130, mrp: 6690, saving: '8% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹5,950 / bucket at 10+', badge: 'Weatherproof', approved: true, active: true, category: 'Paints' },
];

const config = {
  name: 'Paints',
  routeSlug: 'paints',
  filterFields: ['Brand', 'Subcategory', 'Paint Type', 'Finish', 'Colour', 'Coverage'],
  products: paintsProducts,
};

export default function PaintsPage(props) {
  return <CategoryShell config={config} {...props} />;
}
