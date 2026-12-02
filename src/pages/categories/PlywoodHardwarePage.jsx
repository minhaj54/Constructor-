import CategoryShell from './CategoryShell';

export const plywoodProducts = [
  { id: 'plywood-bwp', brand: 'CENTURY', title: 'Century BWP Plywood, 12mm', unit: 'sheet', price: 2480, mrp: 2680, saving: '7% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹2,390 / sheet at 20+', badge: 'Cabinet core', approved: true, active: true, category: 'Plywood & Hardware' },
  { id: 'plywood-mdf', brand: 'GREENPLY', title: 'Greenply MDF Board, 18mm', unit: 'sheet', price: 2140, mrp: 2350, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹2,070 / sheet at 15+', badge: 'Smooth finish', approved: true, active: true, category: 'Plywood & Hardware' },
  { id: 'plywood-hdhmr', brand: 'KITPLY', title: 'Kitply HDHMR Board, 18mm', unit: 'sheet', price: 1950, mrp: 2150, saving: '9% off', stock: 'Only 14 left', image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹1,880 / sheet at 20+', badge: 'Value board', approved: true, active: true, category: 'Plywood & Hardware' },
  { id: 'plywood-laminate', brand: 'MERINO', title: 'Merino Laminates, 8x4', unit: 'sheet', price: 980, mrp: 1100, saving: '11% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹940 / sheet at 30+', badge: 'Surface finish', approved: true, active: true, category: 'Plywood & Hardware' },
  { id: 'hardware-lock', brand: 'HAFELE', title: 'Hafele Cabinet Lock Set', unit: 'set', price: 760, mrp: 860, saving: '12% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹730 / set at 20+', badge: 'Hardware', approved: true, active: true, category: 'Plywood & Hardware' },
];

const config = {
  name: 'Plywood & Hardware',
  routeSlug: 'plywood-hardware',
  filterFields: ['Brand', 'Material', 'Thickness', 'Size'],
  products: plywoodProducts,
};

export default function PlywoodHardwarePage(props) {
  return <CategoryShell config={config} {...props} />;
}
