import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { categories, getCategoryHref } from '../data';
import ProductSection from '../components/ProductSection';
import cementImage from '../../image/cement.webp';
import steelImage from '../../image/steel.webp';
import paintsImage from '../../image/paints.webp';
import plumbingImage from '../../image/plumbing.webp';
import electricalImage from '../../image/electric.webp';
import toolsImage from '../../image/safety.webp';
import bricksImage from '../../image/bricks.png';
import aggregateImage from '../../image/taling.webp';
import steelProductsImage from '../../steel.png';
import { sanitaryProducts } from './categories/SanitaryBathPage';
import { plywoodProducts } from './categories/PlywoodHardwarePage';

const extraCategories = [
  { name: 'Sanitary & Bath', image: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=700&q=80' },
  { name: 'Bricks & Blocks', image: bricksImage },
  { name: 'Plywood & Hardware', image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?auto=format&fit=crop&w=700&q=80' },
  { name: 'Sand & Aggregate', image: aggregateImage },
];

const categoryImages = {
  Cement: cementImage,
  'Steel & TMT': steelImage,
  Paints: paintsImage,
  Plumbing: plumbingImage,
  Electricals: electricalImage,
  'Tools & Safety': toolsImage,
};

const departmentCategories = categories.concat(extraCategories).map((category) => ({
  ...category,
  image: categoryImages[category.name] || category.image,
}));

export const homeProducts = [
  { id: 'home-ambuja-psc', brand: 'AMBUJA', title: 'Ambuja PSC Cement, 50 Kg', unit: 'bag', price: 345, mrp: 395, saving: '13% off', stock: 'Only 12 left', image: 'https://images.unsplash.com/photo-1581092160607-ee22731d9b5f?auto=format&fit=crop&w=700&q=80', tone: 'cement', bulk: '₹334 / bag at 40+', badge: 'Fast mover', rating: '4.7', category: 'Cement' },
  { id: 'home-jsw-ms-rods', brand: 'JSW', title: 'JSW MS Rods, 16mm', unit: 'piece', price: 760, mrp: 820, saving: '7% off', stock: 'Only 8 left', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=700&q=80', tone: 'steel', bulk: '₹730 / pc at 40+', badge: 'Reinforced', rating: '4.8', category: 'Steel & TMT' },
  { id: 'home-berger-interior', brand: 'BERGER', title: 'Easy Clean Interior Emulsion, 20L', unit: 'bucket', price: 5420, mrp: 5940, saving: '9% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=700&q=80', tone: 'paint', bulk: '₹5,260 / bucket at 10+', badge: 'Interior ready', rating: '4.6', category: 'Paints' },
  { id: 'home-polycab-wire', brand: 'POLYCAB', title: 'Copper Wire, 1.5 Sqmm', unit: 'roll', price: 940, mrp: 1040, saving: '10% off', stock: 'In stock', image: '/images/electric.png', tone: 'pipe', bulk: '₹900 / roll at 30+', badge: 'Power safe', rating: '4.8', category: 'Electricals' },
  { id: 'home-acc-ppc', brand: 'ACC', title: 'ACC PPC Cement, 50 Kg', unit: 'bag', price: 360, mrp: 420, saving: '14% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1530912565128-9d8350f1d353?auto=format&fit=crop&w=700&q=80', tone: 'cement', bulk: '₹348 / bag at 50+', badge: 'Value pick', rating: '4.7', category: 'Cement' },
  { id: 'home-tata-structural', brand: 'TATA STEEL', title: 'Structural Steel Sections', unit: 'bundle', price: 2450, mrp: 2675, saving: '8% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1560720531-f8d1b3b7d9d8?auto=format&fit=crop&w=700&q=80', tone: 'steel', bulk: '₹2,390 / bundle at 20+', badge: 'Heavy duty', rating: '4.8', category: 'Steel & TMT' },
  { id: 'home-asian-waterproof', brand: 'ASIAN PAINTS', title: 'Waterproof Exterior Paint, 20L', unit: 'bucket', price: 6130, mrp: 6690, saving: '8% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1484154218962-a197022b5858?auto=format&fit=crop&w=700&q=80', tone: 'paint', bulk: '₹5,950 / bucket at 10+', badge: 'Weatherproof', rating: '4.7', category: 'Paints' },
  { id: 'home-supreme-pipe', brand: 'SUPREME', title: 'PVC Pipes, 1 inch × 3m', unit: 'piece', price: 285, mrp: 340, saving: '16% off', stock: 'In stock', image: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=700&q=80', tone: 'pipe', bulk: '₹270 / pc at 40+', badge: 'Site essential', rating: '4.6', category: 'Plumbing' },
];

export const bestsellerProducts = [
  homeProducts[0],
  homeProducts[1],
  homeProducts[2],
  homeProducts[3],
  homeProducts[6],
  homeProducts[7],
  sanitaryProducts[0],
  plywoodProducts[4],
];

export const brands = [
  { slug: 'ultratech', name: 'UltraTech', category: 'Cement', description: 'Explore UltraTech cement and construction products for dependable strength at every stage of your build.', aliases: ['ULTRATECH'], logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/9/96/Ultratech_Cement_Logo.svg/250px-Ultratech_Cement_Logo.svg.png' },
  { slug: 'acc', name: 'ACC', category: 'Cement', description: 'Browse ACC cement products for reliable, quality-assured construction.', aliases: ['ACC'], logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/ACC_Limited_logo.svg/250px-ACC_Limited_logo.svg.png' },
  { slug: 'ambuja', name: 'Ambuja', category: 'Cement', description: 'Find Ambuja cement products for strong and durable construction.', aliases: ['AMBUJA'], logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/2/25/Ambuja_Cements.svg/250px-Ambuja_Cements.svg.png' },
  { slug: 'tata-steel', name: 'Tata Steel', category: 'Steel & TMT', description: 'Shop Tata Steel products for structural and reinforcement requirements.', aliases: ['TATA STEEL', 'TATA TISCON'], logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Tata_Steel_Logo.svg/250px-Tata_Steel_Logo.svg.png' },
  { slug: 'jsw', name: 'JSW', category: 'Steel & TMT', description: 'Discover JSW steel products for dependable structural performance.', aliases: ['JSW'], logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/1/1b/JSW_Steel_logo.svg/250px-JSW_Steel_logo.svg.png' },
  { slug: 'asian-paints', name: 'Asian Paints', category: 'Paints', description: 'Explore Asian Paints products for interior, exterior and protective finishes.', aliases: ['ASIAN PAINTS'], logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/e/e2/Asian_paints_logo.svg/250px-Asian_paints_logo.svg.png' },
  { slug: 'berger', name: 'Berger', category: 'Paints', description: 'Browse Berger paints and finishes for residential and commercial projects.', aliases: ['BERGER'], logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/31/Berger.png/250px-Berger.png' },
  { slug: 'astral', name: 'Astral', category: 'Plumbing', description: 'Find Astral plumbing products designed for reliable water systems.', aliases: ['ASTRAL'], logo: 'https://cdn.simpleicons.org/astral' },
  { slug: 'supreme', name: 'Supreme', category: 'Plumbing', description: 'Explore Supreme pipes, tanks and plumbing essentials for your project.', aliases: ['SUPREME'], logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/a/a1/Supreme_Industries_logo.svg/250px-Supreme_Industries_logo.svg.png' },
  { slug: 'havells', name: 'Havells', category: 'Electricals', description: 'Browse Havells electrical products and essentials.', aliases: ['HAVELLS'], logo: 'https://cdn.simpleicons.org/havells' },
  { slug: 'polycab', name: 'Polycab', category: 'Electricals', description: 'Shop Polycab cables and electrical products for your construction needs.', aliases: ['POLYCAB'], logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Polycab_India_logo.png/250px-Polycab_India_logo.png' },
  { slug: 'jaquar', name: 'Jaquar', category: 'Sanitary & Bath', description: 'Discover Jaquar bathroom fittings and sanitary products.', aliases: ['JAQUAR'], logo: 'https://upload.wikimedia.org/wikipedia/en/thumb/7/75/Jaquar_Group_logo.pdf/page1-250px-Jaquar_Group_logo.pdf.jpg' },
];

const campaigns = [
  { title: 'Cement Deals', image: '/images/cement.png', category: 'cement', tone: 'cement' },
  { title: 'Steel & TMT', image: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=700&q=80', category: 'steel', tone: 'steel' },
  { title: 'Paint & Waterproofing', image: 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=700&q=80', category: 'paint', tone: 'paint' },
  { title: 'Plumbing', image: 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=700&q=80', category: 'plumbing', tone: 'plumbing' },
  { title: 'Electrical', image: '/images/electric.png', category: 'electrical', tone: 'electrical' },
];

const contractorFeatures = [
  'Bulk pricing', 'GST billing', 'Project orders', 'Repeat orders', 'Fast site delivery', 'Eligible credit options',
];

export default function MarketplaceHomePage({ products, b2b, onCalculate, onAdd, onBuyNow, onWishlistToggle, wishlistIds, search }) {
  const normalizedSearch = search.trim().toLowerCase();
  const trending = products.filter((product) => product.title.toLowerCase().includes(normalizedSearch));

  return <main id="top" className="premium-home marketplace-home">
    <section className="market-categories" id="categories">
      <div className="market-category-grid">
        {departmentCategories.map((category) => <div className="market-category-item" key={category.name}>
          <a className="category-image-card" href={getCategoryHref(category.name)} aria-label={`Shop ${category.name}`}><img src={category.image} alt={category.name} loading="lazy" /></a>
          <a className="category-name" href={getCategoryHref(category.name)}>{category.name === 'Electricals' ? 'Electrical' : category.name}</a>
        </div>)}
      </div>
    </section>
    <ProductSection id="deals" title="Trending Deals" kicker="Offers on materials moving fast" subtitle="Best prices on construction essentials." badge="Trending" products={trending} b2b={b2b} onCalculate={onCalculate} onAdd={onAdd} onBuyNow={onBuyNow} onWishlistToggle={onWishlistToggle} wishlistIds={wishlistIds} viewAllLabel="View All" variant="trending" maxItems={8} />

    <section className="market-brands popular-brands-section" id="popular-brands">
      <div className="market-section-heading popular-brands-heading"><div><span className="section-kicker">Shop from names you trust</span><h2>Popular Brands</h2></div><a href="/category" className="text-button">View All <ArrowRight size={15} /></a></div>
      <div className="market-brand-grid">{brands.map(({ slug, name, logo }) => <a href={`/brand/${slug}`} className="market-brand" key={name}><span className="market-brand-logo"><img src={logo} alt={`${name} logo`} loading="lazy" /></span><strong>{name}</strong><small>Shop brand <ArrowRight size={12} /></small></a>)}</div>
    </section>

    <section className="market-testimonials">
      <div className="market-section-heading"><div><span className="section-kicker">What contractors say</span><h2>Trusted by Builders</h2></div></div>
      <div className="market-testimonial-grid">
        <div className="market-testimonial-card">
          <div className="market-testimonial-stars">★★★★★</div>
          <p>"Fast delivery and genuine products. My site work never stops now."</p>
          <div className="market-testimonial-author"><span className="market-testimonial-avatar">RK</span><div><strong>Rajesh Kumar</strong><small>Contractor, Delhi NCR</small></div></div>
        </div>
        <div className="market-testimonial-card">
          <div className="market-testimonial-stars">★★★★★</div>
          <p>"Best prices on cement and steel. GST billing makes accounting easy."</p>
          <div className="market-testimonial-author"><span className="market-testimonial-avatar">AM</span><div><strong>Amit Mishra</strong><small>Builder, Noida</small></div></div>
        </div>
        <div className="market-testimonial-card">
          <div className="market-testimonial-stars">★★★★☆</div>
          <p>"Quality materials delivered in 60 minutes. Highly recommended."</p>
          <div className="market-testimonial-author"><span className="market-testimonial-avatar">VP</span><div><strong>Vikram Patel</strong><small>Site Engineer, Gurgaon</small></div></div>
        </div>
      </div>
    </section>

    <section className="contractor-marketplace">
      <div className="contractor-marketplace-copy"><span className="section-kicker">For contractors & builders</span><h2>Better buying for every project</h2><div className="contractor-marketplace-features">{contractorFeatures.map((feature) => <span key={feature}><CheckCircle2 size={15} />{feature}</span>)}</div></div>
      <a className="contractor-marketplace-cta" href="/contractor-pricing">Explore Contractor Pricing <ArrowRight size={16} /></a>
    </section>
  </main>;
}