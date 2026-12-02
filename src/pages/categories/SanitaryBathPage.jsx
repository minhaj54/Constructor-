import CategoryShell from './CategoryShell';

export const sanitaryProducts = [
  { id: 'bath-toilet', brand: 'CERA', title: 'Cera Wall-Hung Toilet', unit: 'piece', price: 8125, mrp: 8950, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹7,850 / pc at 5+', badge: 'Premium fit', approved: true, active: true, category: 'Sanitary & Bath' },
  { id: 'bath-washbasin', brand: 'HINDWARE', title: 'Hindware Wash Basin, 48cm', unit: 'piece', price: 4680, mrp: 5240, saving: '11% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹4,520 / pc at 8+', badge: 'Modern finish', approved: true, active: true, category: 'Sanitary & Bath' },
  { id: 'bath-faucet', brand: 'JAQUAR', title: 'Jaquar Faucets, Chrome', unit: 'piece', price: 2190, mrp: 2450, saving: '11% off', stock: 'Only 7 left', image: 'https://images.unsplash.com/photo-1523217582562-09d0def993a6?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹2,110 / pc at 15+', badge: 'Designer range', approved: true, active: true, category: 'Sanitary & Bath' },
  { id: 'bath-shower', brand: 'KOHLER', title: 'Kohler Shower Mixer', unit: 'piece', price: 6300, mrp: 6890, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹6,120 / pc at 6+', badge: 'Luxury finish', approved: true, active: true, category: 'Sanitary & Bath' },
  { id: 'bath-accessory', brand: 'CERA', title: 'Cera Bathroom Accessories Set', unit: 'set', price: 1840, mrp: 2040, saving: '10% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=700&q=80', tone: 'blue', bulk: '₹1,780 / set at 12+', badge: 'Complete set', approved: true, active: true, category: 'Sanitary & Bath' },
];

const config = {
  name: 'Sanitary & Bath',
  routeSlug: 'sanitary-bath',
  filterFields: ['Brand', 'Product Type', 'Material', 'Colour'],
  products: sanitaryProducts,
};

export default function SanitaryBathPage(props) {
  return <CategoryShell config={config} {...props} />;
}
