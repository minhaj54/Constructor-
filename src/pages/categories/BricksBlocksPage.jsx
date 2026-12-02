import CategoryShell from './CategoryShell';

export const bricksProducts = [
  { id: 'bricks-red', brand: 'LOCAL', title: 'Red Bricks, Standard Size', unit: 'piece', price: 11, mrp: 13, saving: '15% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1590725140246-20acdee442be?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹10 / piece at 1000+', badge: 'Site staple', approved: true, active: true, category: 'Bricks & Blocks' },
  { id: 'bricks-aac', brand: 'AERCON', title: 'AAC Blocks, 600x200x200', unit: 'piece', price: 52, mrp: 60, saving: '13% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹50 / piece at 500+', badge: 'Lightweight', approved: true, active: true, category: 'Bricks & Blocks' },
  { id: 'bricks-concrete', brand: 'NATIONAL', title: 'Concrete Blocks, 8 inch', unit: 'piece', price: 34, mrp: 40, saving: '15% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹31 / piece at 500+', badge: 'Structural', approved: true, active: true, category: 'Bricks & Blocks' },
  { id: 'bricks-flyash', brand: 'FLYASH', title: 'Fly Ash Bricks, 9 inch', unit: 'piece', price: 18, mrp: 21, saving: '14% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹17 / piece at 1000+', badge: 'Eco mix', approved: true, active: true, category: 'Bricks & Blocks' },
  { id: 'bricks-building', brand: 'BUILD', title: 'Building Blocks, 4 inch', unit: 'piece', price: 24, mrp: 28, saving: '14% off', stock: 'Only 400 left', image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=700&q=80', tone: 'orange', bulk: '₹22 / piece at 700+', badge: 'Fast build', approved: true, active: true, category: 'Bricks & Blocks' },
];

const config = {
  name: 'Bricks & Blocks',
  routeSlug: 'bricks-blocks',
  filterFields: ['Brand', 'Material', 'Size', 'Type', 'Strength'],
  products: bricksProducts,
};

export default function BricksBlocksPage(props) {
  return <CategoryShell config={config} {...props} />;
}
