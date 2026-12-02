import { ChevronDown, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const navigationItems = [
  { label: 'Home', href: '/' },
  {
    label: 'Building Materials',
    links: [
      ['Cement', '/category/cement'],
      ['Steel & TMT', '/category/steel-tmt'],
      ['Bricks & Blocks', '/category/bricks-blocks'],
      ['Sand & Aggregate', '/category/sand-aggregate'],
      ['Construction Chemicals', '/category/paints'],
    ],
  },
  {
    label: 'Paints & Waterproofing',
    links: [
      ['Interior Paints', '/category/paints'],
      ['Exterior Paints', '/category/paints'],
      ['Wall Putty', '/category/paints'],
      ['Primers', '/category/paints'],
      ['Waterproofing Chemicals', '/category/paints'],
      ['Paint Accessories', '/category/paints'],
    ],
  },
  {
    label: 'Electrical',
    links: [
      ['Wires & Cables', '/category/electricals'],
      ['Switches & Sockets', '/category/electricals'],
      ['MCB & Distribution Boards', '/category/electricals'],
      ['Lighting', '/category/electricals'],
      ['Fans', '/category/electricals'],
      ['Conduits & GI Boxes', '/category/electricals'],
    ],
  },
  {
    label: 'Plumbing & Sanitary',
    links: [
      ['PVC Pipes', '/category/plumbing'],
      ['CPVC Pipes', '/category/plumbing'],
      ['UPVC Pipes', '/category/plumbing'],
      ['Water Tanks', '/category/plumbing'],
      ['Bathroom Fittings', '/category/sanitary-bath'],
      ['Kitchen Sinks', '/category/sanitary-bath'],
      ['Sanitary Ware', '/category/sanitary-bath'],
    ],
  },
  {
    label: 'Hardware & Tools',
    links: [
      ['Power Tools', '/category/tools-safety'],
      ['Hand Tools', '/category/tools-safety'],
      ['Door Locks', '/category/plywood-hardware'],
      ['Hinges & Handles', '/category/plywood-hardware'],
      ['Fasteners', '/category/tools-safety'],
      ['Safety Equipment', '/category/tools-safety'],
    ],
  },
  {
    label: 'Plywood & Furniture',
    links: [
      ['Plywood', '/category/plywood-hardware'],
      ['MDF', '/category/plywood-hardware'],
      ['HDHMR', '/category/plywood-hardware'],
      ['Laminates', '/category/plywood-hardware'],
      ['Furniture Hardware', '/category/plywood-hardware'],
      ['Kitchen Accessories', '/category/plywood-hardware'],
    ],
  },
  {
    label: 'Offers & Deals',
    links: [
      ['Trending Deals', '/#deals'],
      ['Bestsellers', '/deals'],
      ['Clearance Sale', '/#deals'],
      ['Special Discounts', '/#deals'],
    ],
  },
  { label: 'Bulk Orders', href: '/contractor-pricing', cta: true },
];

export default function SecondaryNavigation() {
  const [activeMenu, setActiveMenu] = useState('');
  const [menuLeft, setMenuLeft] = useState(0);
  const navigationRef = useRef(null);

  function openMenu(label, event) {
    const navigationBounds = navigationRef.current?.getBoundingClientRect();
    if (navigationBounds) {
      const triggerLeft = event.currentTarget.getBoundingClientRect().left - navigationBounds.left;
      setMenuLeft(Math.max(0, Math.min(triggerLeft, navigationBounds.width - 280)));
    }
    setActiveMenu(label);
  }

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!navigationRef.current?.contains(event.target)) setActiveMenu('');
    }

    function closeOnEscape(event) {
      if (event.key === 'Escape') setActiveMenu('');
    }

    document.addEventListener('pointerdown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  return (
    <nav
      className="secondary-navigation"
      aria-label="Shop categories"
      ref={navigationRef}
      onMouseLeave={() => {
        if (window.matchMedia('(min-width: 861px)').matches) setActiveMenu('');
      }}
    >
      <div className="secondary-navigation-scroll">
        <ul className="secondary-navigation-list">
          {navigationItems.map((item) => {
            const isOpen = activeMenu === item.label;
            return (
              <li className={`secondary-navigation-item${item.cta ? ' secondary-navigation-cta-item' : ''}`} key={item.label}>
                {item.links ? (
                  <>
                    <button
                      className="secondary-navigation-trigger"
                      type="button"
                      aria-expanded={isOpen}
                      aria-haspopup="true"
                      aria-controls="secondary-navigation-dropdown"
                      onMouseEnter={(event) => {
                        if (window.matchMedia('(min-width: 861px)').matches) openMenu(item.label, event);
                      }}
                      onFocus={(event) => {
                        if (window.matchMedia('(min-width: 861px)').matches) openMenu(item.label, event);
                      }}
                      onClick={(event) => {
                        if (window.matchMedia('(min-width: 861px)').matches) openMenu(item.label, event);
                        else if (activeMenu === item.label) setActiveMenu('');
                        else openMenu(item.label, event);
                      }}
                    >
                      {item.label}<ChevronDown size={13} aria-hidden="true" />
                    </button>
                  </>
                ) : (
                  <a
                    className={`secondary-navigation-link${item.cta ? ' secondary-navigation-cta' : ''}`}
                    href={item.href}
                    onMouseEnter={() => setActiveMenu('')}
                  >
                    {item.label}{item.cta && <span aria-hidden="true">→</span>}
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div
        className={`secondary-navigation-dropdown${activeMenu ? ' is-open' : ''}`}
        id="secondary-navigation-dropdown"
        aria-hidden={!activeMenu}
        style={{ left: `${menuLeft}px` }}
      >
        {(navigationItems.find((item) => item.label === activeMenu)?.links || []).map(([label, href]) => (
          <a href={href} key={label} tabIndex={activeMenu ? 0 : -1} onClick={() => setActiveMenu('')}>
            {label}<ChevronRight size={13} aria-hidden="true" />
          </a>
        ))}
      </div>
    </nav>
  );
}
