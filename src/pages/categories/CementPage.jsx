import CategoryShell from './CategoryShell';

export const cementProducts = [
  { id: 'cement-opc-53', brand: 'ULTRATECH', title: 'UltraTech OPC 53 Grade Cement, 50 Kg', unit: 'bag', price: 385, mrp: 450, saving: '15% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1590496793929-36417d3117de?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹372 / bag at 50+', badge: 'Top rated', approved: true, active: true, category: 'Cement' },
  { id: 'cement-ppc', brand: 'ACC', title: 'ACC PPC Cement, 50 Kg', unit: 'bag', price: 360, mrp: 420, saving: '14% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1530912565128-9d8350f1d353?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹348 / bag at 50+', badge: 'Value pick', approved: true, active: true, category: 'Cement' },
  { id: 'cement-psc', brand: 'AMBUJA', title: 'Ambuja PSC Cement, 50 Kg', unit: 'bag', price: 345, mrp: 395, saving: '13% off', stock: 'Only 12 left', image: 'https://images.unsplash.com/photo-1581092160607-ee22731d9b5f?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹334 / bag at 40+', badge: 'Fast mover', approved: true, active: true, category: 'Cement' },
  { id: 'cement-white', brand: 'JK CEMENT', title: 'JK White Cement, 25 Kg', unit: 'bag', price: 720, mrp: 820, saving: '12% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹690 / bag at 20+', badge: 'Finish grade', approved: true, active: true, category: 'Cement' },
  { id: 'cement-rapid', brand: 'SHREE CEMENT', title: 'Shree Rapid Hardening Cement, 50 Kg', unit: 'bag', price: 410, mrp: 470, saving: '13% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=700&q=80', tone: 'lime', bulk: '₹395 / bag at 40+', badge: 'Project ready', approved: true, active: true, category: 'Cement' },
];

const config = {
  name: 'Cement',
  routeSlug: 'cement',
  filterFields: ['Brand', 'Subcategory', 'Cement Type', 'Grade', 'Bag Weight'],
  products: cementProducts,
};

export default function CementPage(props) {
  return <CategoryShell config={config} {...props} />;
}
