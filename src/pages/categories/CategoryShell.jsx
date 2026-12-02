import { ArrowDownUp, ArrowRight, ChevronDown, Filter, PackageSearch, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import ProductCard from '../../components/ProductCard';

const pageSize = 12;

function FilterDropdown({
  id,
  label,
  options = [],
  value,
  kind = 'multi',
  onApply,
  openDropdown,
  setOpenDropdown,
}) {
  const isOpen = openDropdown === id;
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const [alignRight, setAlignRight] = useState(false);
  const isPrice = kind === 'price';
  const isSingle = kind === 'single';
  const currentValues = isSingle
    ? value && value !== 'all' ? [value] : []
    : Array.isArray(value) ? value : [];
  const currentPrice = value && typeof value === 'object' && !Array.isArray(value) ? value : { min: '', max: '' };
  const [draftValues, setDraftValues] = useState(currentValues);
  const [draftPrice, setDraftPrice] = useState(currentPrice);
  const [query, setQuery] = useState('');
  const selectedCount = isPrice
    ? Number(Boolean(value?.min || value?.max))
    : isSingle
      ? Number(Boolean(value && value !== 'all'))
      : currentValues.length;
  const filteredOptions = options.filter((option) => (
    `${option.group || ''} ${option.label}`.toLowerCase().includes(query.trim().toLowerCase())
  ));
  const optionGroups = [...new Set(filteredOptions.map((option) => option.group || ''))];

  useEffect(() => {
    if (!isOpen) return;
    setDraftValues(currentValues);
    setDraftPrice(currentPrice);
    setQuery('');
  }, [isOpen, value]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!wrapperRef.current?.contains(event.target)) setOpenDropdown(null);
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenDropdown(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, setOpenDropdown]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const positionPopover = () => {
      const bounds = wrapperRef.current?.getBoundingClientRect();
      if (bounds) setAlignRight(bounds.left + 320 > window.innerWidth - 16);
    };
    positionPopover();
    window.addEventListener('resize', positionPopover);
    return () => window.removeEventListener('resize', positionPopover);
  }, [isOpen]);

  function reset() {
    setDraftValues([]);
    setDraftPrice({ min: '', max: '' });
    onApply(isPrice ? { min: '', max: '' } : isSingle ? 'all' : []);
  }

  function apply() {
    onApply(isPrice ? draftPrice : isSingle ? draftValues[0] || 'all' : draftValues);
    setOpenDropdown(null);
  }

  function toggleValue(optionValue) {
    setDraftValues((current) => current.includes(optionValue)
      ? current.filter((entry) => entry !== optionValue)
      : [...current, optionValue]);
  }

  return <div className={`category-filter-dropdown${isOpen ? ' is-open' : ''}`} ref={wrapperRef}>
    <button
      ref={triggerRef}
      className={`category-filter-trigger${selectedCount ? ' has-selection' : ''}`}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls={`${id}-panel`}
      onClick={() => setOpenDropdown(isOpen ? null : id)}
      onKeyDown={(event) => {
        if (event.key === 'ArrowDown' && !isOpen) {
          event.preventDefault();
          setOpenDropdown(id);
          window.requestAnimationFrame(() => wrapperRef.current?.querySelector('.category-filter-popover input, .category-filter-popover button')?.focus());
        }
      }}
    >
      {label}{selectedCount > 0 && <span className="category-filter-count">{selectedCount}</span>}<ChevronDown size={14} />
    </button>
    {isOpen && <div className={`category-filter-popover${alignRight ? ' align-right' : ''}`} id={`${id}-panel`} role="dialog" aria-label={`${label} filter`}>
      <div className="category-filter-popover-heading">
        <strong>{label}</strong>
        {selectedCount > 0 && <span>{selectedCount} selected</span>}
      </div>
      {isPrice
        ? <div className="category-price-range">
          <label><span>Min price</span><input type="number" min="0" value={draftPrice.min || ''} onChange={(event) => setDraftPrice((current) => ({ ...current, min: event.target.value }))} placeholder="₹ Min" /></label>
          <label><span>Max price</span><input type="number" min="0" value={draftPrice.max || ''} onChange={(event) => setDraftPrice((current) => ({ ...current, max: event.target.value }))} placeholder="₹ Max" /></label>
          {draftPrice.min !== '' && draftPrice.max !== '' && Number(draftPrice.min) > Number(draftPrice.max) && <span className="category-price-validation" role="alert">Maximum must be at least the minimum.</span>}
        </div>
        : <>
          {options.length > 5 && <label className="category-filter-option-search">
            <Search size={14} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${label.toLowerCase()}`} aria-label={`Search ${label.toLowerCase()}`} />
          </label>}
          <div className="category-filter-options">
            {optionGroups.map((group) => {
              const groupOptions = filteredOptions.filter((option) => (option.group || '') === group);
              return <div className="category-filter-option-group" key={group || 'options'}>
                {group && <strong>{group}</strong>}
                {groupOptions.map((option) => <label className="category-filter-option" key={option.value}>
                  <input
                    type={isSingle ? 'radio' : 'checkbox'}
                    name={isSingle ? id : undefined}
                    checked={isSingle
                      ? (draftValues[0] || 'all') === option.value
                      : draftValues.includes(option.value)}
                    onChange={() => isSingle
                      ? setDraftValues(option.value === 'all' ? [] : [option.value])
                      : toggleValue(option.value)}
                  />
                  <span>{option.label}</span>
                </label>)}
              </div>;
            })}
            {filteredOptions.length === 0 && <span className="category-filter-no-options">
              {options.length === 0 ? 'No options available yet' : 'No matching options'}
            </span>}
          </div>
        </>}
      <div className="category-filter-popover-actions">
        <button type="button" className="category-filter-reset" onClick={reset}>Reset</button>
        <button type="button" className="category-filter-apply" onClick={apply} disabled={isPrice && draftPrice.min !== '' && draftPrice.max !== '' && Number(draftPrice.min) > Number(draftPrice.max)}>Apply</button>
      </div>
    </div>}
  </div>;
}

function matchesCategory(product, config) {
  const normalize = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const names = [config.name, ...(config.categoryAliases || [])].map(normalize);
  const slugs = [config.routeSlug, ...(config.categoryAliases || [])].map(normalize);
  return names.includes(normalize(product.category))
    || slugs.includes(normalize(product.categorySlug))
    || slugs.includes(normalize(product.category));
}

function listingText(product) {
  return [
    product.title,
    product.name,
    product.brand,
    product.description,
    product.sku,
    product.unit,
  ].filter(Boolean).join(' ').toLowerCase();
}

function productFacetValues(product, field) {
  const key = field.toLowerCase().replace(/[^a-z0-9]/g, '');
  const attributes = product.attributes && typeof product.attributes === 'object' ? product.attributes : {};
  const findValue = (source) => Object.entries(source).find(
    ([name]) => name.toLowerCase().replace(/[^a-z0-9]/g, '') === key,
  )?.[1];
  const directValue = findValue(product);
  const attributeValue = findValue(attributes);
  const value = directValue ?? attributeValue;
  const values = Array.isArray(value) ? value : [value];
  return [...new Set(values.flatMap((entry) => {
    if (entry == null || entry === '') return [];
    if (typeof entry === 'object') {
      const nestedValue = entry.value ?? entry.label ?? entry.name;
      return nestedValue == null || nestedValue === '' ? [] : [String(nestedValue).trim()];
    }
    return [String(entry).trim()];
  }).filter(Boolean))];
}

function productAvailability(product) {
  if (product.availableQuantity != null && product.availableQuantity !== '') {
    const quantity = Number(product.availableQuantity);
    if (Number.isFinite(quantity)) return quantity > 0 ? 'in-stock' : 'out-of-stock';
  }
  if (typeof product.stock === 'number' || /^\s*\d+(?:\.\d+)?\s*$/.test(String(product.stock || ''))) {
    return Number(product.stock) > 0 ? 'in-stock' : 'out-of-stock';
  }
  const stockText = String(product.stock || '').toLowerCase();
  if (/out of stock|unavailable|sold out/.test(stockText)) return 'out-of-stock';
  if (/in stock|available|only/.test(stockText)) return 'in-stock';
  return '';
}

function StickyCartBar({ cart = [] }) {
  const itemCount = cart.reduce((total, item) => total + Number(item.quantity || 0), 0);
  if (!itemCount) return null;

  const subtotal = cart.reduce((total, item) => (
    total + Number(item.discountPrice ?? item.price ?? 0) * Number(item.quantity || 0)
  ), 0);

  return <aside className="sticky-cart-bar" aria-label="Cart summary">
    <div className="sticky-cart-copy">
      <span>{itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart</span>
      <strong>₹{subtotal.toLocaleString('en-IN')}</strong>
    </div>
    <a className="sticky-cart-button" href="/cart">View cart <ArrowRight size={16} /></a>
  </aside>;
}

export default function CategoryShell({
  config,
  products = [],
  loading = false,
  error = '',
  onRetry,
  b2b,
  onCalculate,
  onAdd,
  onBuyNow,
  onWishlistToggle,
  wishlistIds = [],
  cart = [],
}) {
  const [search, setSearch] = useState('');
  const [facetFilters, setFacetFilters] = useState({});
  const [availability, setAvailability] = useState('all');
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [sort, setSort] = useState('relevance');
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const mobileFilterTriggerRef = useRef(null);
  const mobileFilterCloseRef = useRef(null);
  const mobileFilterDrawerRef = useRef(null);

  const categoryProducts = useMemo(
    () => products.filter((product) => matchesCategory(product, config)),
    [products, config],
  );
  const filterFields = config.filterFields || [];
  const facetOptions = useMemo(() => Object.fromEntries(filterFields.map((field) => {
    const values = [...new Set(categoryProducts.flatMap((product) => productFacetValues(product, field)))].sort();
    return [field, values.map((value) => ({ label: value, value }))];
  })), [categoryProducts, filterFields]);
  const availabilityOptions = useMemo(() => {
    const values = new Set(categoryProducts.map(productAvailability).filter(Boolean));
    return [
      ...(values.has('in-stock') ? [{ label: 'In stock', value: 'in-stock' }] : []),
      ...(values.has('out-of-stock') ? [{ label: 'Out of stock', value: 'out-of-stock' }] : []),
    ];
  }, [categoryProducts]);
  const hasCreatedAt = categoryProducts.some((product) => product.createdAt);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 640px)');
    const updateViewport = () => setIsMobileViewport(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener('change', updateViewport);
    return () => mediaQuery.removeEventListener('change', updateViewport);
  }, []);

  const filteredProducts = useMemo(() => {
    const filtered = categoryProducts.filter((product) => {
      const text = listingText(product);
      const price = Number(product.discountPrice ?? product.price ?? 0);
      if (search.trim() && !text.includes(search.trim().toLowerCase())) return false;
      if (availability !== 'all' && productAvailability(product) !== availability) return false;
      if (priceRange.min !== '' && price < Number(priceRange.min)) return false;
      if (priceRange.max !== '' && price > Number(priceRange.max)) return false;
      return Object.entries(facetFilters).every(([field, values]) => {
        const productValues = productFacetValues(product, field).map((value) => value.toLowerCase());
        return values.some((value) => productValues.includes(value.toLowerCase()));
      });
    });

    return filtered.sort((first, second) => {
      if (sort === 'relevance' && search.trim()) {
        const query = search.trim().toLowerCase();
        const score = (product) => {
          const name = String(product.title || product.name || '').toLowerCase();
          const brand = String(product.brand || '').toLowerCase();
          const sku = String(product.sku || '').toLowerCase();
          if (name === query || brand === query || sku === query) return 3;
          if (name.includes(query) || brand.includes(query) || sku.includes(query)) return 2;
          return 1;
        };
        const scoreDifference = score(second) - score(first);
        if (scoreDifference) return scoreDifference;
      }
      if (sort === 'price-low') return Number(first.discountPrice ?? first.price) - Number(second.discountPrice ?? second.price);
      if (sort === 'price-high') return Number(second.discountPrice ?? second.price) - Number(first.discountPrice ?? first.price);
      if (sort === 'newest') {
        const firstCreatedAt = Date.parse(first.createdAt || '');
        const secondCreatedAt = Date.parse(second.createdAt || '');
        return (Number.isFinite(secondCreatedAt) ? secondCreatedAt : 0)
          - (Number.isFinite(firstCreatedAt) ? firstCreatedAt : 0);
      }
      return 0;
    });
  }, [availability, categoryProducts, facetFilters, priceRange, search, sort]);
  const list = filteredProducts.slice(0, visibleCount);
  const activeFilters = [
    ...(search ? [{ label: `Search: ${search}`, clear: () => setSearch('') }] : []),
    ...(availability !== 'all' ? [{ label: availability === 'in-stock' ? 'In stock' : 'Out of stock', clear: () => setAvailability('all') }] : []),
    ...Object.entries(facetFilters)
      .flatMap(([field, values]) => values.map((value) => ({
        label: `${field}: ${value}`,
        clear: () => setFacetFilters((current) => {
          const nextValues = (current[field] || []).filter((entry) => entry !== value);
          const next = { ...current };
          if (nextValues.length) next[field] = nextValues;
          else delete next[field];
          return next;
        }),
      }))),
    ...(priceRange.min || priceRange.max ? [{
      label: `Price: ${priceRange.min ? `₹${priceRange.min}` : 'Any'} – ${priceRange.max ? `₹${priceRange.max}` : 'Any'}`,
      clear: () => setPriceRange({ min: '', max: '' }),
    }] : []),
  ];

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [availability, facetFilters, priceRange, search, sort]);

  useEffect(() => {
    if (!mobileFiltersOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setMobileFiltersOpen(false);
        setOpenDropdown(null);
        return;
      }
      if (event.key === 'Tab') {
        const focusable = [...(mobileFilterDrawerRef.current?.querySelectorAll(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
        ) || [])].filter((element) => element.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(() => mobileFilterCloseRef.current?.focus());
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
      mobileFilterTriggerRef.current?.focus();
    };
  }, [mobileFiltersOpen]);

  function closeMobileFilters() {
    setMobileFiltersOpen(false);
    setOpenDropdown(null);
  }

  function clearFilters() {
    setSearch('');
    setFacetFilters({});
    setAvailability('all');
    setPriceRange({ min: '', max: '' });
    setSort('relevance');
    setOpenDropdown(null);
  }

  function renderFilterControls() {
    return <>
      {filterFields.map((field) => {
        const id = `facet-${field.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        return <FilterDropdown
          key={field}
          id={id}
          label={field}
          options={facetOptions[field] || []}
          value={facetFilters[field] || []}
          onApply={(values) => setFacetFilters((current) => {
            const next = { ...current };
            if (values.length) next[field] = values;
            else delete next[field];
            return next;
          })}
          openDropdown={openDropdown}
          setOpenDropdown={setOpenDropdown}
        />;
      })}
      <FilterDropdown id="price" label="Price" kind="price" value={priceRange} onApply={setPriceRange} openDropdown={openDropdown} setOpenDropdown={setOpenDropdown} />
      <FilterDropdown
        id="availability"
        label="Availability"
        kind="single"
        value={availability}
        options={availabilityOptions}
        onApply={setAvailability}
        openDropdown={openDropdown}
        setOpenDropdown={setOpenDropdown}
      />
    </>;
  }

  return <>
    <main className={`premium-home category-shell market-category-page${cart.length ? ' has-sticky-cart' : ''}`}>
      <section className="page-width category-heading-section">
        <div className="breadcrumb category-breadcrumb">
          <a href="/">Home</a>
          <ArrowRight size={13} />
          <a href="/category">Building Materials</a>
          <ArrowRight size={13} />
          <span>{config.name}</span>
        </div>
        <div className="category-compact-heading">
          <h1>{config.name}</h1>
        </div>
      </section>

      <section className="page-width category-product-block" id="category-products">
        <div className="category-toolbar">
          <label className="category-search">
            <Search size={17} />
            <span className="sr-only">Search {config.name}</span>
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${config.name.toLowerCase()} listings`} />
          </label>
          <div className="category-filter-controls">
            {!isMobileViewport && renderFilterControls()}
          </div>
          <div className="category-toolbar-summary">
            <div className="category-results-summary" aria-live="polite">
              <strong>{loading ? '…' : error ? '—' : filteredProducts.length.toLocaleString('en-IN')}</strong>
              <span>{loading ? 'Loading' : error ? 'Count unavailable' : 'products'}</span>
            </div>
            <label className="category-sort">
              <ArrowDownUp size={15} />
              <span>Sort by</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="relevance">Relevance</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                {hasCreatedAt && <option value="newest">Newest</option>}
              </select>
            </label>
          </div>
        </div>

        <div className="category-mobile-filter-row">
          <button ref={mobileFilterTriggerRef} type="button" className="category-mobile-filter-trigger" aria-haspopup="dialog" onClick={() => setMobileFiltersOpen(true)}>
            <Filter size={15} /> Filters{activeFilters.length > 0 && <b>{activeFilters.length}</b>}
          </button>
        </div>
        {activeFilters.length > 0 && <div className="category-active-row" aria-live="polite">
          <div className="category-active-filters">
            {activeFilters.map((filter) => <button key={filter.label} type="button" onClick={filter.clear}>{filter.label}<X size={13} /></button>)}
            <button type="button" className="category-clear-filters" onClick={clearFilters}>Clear all</button>
          </div>
        </div>}
        {mobileFiltersOpen && <div className="category-filter-drawer-backdrop" onClick={(event) => {
          if (event.target === event.currentTarget) closeMobileFilters();
        }}>
          <section ref={mobileFilterDrawerRef} className="category-filter-drawer" role="dialog" aria-modal="true" aria-labelledby="category-filter-title">
            <header>
              <div><span className="section-kicker">Refine your results</span><h2 id="category-filter-title">Filters</h2></div>
              <button ref={mobileFilterCloseRef} type="button" aria-label="Close filters" onClick={closeMobileFilters}><X size={20} /></button>
            </header>
            <div className="category-filter-drawer-content">
              <div className="category-filter-controls category-mobile-filter-controls">{isMobileViewport && renderFilterControls()}</div>
            </div>
            <footer>
              <button type="button" className="category-filter-drawer-clear" onClick={clearFilters}>Clear all</button>
              <button type="button" className="category-filter-drawer-apply" onClick={closeMobileFilters}>Show {filteredProducts.length} results</button>
            </footer>
          </section>
        </div>}

        {loading
          ? <div className="category-feedback" role="status"><span className="category-loader" /> Loading {config.name.toLowerCase()} listings…</div>
          : error
            ? <div className="category-feedback category-feedback-error" role="alert"><PackageSearch size={24} /><h3>Listings could not be loaded</h3><p>{error}</p>{onRetry && <button type="button" className="primary-button" onClick={onRetry}>Try again</button>}</div>
            : list.length
              ? <>
                <div className="category-product-grid">
                  {list.map((product) => <ProductCard
                    key={product.id}
                    product={product}
                    b2b={b2b}
                    onCalculate={onCalculate}
                    onAdd={onAdd}
                    onBuyNow={onBuyNow}
                    isWishlisted={wishlistIds.includes(product.id)}
                    onWishlistToggle={onWishlistToggle}
                    variant="category"
                  />)}
                </div>
                {visibleCount < filteredProducts.length && <button type="button" className="category-load-more" onClick={() => setVisibleCount((count) => count + pageSize)}>Load more listings</button>}
              </>
              : <div className="category-empty-state">
                <PackageSearch size={28} />
                <h3>{categoryProducts.length ? 'No listings match these filters' : `No ${config.name.toLowerCase()} listings yet`}</h3>
                <p>{categoryProducts.length ? 'Try adjusting your search or filters.' : 'Approved products will appear here when they are available in the marketplace.'}</p>
                {activeFilters.length > 0 && <button className="category-clear-filters" type="button" onClick={clearFilters}>Clear all filters</button>}
              </div>}
      </section>
    </main>
    <StickyCartBar cart={cart} />
  </>;
}
