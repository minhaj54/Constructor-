import {
  ChevronDown,
  BriefcaseBusiness,
  Camera,
  CirclePlay,
  CreditCard,
  Globe2,
  HardHat,
  Mail,
  MapPin,
  MessageCircle,
  Menu,
  Mic,
  Phone,
  Search,
  ShoppingCart,
  UserRound,
  UsersRound,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { categories, categoryRoutes, getCategoryHref } from '../data';
import SecondaryNavigation from './SecondaryNavigation';

const popularSearches = ['Cement', 'Steel & TMT', 'Paints', 'Bricks & Blocks'];
const searchCategories = [
  ...categories,
  ...Object.keys(categoryRoutes)
    .filter((name) => !categories.some((category) => category.name === name))
    .map((name) => ({ name })),
];

export function Header({
  b2b,
  setB2b,
  language,
  setLanguage,
  location,
  setLocation,
  search,
  setSearch,
  cartCount,
  products = [],
  onNavigate,
  onLogout,
}) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activePanel, setActivePanel] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [pincode, setPincode] = useState('');
  const [savedAddresses, setSavedAddresses] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('constructor_saved_pincodes') || '[]');
    } catch (error) {
      console.warn('Unable to read saved delivery pincodes', error);
      return [];
    }
  });
  const [locationMessage, setLocationMessage] = useState('');
  const [voiceMessage, setVoiceMessage] = useState('');
  const [isListening, setIsListening] = useState(false);
  const headerRef = useRef(null);

  const matchingProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    return products
      .filter((product) => `${product.title || product.name || ''} ${product.brand || ''}`.toLowerCase().includes(query))
      .slice(0, 4);
  }, [products, search]);
  const matchingCategories = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return [];
    return searchCategories.filter((category) => category.name.toLowerCase().includes(query)).slice(0, 4);
  }, [search]);

  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      setIsSidebarOpen(false);
      setActivePanel('');
      setIsSearchOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.body.classList.toggle('sidebar-open', isSidebarOpen);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.body.classList.remove('sidebar-open');
    };
  }, [isSidebarOpen]);

  useEffect(() => {
    localStorage.setItem('constructor_saved_pincodes', JSON.stringify(savedAddresses));
  }, [savedAddresses]);

  useEffect(() => {
    const closePanelsOnOutsideClick = (event) => {
      if (!headerRef.current?.contains(event.target)) {
        setActivePanel('');
        setIsSearchOpen(false);
      }
    };
    document.addEventListener('pointerdown', closePanelsOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closePanelsOnOutsideClick);
  }, []);

  function closeSidebar() {
    setIsSidebarOpen(false);
  }

  function togglePanel(panel) {
    setIsSearchOpen(false);
    setActivePanel((current) => current === panel ? '' : panel);
  }

  function submitSearch(event) {
    event.preventDefault();
    const query = search.trim();
    if (!query) {
      setIsSearchOpen(true);
      return;
    }
    const product = matchingProducts[0] || products.find((item) => (item.title || item.name || '').toLowerCase().includes(query.toLowerCase()));
    const category = matchingCategories[0] || categories.find((item) => item.name.toLowerCase().includes(query.toLowerCase()));
    const href = product
      ? `/product/${encodeURIComponent(product.id)}`
      : category ? getCategoryHref(category.name) : '/category';
    setIsSearchOpen(false);
    onNavigate(href);
  }

  function selectPincode(value) {
    setPincode(value);
    setLocation(`PIN ${value}`);
    setLocationMessage(`Location saved to ${value}. Delivery availability will be confirmed at checkout.`);
    setActivePanel('');
  }

  function checkAvailability(event) {
    event.preventDefault();
    if (!/^\d{6}$/.test(pincode)) {
      setLocationMessage('Enter a valid 6-digit pincode.');
      return;
    }
    setSavedAddresses([pincode, ...savedAddresses.filter((saved) => saved !== pincode)].slice(0, 5));
    setLocation(`PIN ${pincode}`);
    setLocationMessage(`Location saved to ${pincode}. Delivery availability will be confirmed at checkout.`);
  }

  function detectLocation() {
    if (!navigator.geolocation) {
      setLocationMessage('Location detection is not supported by this browser. Enter your pincode instead.');
      return;
    }
    setLocationMessage('Requesting your location…');
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocation('Current location');
        setLocationMessage('Location detected. Enter your pincode to check delivery availability.');
      },
      () => setLocationMessage('Could not detect your location. Check browser permissions or enter your pincode.'),
      { enableHighAccuracy: false, timeout: 10000 },
    );
  }

  function startVoiceSearch() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceMessage('Voice search is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === 'HIN' ? 'hi-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.onstart = () => {
      setIsListening(true);
      setVoiceMessage('Listening…');
    };
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setSearch(transcript);
      setVoiceMessage(`Heard: ${transcript}`);
      setIsSearchOpen(true);
    };
    recognition.onerror = (event) => {
      setVoiceMessage(event.error === 'not-allowed'
        ? 'Microphone access was denied.'
        : 'Voice search could not start. Please try again.');
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  }

  function renderSearchBar(mobile = false) {
    const suggestionsVisible = isSearchOpen;
    const categoriesToShow = search.trim() ? matchingCategories : searchCategories.filter((category) => popularSearches.includes(category.name));
    return (
      <div className={`search-area ${mobile ? 'mobile-search-area' : 'desktop-search-area'}`}>
        <form className="search-box" role="search" onSubmit={submitSearch}>
          <Search aria-hidden="true" size={18} />
          <input
            aria-label="Search products and categories"
            aria-expanded={suggestionsVisible}
            aria-controls={`header-search-suggestions-${mobile ? 'mobile' : 'desktop'}`}
            value={search}
            onFocus={() => { setIsSearchOpen(true); setActivePanel(''); }}
            onChange={(event) => { setSearch(event.target.value); setIsSearchOpen(true); }}
            placeholder="Search Cement, Steel, Paints, Hardware..."
          />
          <button
            className={`voice-search-button ${isListening ? 'listening' : ''}`}
            type="button"
            aria-label={isListening ? 'Stop voice search' : 'Start voice search'}
            onClick={startVoiceSearch}
          >
            <Mic size={18} />
          </button>
        </form>
        {voiceMessage && <span className="voice-search-status" role="status">{voiceMessage}</span>}
        {suggestionsVisible && (
          <div className="search-suggestions" id={`header-search-suggestions-${mobile ? 'mobile' : 'desktop'}`}>
            {matchingProducts.length > 0 && (
              <div className="suggestion-group">
                <span className="suggestion-heading">Products</span>
                {matchingProducts.map((product) => (
                  <a
                    href={`/product/${encodeURIComponent(product.id)}`}
                    key={product.id}
                    onClick={() => setIsSearchOpen(false)}
                  >
                    <Search size={14} /><span>{product.title || product.name}</span>
                  </a>
                ))}
              </div>
            )}
            {categoriesToShow.length > 0 && (
              <div className="suggestion-group">
                <span className="suggestion-heading">{search.trim() ? 'Categories' : 'Popular searches'}</span>
                {categoriesToShow.map((category) => (
                  <a href={getCategoryHref(category.name)} key={category.name} onClick={() => setIsSearchOpen(false)}>
                    <Search size={14} /><span>{category.name}</span>
                  </a>
                ))}
              </div>
            )}
            {search.trim() && matchingProducts.length === 0 && matchingCategories.length === 0 && (
              <button className="search-all-button" type="button" onClick={() => { setIsSearchOpen(false); onNavigate('/category'); }}>
                Search all materials for “{search.trim()}”
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const toggle = (
    <div className="mode-switch" role="group" aria-label="Shopping mode">
      <button className={!b2b ? 'selected' : ''} aria-pressed={!b2b} onClick={() => setB2b(false)}>Retail</button>
      <button className={b2b ? 'selected contractor' : ''} aria-pressed={b2b} onClick={() => setB2b(true)}>Contractor</button>
    </div>
  );
  const languageButton = (
    <button className="language-button" aria-label={`Language: ${language}. Change language`} onClick={() => setLanguage(language === 'ENG' ? 'HIN' : 'ENG')}>
      <Globe2 size={16} /><span>{language}</span><ChevronDown size={13} />
    </button>
  );
  const renderLocationPopover = (mobile = false) => activePanel === 'location' && (
    <div className="header-popover location-popover">
      <div className="popover-heading"><strong>Delivery location</strong><button aria-label="Close location menu" onClick={() => setActivePanel('')}><X size={16} /></button></div>
      <form onSubmit={checkAvailability}>
        <label htmlFor={`delivery-pincode-${mobile ? 'mobile' : 'desktop'}`}>Enter pincode</label>
        <div className="pincode-entry">
          <input id={`delivery-pincode-${mobile ? 'mobile' : 'desktop'}`} inputMode="numeric" autoComplete="postal-code" maxLength={6} value={pincode} onChange={(event) => setPincode(event.target.value.replace(/\D/g, ''))} placeholder="6-digit pincode" />
          <button className="pincode-submit" type="submit">Check</button>
        </div>
        <button className="detect-location-button" type="button" onClick={detectLocation}><MapPin size={15} /> Detect current location</button>
      </form>
      <div className="saved-pincodes">
        <span className="suggestion-heading">Saved addresses</span>
        {savedAddresses.length
          ? savedAddresses.map((saved) => <button key={saved} onClick={() => selectPincode(saved)}><MapPin size={14} /> PIN {saved}</button>)
          : <p>No saved addresses yet. Checked pincodes will appear here.</p>}
      </div>
      {locationMessage && <p className="location-message" role="status">{locationMessage}</p>}
    </div>
  );

  return (
    <>
      <header className="site-header" ref={headerRef}>
        <div className="nav-row">
          <button className="icon-button menu-button" aria-label="Open menu" aria-expanded={isSidebarOpen} onClick={() => setIsSidebarOpen(true)}>
            <Menu size={21} />
          </button>
          <a className="brand" href="/" aria-label="Constructor home">
            <span className="brand-mark">C</span><span>constructor<span className="brand-dot">.</span></span>
          </a>
          <div className="delivery-pill"><Zap size={14} fill="currentColor" /> <span>60 Minutes Delivery</span></div>
          <div className="location-wrap">
            <button className="location-picker" aria-expanded={activePanel === 'location'} onClick={() => togglePanel('location')}>
              <MapPin size={18} />
              <span><small>Deliver to</small><strong>{location || 'Set location'}</strong></span>
              <ChevronDown size={15} />
            </button>
            {renderLocationPopover()}
          </div>
          {renderSearchBar()}
          <div className="desktop-voice"><button className="icon-button standalone-mic" aria-label={isListening ? 'Stop voice search' : 'Start voice search'} onClick={startVoiceSearch}><Mic size={19} /></button></div>
          <div className="desktop-mode">{toggle}</div>
          <div className="desktop-language">{languageButton}</div>
          <div className="header-actions">
            <a href="/cart" className="icon-button cart-button" aria-label={`Shopping cart, ${cartCount} items`}>
              <ShoppingCart size={21} /><b>{cartCount}</b>
            </a>
            <div className="account-wrap">
              <button className="icon-button profile-button" aria-label="Account menu" aria-expanded={activePanel === 'account'} onClick={() => togglePanel('account')}>
                <UserRound size={20} />
              </button>
              {activePanel === 'account' && (
                <div className="header-popover account-popover">
                  <div className="account-popover-heading"><span className="account-avatar-small"><UserRound size={17} /></span><span><strong>Welcome to Constructor</strong><small>Manage your account</small></span></div>
                  <a href="/account" onClick={() => setActivePanel('')}>My Account</a>
                  <a href="/account" onClick={() => setActivePanel('')}>My Orders</a>
                  <a href="/account" onClick={() => setActivePanel('')}>My Wishlist</a>
                  <a href="/account" onClick={() => setActivePanel('')}>Saved Addresses</a>
                  <a href="/account" onClick={() => setActivePanel('')}>Wallet &amp; Credits</a>
                  <a href="/seller/dashboard" onClick={() => setActivePanel('')}>Seller Dashboard</a>
                  <button className="logout-button" onClick={() => { onLogout(); setActivePanel(''); onNavigate('/login'); }}>Logout</button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="mobile-header-row">
          <div className="mobile-location-wrap">
            <button className="mobile-location-picker" aria-expanded={activePanel === 'location'} onClick={() => togglePanel('location')}>
              <MapPin size={16} /><span><small>Deliver to</small><strong>{location || 'Set location'}</strong></span><ChevronDown size={14} />
            </button>
            {renderLocationPopover(true)}
          </div>
          {renderSearchBar(true)}
        </div>
        {voiceMessage && <div className="mobile-voice-status" role="status">{voiceMessage}</div>}
        <SecondaryNavigation />
      </header>
      <aside className={`side-drawer ${isSidebarOpen ? 'open' : ''}`} aria-hidden={!isSidebarOpen} inert={!isSidebarOpen}>
        <div className="drawer-header">
          <a className="brand" href="/" onClick={closeSidebar}><span className="brand-mark">C</span><span>constructor<span className="brand-dot">.</span></span></a>
          <button className="drawer-close" onClick={closeSidebar} aria-label="Close menu"><X size={19} /></button>
        </div>
        <div className="drawer-shopping-options">
          <span className="drawer-label">Shopping mode</span>{toggle}
          <span className="drawer-label">Language</span>{languageButton}
        </div>
        <nav className="drawer-nav">
          <span>Shop materials</span>
          <a href="/category" onClick={closeSidebar}>All materials <ChevronDown size={15} /></a>
          {categories.map((category) => <a href={getCategoryHref(category.name)} key={category.name} onClick={closeSidebar}>{category.name} <ChevronDown size={15} /></a>)}
          <span>Manage</span>
          <a href="/cart" onClick={closeSidebar}>Your cart <b>{cartCount}</b></a>
          <a href="/account" onClick={closeSidebar}>My account <UserRound size={15} /></a>
          <a href="/seller/dashboard" onClick={closeSidebar}>Seller dashboard <BriefcaseBusiness size={15} /></a>
        </nav>
        <div className="drawer-footer"><Zap size={16} /> 60 minutes delivery</div>
      </aside>
      <button className={`drawer-backdrop ${isSidebarOpen ? 'visible' : ''}`} aria-label="Close menu" tabIndex={isSidebarOpen ? 0 : -1} onClick={closeSidebar} />
    </>
  );
}

export function Footer() {
  const [newsletterStatus, setNewsletterStatus] = useState({ type: '', message: '' });
  const newsletterEndpoint = import.meta.env.VITE_NEWSLETTER_ENDPOINT?.trim();
  let whatsappUrl = '';
  try {
    const url = new URL(import.meta.env.VITE_WHATSAPP_URL?.trim() || '');
    if (url.protocol === 'https:' && ['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(url.hostname)) whatsappUrl = url.href;
  } catch {
    whatsappUrl = '';
  }
  const contacts = [
    { label: 'Business email', value: import.meta.env.VITE_COMPANY_EMAIL?.trim(), icon: Mail, href: (value) => `mailto:${value}` },
    { label: 'Customer support', value: import.meta.env.VITE_SUPPORT_PHONE?.trim(), icon: Phone, href: (value) => `tel:${value.replace(/[^\d+]/g, '')}` },
    { label: 'Business address', value: import.meta.env.VITE_BUSINESS_ADDRESS?.trim(), icon: MapPin },
    { label: 'WhatsApp support', value: whatsappUrl, icon: MessageCircle, href: (value) => value, external: true },
  ].filter((contact) => contact.value);
  const socials = [
    { label: 'Facebook', url: import.meta.env.VITE_SOCIAL_FACEBOOK_URL, icon: UsersRound, host: 'facebook.com' },
    { label: 'Instagram', url: import.meta.env.VITE_SOCIAL_INSTAGRAM_URL, icon: Camera, host: 'instagram.com' },
    { label: 'LinkedIn', url: import.meta.env.VITE_SOCIAL_LINKEDIN_URL, icon: BriefcaseBusiness, host: 'linkedin.com' },
    { label: 'YouTube', url: import.meta.env.VITE_SOCIAL_YOUTUBE_URL, icon: CirclePlay, host: 'youtube.com' },
  ].flatMap((social) => {
    try {
      const url = new URL(social.url?.trim() || '');
      return url.protocol === 'https:' && (url.hostname === social.host || url.hostname.endsWith(`.${social.host}`))
        ? [{ ...social, url: url.href }]
        : [];
    } catch {
      return [];
    }
  });
  const paymentMethods = (import.meta.env.VITE_SUPPORTED_PAYMENT_METHODS || '')
    .split(',')
    .map((method) => method.trim().toLowerCase())
    .filter((method) => ['upi', 'cards', 'net-banking', 'wallets', 'cash-on-delivery'].includes(method))
    .map((method) => ({
      upi: 'UPI',
      cards: 'Cards',
      'net-banking': 'Net banking',
      wallets: 'Wallets',
      'cash-on-delivery': 'Cash on delivery',
    }[method]));

  async function submitNewsletter(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    if (!newsletterEndpoint) {
      setNewsletterStatus({ type: 'error', message: 'Newsletter sign-up is currently unavailable.' });
      return;
    }

    setNewsletterStatus({ type: 'loading', message: 'Submitting your subscription…' });
    try {
      const response = await fetch(newsletterEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: new FormData(form).get('email') }),
      });
      if (!response.ok) throw new Error(`Newsletter service returned ${response.status}`);
      form.reset();
      setNewsletterStatus({ type: 'success', message: 'Thanks for subscribing to Constructor updates.' });
    } catch (error) {
      console.error('Unable to submit newsletter subscription', error);
      setNewsletterStatus({ type: 'error', message: 'We could not submit your subscription. Please try again later.' });
    }
  }

  const sections = [
    {
      title: 'Shop',
      links: [
        ['All Products', '/category'],
        ['Trending Deals', '/deals'],
        ['Promotional Deals', '/deals'],
        ['Popular Brands', '/#popular-brands'],
        ['New Arrivals', '/new-arrivals'],
      ],
    },
    {
      title: 'Categories',
      links: [
        ['Cement', categoryRoutes.Cement],
        ['Steel & TMT', categoryRoutes['Steel & TMT']],
        ['Paints', categoryRoutes.Paints],
        ['Plumbing', categoryRoutes.Plumbing],
        ['Electrical', categoryRoutes.Electricals],
        ['Tools & Safety', categoryRoutes['Tools & Safety']],
        ['Sanitary & Bath', categoryRoutes['Sanitary & Bath']],
        ['Bricks & Blocks', categoryRoutes['Bricks & Blocks']],
        ['Plywood & Hardware', categoryRoutes['Plywood & Hardware']],
        ['Sand & Aggregate', categoryRoutes['Sand & Aggregate']],
      ],
    },
    {
      title: 'For Contractors',
      links: [
        ['Contractor Pricing', '/contractor-pricing'],
        ['Building Cost Estimator', '/contractor-pricing/estimator'],
        ['BOQ Generator', '/contractor-pricing/boq'],
        ['Material Calculator', '/contractor-pricing/material-calculator'],
        ['Bulk Orders', '/contractor-pricing/quotation'],
        ['Project Management', '/contractor-pricing/projects'],
      ],
    },
    {
      title: 'Sell With Us',
      links: [
        ['Become a Seller', '/seller/dashboard'],
        ['Seller Login', '/login'],
        ['Seller Dashboard', '/seller/dashboard'],
        ['Seller Guidelines', '/seller-guidelines'],
        ['Seller Support', '/seller-support'],
      ],
    },
    {
      title: 'Customer Support & Company',
      links: [
        ['Track Order', '/account'],
        ['Delivery Information', '/shipping-policy'],
        ['Returns & Refunds', '/cancellation-refund-policy'],
        ['FAQs', '/faq'],
        ['Contact Us', '/contact-us'],
        ['About Us', '/about-us'],
        ['Careers', '/careers'],
      ],
    },
  ];

  return <footer className="site-footer">
    <div className="footer-newsletter">
      <div className="footer-newsletter-copy">
        <span className="footer-eyebrow">Constructor updates</span>
        <h2>Stay Updated with Constructor</h2>
        <p>Get updates about new products, construction materials and special offers.</p>
      </div>
      <form className="footer-newsletter-form" onSubmit={submitNewsletter}>
        <label className="visually-hidden" htmlFor="footer-newsletter-email">Email address</label>
        <input id="footer-newsletter-email" name="email" type="email" autoComplete="email" placeholder="Enter your email address" required />
        <button type="submit" disabled={newsletterStatus.type === 'loading'}>{newsletterStatus.type === 'loading' ? 'Submitting…' : 'Subscribe'}</button>
        {newsletterStatus.message && <p className={`footer-newsletter-status ${newsletterStatus.type}`} role="status">{newsletterStatus.message}</p>}
      </form>
    </div>
    <div className="footer-main">
      <div className="footer-brand">
        <Link className="brand" to="/"><span className="brand-mark"><HardHat size={20} /></span><span>constructor<span className="brand-dot">.</span></span></Link>
        <p className="footer-tagline">Materials for every build.</p>
        <p className="footer-description">A construction materials marketplace connecting builders with the products and tools they need for every project.</p>
        {socials.length > 0 && <nav className="footer-socials" aria-label="Constructor social media">
          {socials.map(({ label, url, icon: Icon }) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" aria-label={label}><Icon size={17} /></a>)}
        </nav>}
      </div>
      {sections.map((section) => <details className="footer-column" key={section.title} open>
        <summary>{section.title}</summary>
        <nav aria-label={section.title}>
          {section.links.map(([label, to]) => <Link key={label} to={to}>{label}</Link>)}
        </nav>
      </details>)}
    </div>
    <section className="footer-contact" aria-labelledby="footer-contact-heading">
      <h2 id="footer-contact-heading">Contact Constructor</h2>
      {contacts.length > 0
        ? <div className="footer-contact-grid">{contacts.map(({ label, value, icon: Icon, href, external }) => {
        const target = href ? href(value) : null;
        return <div className="footer-contact-item" key={label}><Icon size={16} /><span><small>{label}</small>{target ? <a href={target} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>{value}</a> : <strong>{value}</strong>}</span></div>;
      })}</div>
        : <p className="footer-unconfigured">Official contact details have not been configured yet.</p>}
    </section>
    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} Constructor Technologies</span>
      <nav className="footer-policy-links" aria-label="Legal policies">
        <Link to="/privacy-policy">Privacy Policy</Link>
        <Link to="/terms-and-conditions">Terms &amp; Conditions</Link>
        <Link to="/cancellation-refund-policy">Refund Policy</Link>
        <Link to="/shipping-policy">Shipping Policy</Link>
      </nav>
      {paymentMethods.length > 0 && <div className="footer-payments" aria-label="Supported payment methods"><span>Payments</span>{paymentMethods.map((method) => <span className="footer-payment-method" key={method}><CreditCard size={11} />{method}</span>)}</div>}
      <span className="footer-signoff">Made for the builders of tomorrow</span>
    </div>
  </footer>;
}
