export const categories = [
  { name: 'Cement', count: '42 products', icon: '▦', tone: 'lime', image: '/images/cement.png' },
  { name: 'Steel & TMT', count: '28 products', icon: '⌁', tone: 'orange', image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=900&q=80' },
  { name: 'Paints', count: '96 products', icon: '◒', tone: 'blue', image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=900&q=80' },
  { name: 'Plumbing', count: '74 products', icon: '⌇', tone: 'yellow', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=900&q=80' },
  { name: 'Electricals', count: '61 products', icon: 'ϟ', tone: 'pink', image: '/images/electric.png' },
  { name: 'Tools & Safety', count: '135 products', icon: '⌘', tone: 'purple', image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=900&q=80' },
];

export const categoryRoutes = {
  Cement: '/category/cement',
  'Steel & TMT': '/category/steel-tmt',
  Paints: '/category/paints',
  Plumbing: '/category/plumbing',
  Electricals: '/category/electricals',
  'Tools & Safety': '/category/tools-safety',
  'Sanitary & Bath': '/category/sanitary-bath',
  'Bricks & Blocks': '/category/bricks-blocks',
  'Plywood & Hardware': '/category/plywood-hardware',
  'Sand & Aggregate': '/category/sand-aggregate',
};

export function getCategoryHref(categoryName) {
  return categoryRoutes[categoryName] || '/category';
}

export const baseProducts = [
  { id: 1, brand: 'ULTRATECH', title: 'UltraTech PPC Cement, 50 Kg', unit: 'bag', price: 385, mrp: 450, saving: '15% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1590496793929-36417d3117de?auto=format&fit=crop&w=700&q=80', tone: 'cement', bulk: '₹372 / bag at 50+', badge: 'Top rated', approved: true, active: true },
  { id: 2, brand: 'TATA TISCON', title: 'Tiscon 550D TMT Bar, 12mm', unit: 'piece', price: 685, mrp: 740, saving: '7% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=700&q=80', tone: 'steel', bulk: '₹664 / pc at 100+', badge: 'Bestseller', approved: true, active: true },
  { id: 3, brand: 'ASIAN PAINTS', title: 'Apex Ultima Weatherproof, 20L', unit: 'bucket', price: 5890, mrp: 6450, saving: '9% off', stock: 'Only 8 left', image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=700&q=80', tone: 'paint', bulk: '₹5,720 / bucket at 10+', badge: '100% original', approved: true, active: true },
  { id: 4, brand: 'SUPREME', title: 'PVC Pipes 4m, 3 inch', unit: 'piece', price: 410, mrp: 495, saving: '17% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=700&q=80', tone: 'pipe', bulk: '₹395 / pc at 40+', badge: 'Value pick', approved: true, active: true },
];

export const products = [...baseProducts];
