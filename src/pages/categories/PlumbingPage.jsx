import CategoryShell from './CategoryShell';

export const plumbingProducts = [
  { id: 'plumbing-cpvc', brand: 'ASTRAL', title: 'Astral CPVC Pipe, 1 inch, 4m', unit: 'piece', price: 430, mrp: 490, saving: '12% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹415 / pc at 40+', badge: 'Hot water ready', approved: true, active: true, category: 'Plumbing' },
  { id: 'plumbing-pvc', brand: 'SUPREME', title: 'Supreme PVC Pipe, 3 inch, 4m', unit: 'piece', price: 410, mrp: 495, saving: '17% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹395 / pc at 40+', badge: 'Value pick', approved: true, active: true, category: 'Plumbing' },
  { id: 'plumbing-upvc', brand: 'FINOLEX', title: 'Finolex UPVC Pipe, 2 inch', unit: 'piece', price: 360, mrp: 420, saving: '14% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹345 / pc at 60+', badge: 'Drainline', approved: true, active: true, category: 'Plumbing' },
  { id: 'plumbing-fittings', brand: 'ASHIRVAD', title: 'Ashirvad Plumbing Fittings Kit', unit: 'set', price: 1180, mrp: 1350, saving: '13% off', stock: 'Only 9 left', image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹1,120 / set at 15+', badge: 'Installer choice', approved: true, active: true, category: 'Plumbing' },
  { id: 'plumbing-tank', brand: 'SUPREME', title: 'Supreme Water Tank, 1000 L', unit: 'piece', price: 6230, mrp: 6890, saving: '10% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1600565193348-f74bd3c7ccdf?auto=format&fit=crop&w=700&q=80', tone: 'yellow', bulk: '₹6,030 / piece at 5+', badge: 'Storage', approved: true, active: true, category: 'Plumbing' },
];

const config = {
  name: 'Plumbing',
  routeSlug: 'plumbing',
  filterFields: ['Brand', 'Subcategory', 'Product Type', 'Material', 'Diameter'],
  products: plumbingProducts,
};

export default function PlumbingPage(props) {
  return <CategoryShell config={config} {...props} />;
}
