import CategoryShell from './CategoryShell';

export const sandProducts = [
  { id: 'sand-river', brand: 'NATURA', title: 'River Sand, 1 Truck Load', unit: 'load', price: 12400, mrp: 13800, saving: '10% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1590644365607-1c5a9c5a5c5a?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹11,900 / load at 3+', badge: 'Construction grade', approved: true, active: true, category: 'Sand & Aggregate' },
  { id: 'sand-msand', brand: 'MSAND', title: 'M-Sand, 1 Truck Load', unit: 'load', price: 13600, mrp: 14900, saving: '9% off', stock: 'Only 3 left', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹13,200 / load at 3+', badge: 'Consistent finish', approved: true, active: true, category: 'Sand & Aggregate' },
  { id: 'sand-psand', brand: 'P-SAND', title: 'P-Sand, 1 Truck Load', unit: 'load', price: 11750, mrp: 12900, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹11,300 / load at 3+', badge: 'Plaster mix', approved: true, active: true, category: 'Sand & Aggregate' },
  { id: 'aggregate-10mm', brand: 'STONEWELL', title: '10mm Aggregate, 1 Truck Load', unit: 'load', price: 14100, mrp: 15400, saving: '8% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹13,700 / load at 3+', badge: 'Concreted', approved: true, active: true, category: 'Sand & Aggregate' },
  { id: 'aggregate-20mm', brand: 'STONEWELL', title: '20mm Aggregate, 1 Truck Load', unit: 'load', price: 14950, mrp: 16300, saving: '8% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹14,500 / load at 3+', badge: 'Heavy duty', approved: true, active: true, category: 'Sand & Aggregate' },
];

const config = {
  name: 'Sand & Aggregate',
  routeSlug: 'sand-aggregate',
  filterFields: ['Material Type', 'Grade', 'Size', 'Quantity'],
  products: sandProducts,
};

export default function SandAggregatePage(props) {
  return <CategoryShell config={config} {...props} />;
}
