import CategoryShell from './CategoryShell';

export const electricalProducts = [
  { id: 'electrical-wire', brand: 'POLYCAB', title: 'Polycab Copper Wire, 1.5 Sqmm', unit: 'roll', price: 940, mrp: 1040, saving: '10% off', stock: 'In stock', image: '/images/electric.png', tone: 'pink', bulk: '₹900 / roll at 30+', badge: 'Power safe', approved: true, active: true, category: 'Electricals' },
  { id: 'electrical-switch', brand: 'ANCHOR', title: 'Anchor Modular Switch, 6A', unit: 'piece', price: 170, mrp: 210, saving: '19% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=700&q=80', tone: 'pink', bulk: '₹160 / pc at 50+', badge: 'Daily use', approved: true, active: true, category: 'Electricals' },
  { id: 'electrical-mcb', brand: 'SCHNEIDER', title: 'Schneider MCB, 32A Double Pole', unit: 'piece', price: 890, mrp: 980, saving: '9% off', stock: 'Only 10 left', image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=700&q=80', tone: 'pink', bulk: '₹850 / pc at 20+', badge: 'Safety core', approved: true, active: true, category: 'Electricals' },
  { id: 'electrical-led', brand: 'CROMPTON', title: 'Crompton LED Batten Light, 20W', unit: 'piece', price: 420, mrp: 470, saving: '11% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=700&q=80', tone: 'pink', bulk: '₹400 / pc at 40+', badge: 'Energy saver', approved: true, active: true, category: 'Electricals' },
  { id: 'electrical-db', brand: 'LEGRAND', title: 'Legrand Distribution Board, 8 Way', unit: 'piece', price: 2280, mrp: 2450, saving: '7% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=700&q=80', tone: 'pink', bulk: '₹2,190 / pc at 10+', badge: 'Panel grade', approved: true, active: true, category: 'Electricals' },
];

const config = {
  name: 'Electricals',
  routeSlug: 'electricals',
  categoryAliases: ['Electrical'],
  filterFields: ['Brand', 'Subcategory', 'Product Type', 'Wattage', 'Voltage'],
  products: electricalProducts,
};

export default function ElectricalPage(props) {
  return <CategoryShell config={config} {...props} />;
}
