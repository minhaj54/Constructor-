import CategoryShell from './CategoryShell';

export const toolsSafetyProducts = [
  { id: 'tools-drill', brand: 'BOSCH', title: 'Bosch Drill Machine, 650W', unit: 'piece', price: 6350, mrp: 6990, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=700&q=80', tone: 'purple', bulk: '₹6,120 / pc at 8+', badge: 'Pro grade', approved: true, active: true, category: 'Tools & Safety' },
  { id: 'tools-grinder', brand: 'MAKITA', title: 'Makita Angle Grinder, 100mm', unit: 'piece', price: 5580, mrp: 6190, saving: '10% off', stock: 'Only 6 left', image: 'https://images.unsplash.com/photo-1553413077-190dd305871c?auto=format&fit=crop&w=700&q=80', tone: 'purple', bulk: '₹5,340 / pc at 10+', badge: 'Cutting edge', approved: true, active: true, category: 'Tools & Safety' },
  { id: 'tools-helmet', brand: 'STANLEY', title: 'Stanley Safety Helmet', unit: 'piece', price: 690, mrp: 760, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=700&q=80', tone: 'purple', bulk: '₹660 / pc at 50+', badge: 'Worker safe', approved: true, active: true, category: 'Tools & Safety' },
  { id: 'tools-gloves', brand: 'DEWALT', title: 'DeWalt Work Gloves, M/L', unit: 'pair', price: 540, mrp: 600, saving: '10% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=700&q=80', tone: 'purple', bulk: '₹510 / pair at 30+', badge: 'Grip support', approved: true, active: true, category: 'Tools & Safety' },
  { id: 'tools-shoes', brand: 'BOSCH', title: 'Bosch Safety Shoes, Size 9', unit: 'pair', price: 1620, mrp: 1790, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=700&q=80', tone: 'purple', bulk: '₹1,560 / pair at 12+', badge: 'Protection', approved: true, active: true, category: 'Tools & Safety' },
];

const config = {
  name: 'Tools & Safety',
  routeSlug: 'tools-safety',
  filterFields: ['Brand', 'Tool Type', 'Material', 'Safety Category'],
  products: toolsSafetyProducts,
};

export default function ToolsSafetyPage(props) {
  return <CategoryShell config={config} {...props} />;
}
