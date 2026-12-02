import CategoryShell from './CategoryShell';

export const steelProducts = [
  { id: 'steel-tmt-12', brand: 'TATA TISCON', title: 'Tiscon 550D TMT Bar, 12mm', unit: 'piece', price: 685, mrp: 740, saving: '7% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹664 / pc at 100+', badge: 'Bestseller', approved: true, active: true, category: 'Steel & TMT' },
  { id: 'steel-binding-wire', brand: 'SAIL', title: 'Binding Wire, 2.5 Kg Coil', unit: 'coil', price: 440, mrp: 500, saving: '12% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹426 / coil at 50+', badge: 'Site essential', approved: true, active: true, category: 'Steel & TMT' },
  { id: 'steel-ms-rods', brand: 'JSW', title: 'JSW MS Rods, 16mm', unit: 'piece', price: 760, mrp: 820, saving: '7% off', stock: 'Only 8 left', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹730 / pc at 40+', badge: 'Reinforced', approved: true, active: true, category: 'Steel & TMT' },
  { id: 'steel-sheets', brand: 'JINDAL', title: 'Jindal Steel Sheet, 6ft', unit: 'sheet', price: 1680, mrp: 1850, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹1,620 / sheet at 12+', badge: 'Structural', approved: true, active: true, category: 'Steel & TMT' },
  { id: 'steel-structural', brand: 'TATA STEEL', title: 'Tata Structural Steel Sections', unit: 'bundle', price: 2450, mrp: 2675, saving: '8% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1560720531-f8d1b3b7d9d8?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹2,390 / bundle at 20+', badge: 'Heavy duty', approved: true, active: true, category: 'Steel & TMT' },
];

const config = {
  name: 'Steel & TMT',
  routeSlug: 'steel-tmt',
  filterFields: ['Brand', 'Subcategory', 'Grade', 'Diameter', 'Length', 'Weight'],
  products: steelProducts,
};

export default function SteelPage(props) {
  return <CategoryShell config={config} {...props} />;
}
