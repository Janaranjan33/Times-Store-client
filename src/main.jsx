import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './theme.css';
import { api } from './services/api.js';
import AuthPage from './features/auth/AuthPage.jsx';
import ProfilePage from './features/auth/ProfilePage.jsx';
import AdminProductManager from './features/admin/AdminProductManager.jsx';
import PaymentPage, { OrderConfirmation } from './features/checkout/PaymentPage.jsx';
import BrandLogo from './components/BrandLogo.jsx';

const money = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);
const routeFor = (page) => ({ home: '/', products: '/products', cart: '/cart', payment: '/payment', confirmation: '/order-confirmation', wishlist: '/wishlist', admin: '/admin', profile: '/profile', login: '/login' })[page] || '/';
const pageFor = (path) => ({ '/': 'home', '/products': 'products', '/cart': 'cart', '/payment': 'payment', '/order-confirmation': 'confirmation', '/wishlist': 'wishlist', '/admin': 'admin', '/profile': 'profile', '/login': 'login' })[path] || 'home';

function Icon({ name, size = 20, ...props }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.65, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, ...props };
  const paths = {
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    bag: <><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></>,
    heart: <path d="M20.8 8.9c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10A4.7 4.7 0 0 1 12 6.3a4.7 4.7 0 0 1 8.8 2.6Z" />,
    arrow: <><path d="M4.5 12h15" /><path d="m13 5.5 6.5 6.5-6.5 6.5" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    sparkle: <path d="m12 3 1.5 6.5L20 12l-6.5 1.5L12 20l-1.5-6.5L4 12l6.5-2.5L12 3Z" />,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function ProductCard({ product, index, favorite, onFavorite, onAdd, onBuy }) {
  return <article className={`product-card tone-${product.tone}`}>
    <div className="product-image-wrap"><img className="product-image" src={product.image} alt={product.name} loading="lazy" />{product.badge && <span className="product-badge">{product.badge}</span>}<button className={`favorite-button ${favorite ? 'is-favorite' : ''}`} aria-label={favorite ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`} aria-pressed={favorite} onClick={() => onFavorite(product.id)}><Icon name="heart" size={19} /></button><div className="product-actions"><button className="quick-add" onClick={() => onAdd(product)}>Add to Cart <Icon name="plus" size={15} /></button><button className="quick-buy" onClick={() => onBuy(product)}>Buy Now <Icon name="arrow" size={15} /></button></div><span className="product-index">{String(index + 1).padStart(2, '0')}</span></div>
    <div className="product-info"><div><h3>{product.name}</h3><p>{product.type}</p></div><span className="product-price">{money(product.price)}</span></div>
  </article>;
}

function App() {
  const [page, setPage] = useState(() => pageFor(window.location.pathname));
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminAccess, setAdminAccess] = useState(false);
  const [activeFilter, setActiveFilter] = useState('Everything');
  const [favorites, setFavorites] = useState([]);
  const [cart, setCart] = useState([]);
  const [toast, setToast] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [checkoutPending, setCheckoutPending] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  useEffect(() => {
    let mounted = true;
    api('/auth/me').then(({ user: currentUser }) => {
      if (mounted) setUser(currentUser);
    }).catch(() => {
      if (mounted) setUser(null);
    }).finally(() => {
      if (mounted) setAuthLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    api('/products').then(({ products: catalog }) => {
      if (mounted) setProducts(catalog);
    }).catch((error) => {
      if (mounted) setProductsError(error.message);
    }).finally(() => {
      if (mounted) setProductsLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const handlePopState = () => setPage(pageFor(window.location.pathname));
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = (nextPage) => {
    window.history.pushState({}, '', routeFor(nextPage));
    setPage(nextPage);
    setMenuOpen(false);
    setSearchOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (authLoading) return;
    if ((page === 'profile' || page === 'admin' || page === 'payment' || page === 'confirmation') && !user) navigate('login');
    else if (page === 'admin' && user.role !== 'admin') {
      setToast('Admin access is limited to administrator accounts.');
      navigate('profile');
    } else if (page === 'login' && user && checkoutPending && user.role !== 'admin') {
      setCheckoutPending(false);
      navigate('payment');
    } else if (page === 'login' && user) navigate(user.role === 'admin' ? 'admin' : 'profile');
  }, [page, user, authLoading, checkoutPending]);

  useEffect(() => {
    if (page !== 'admin' || user?.role !== 'admin') {
      setAdminAccess(false);
      return undefined;
    }
    let mounted = true;
    setAdminAccess(null);
    api('/admin/access').then(() => {
      if (mounted) setAdminAccess(true);
    }).catch(() => {
      if (!mounted) return;
      setAdminAccess(false);
      setToast('Your administrator session is no longer active.');
      navigate('profile');
    });
    return () => { mounted = false; };
  }, [page, user?.id, user?.role]);
  const toggleFavorite = (id) => setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const addToCart = (product) => {
    setCart((items) => {
      const existing = items.find((item) => item.id === product.id);
      return existing ? items.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item) : [...items, { ...product, quantity: 1 }];
    });
    setToast(`${product.name} added to your bag`);
  };
  const buyNow = (product) => {
    setCart((items) => {
      const existing = items.find((item) => item.id === product.id);
      return existing ? items.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item) : [...items, { ...product, quantity: 1 }];
    });
    setToast(`${product.name} added to your bag`);
    navigate('cart');
  };
  const changeQuantity = (id, amount) => setCart((items) => items.map((item) => item.id === id ? { ...item, quantity: item.quantity + amount } : item).filter((item) => item.quantity > 0));
  const removeFromCart = (id) => setCart((items) => items.filter((item) => item.id !== id));
  const handleAuthenticated = (authenticatedUser) => {
    setUser(authenticatedUser);
    setToast(`Welcome, ${authenticatedUser.name.split(' ')[0]}.`);
    if (checkoutPending && authenticatedUser.role !== 'admin') {
      setCheckoutPending(false);
      navigate('payment');
      return;
    }
    setCheckoutPending(false);
    navigate(authenticatedUser.role === 'admin' ? 'admin' : 'profile');
  };
  const handleCheckout = () => {
    if (!user) {
      setCheckoutPending(true);
      navigate('login');
      return;
    }
    navigate('payment');
  };
  const handleOrderComplete = (order) => {
    setCompletedOrder(order);
    setCart([]);
    refreshProducts().catch(() => {});
    navigate('confirmation');
  };
  const handleLogout = async () => {
    try {
      await api('/auth/logout', { method: 'POST' });
      setUser(null);
      setAdminAccess(false);
      navigate('home');
      setToast('You have signed out.');
    } catch (error) {
      setToast(error.message);
    }
  };
  const refreshProducts = async () => {
    const { products: catalog } = await api('/products');
    setProducts(catalog);
    setProductsError('');
  };
  const scrollToCollection = (category = 'Everything') => {
    if (page !== 'home') navigate('home');
    setActiveFilter(category);
    window.setTimeout(() => document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' }), 20);
  };

  const visibleProducts = products.filter((product) => {
    const categoryMatches = activeFilter === 'Everything' || product.category === activeFilter;
    const queryMatches = `${product.name} ${product.category} ${product.type}`.toLowerCase().includes(query.toLowerCase());
    return categoryMatches && queryMatches;
  });
  const favoriteProducts = products.filter((product) => favorites.includes(product.id));
  const pageProducts = products.filter((product) => activeFilter === 'Everything' || product.category === activeFilter).filter((product) => `${product.name} ${product.category} ${product.type}`.toLowerCase().includes(query.toLowerCase()));

  const productGrid = (items) => <div className="product-grid">{items.map((product, index) => <ProductCard key={product.id} product={product} index={index} favorite={favorites.includes(product.id)} onFavorite={toggleFavorite} onAdd={addToCart} onBuy={buyNow} />)}</div>;

  return <div className="site-shell">
    <div className="announcement"><Icon name="sparkle" size={13} /><span>A little more time for the things that matter.</span><button onClick={() => navigate('products')}>Discover the collection <span aria-hidden="true">↗</span></button></div>
    <header className="site-header">
      <button className="icon-button mobile-menu-button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? 'close' : 'menu'} /></button>
      <button className="wordmark" onClick={() => navigate('home')} aria-label="Momentum home"><BrandLogo /></button>
      <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
        <button className={page === 'home' ? 'nav-active' : ''} onClick={() => navigate('home')}>Home</button>
        <button className={page === 'products' ? 'nav-active' : ''} onClick={() => navigate('products')}>Our products</button>
        <button className={page === 'wishlist' ? 'nav-active' : ''} onClick={() => navigate('wishlist')}>Wishlist <span className="nav-counter">{favorites.length}</span></button>
        {user?.role === 'admin' && <button className={page === 'admin' ? 'nav-active' : ''} onClick={() => navigate('admin')}>Admin</button>}
      </nav>
      <div className="header-actions"><button className="icon-button search-toggle" aria-label="Search products" onClick={() => setSearchOpen(!searchOpen)}><Icon name={searchOpen ? 'close' : 'search'} /></button><button className={`account-button ${page === 'profile' || page === 'login' ? 'account-active' : ''}`} onClick={() => navigate(user ? 'profile' : 'login')}>{authLoading ? '…' : user ? 'My profile' : 'Sign in'}</button><button className="bag-button" onClick={() => navigate('cart')} aria-label={`Shopping bag, ${cartCount} items`}><Icon name="bag" size={18} /><span className="bag-label">Bag</span><span className="bag-count">{cartCount}</span></button></div>
    </header>
    {searchOpen && <form className="search-panel" onSubmit={(event) => { event.preventDefault(); navigate('products'); }}><Icon name="search" size={18} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find your everyday favorite…" aria-label="Search the collection" /><button type="button" onClick={() => { setQuery(''); setSearchOpen(false); }}>Close</button></form>}

    {page === 'home' && <main>
      <section className="hero" id="home"><div className="hero-copy"><div className="eyebrow"><span className="eyebrow-line" /> DESIGNED TO STAY</div><h1>Good things<br />take <em>time.</em></h1><p>Thoughtful timepieces for the moments that make a life. Made with care, meant to be kept.</p><button className="button button-dark" onClick={() => navigate('products')}>Explore the collection <Icon name="arrow" size={17} /></button><div className="hero-note"><span className="note-star">✳</span><span>Considered design.<br /><strong>Every single second.</strong></span></div></div><div className="hero-visual"><img src="/assets/watch-meridian.jpg" alt="Sculptural watch with a warm leather strap" /><div className="hero-image-shade" /><div className="hero-caption"><span>01 / THE MERIDIAN</span><span>Swiss automatic · 40mm</span></div><div className="hero-stamp"><span>MADE FOR</span><strong>the<br />long run</strong><span>✳ &nbsp; EST. 2018</span></div></div><div className="hero-index"><span>SCROLL TO SLOW DOWN</span><i /></div></section>
      <section className="promise-strip" aria-label="Our promises"><div><span className="promise-icon">✳</span><span>Built to last, not to replace</span></div><i /><div><span className="promise-icon">↗</span><span>Free shipping over ₹12,000</span></div><i /><div><span className="promise-icon">◷</span><span>Two-year care guarantee</span></div></section>
      <section className="category-section section-wrap"><div className="section-heading category-heading"><div><div className="eyebrow">A PLACE FOR EVERY MOMENT</div><h2>Find your <em>kind of time.</em></h2></div><span className="section-aside">Two ways to make it yours<br />and a hundred ways to wear it.</span></div><div className="category-grid"><button className="category-card category-watch" onClick={() => scrollToCollection('Watches')}><img src="/assets/watch-fieldwork.jpg" alt="A classic watch" /><span className="category-shade" /><span className="category-number">01 / ON YOUR WRIST</span><span className="category-content"><span><strong>Watches</strong><small>For wherever the day goes.</small></span><span className="round-arrow"><Icon name="arrow" /></span></span></button><button className="category-card category-clock" onClick={() => scrollToCollection('Wall clocks')}><img src="/assets/clock-studio.jpg" alt="A minimal wall clock" /><span className="category-shade" /><span className="category-number">02 / IN YOUR SPACE</span><span className="category-content"><span><strong>Wall clocks</strong><small>A little more room to breathe.</small></span><span className="round-arrow"><Icon name="arrow" /></span></span></button></div></section>
      <section className="collection-section" id="collection"><div className="section-wrap"><div className="section-heading collection-heading"><div><div className="eyebrow">THE GOOD COMPANY</div><h2>Meet your next <em>favorite.</em></h2></div><button className="text-link desktop-link" onClick={() => navigate('products')}>View the collection <Icon name="arrow" size={16} /></button></div><div className="collection-toolbar"><div className="filter-tabs" role="tablist" aria-label="Filter products">{['Everything', 'Watches', 'Wall clocks'].map((filter) => <button key={filter} role="tab" aria-selected={activeFilter === filter} className={activeFilter === filter ? 'active' : ''} onClick={() => setActiveFilter(filter)}>{filter}</button>)}</div><span className="item-count">{visibleProducts.length} thoughtfully made pieces</span></div>{productsLoading ? <div className="catalog-state">Loading the collection…</div> : productsError ? <div className="catalog-state catalog-error">{productsError}</div> : visibleProducts.length ? productGrid(visibleProducts.slice(0, 4)) : <div className="empty-state"><p>No pieces found for “{query}”.</p><button className="text-link" onClick={() => { setQuery(''); setActiveFilter('Everything'); }}>Clear search <Icon name="arrow" size={16} /></button></div>}<button className="text-link mobile-all" onClick={() => navigate('products')}>View the collection <Icon name="arrow" size={16} /></button></div></section>
      <section className="story-section" id="story"><div className="story-image"><img src="/assets/clock-studio-01.jpg" alt="A wall clock in a considered interior" loading="lazy" /><span className="story-image-caption">A SLOWER KIND OF STANDARD</span></div><div className="story-copy"><div className="eyebrow">A NOTE FROM OUR STUDIO</div><h2>Less rush.<br />More <em>meaning.</em></h2><p>We believe the best things aren’t made for the next big thing. They’re made for ordinary Tuesdays, last-minute trains, and all the little moments in between.</p><p>So we make fewer things, make them well, and hope they find a place in your story.</p><a className="text-link" href="mailto:hello@momentum.example">A little more about us <Icon name="arrow" size={16} /></a><span className="story-signature">With time, <em>Momentum</em></span><span className="story-orbit orbit-one" /><span className="story-orbit orbit-two" /></div></section>
      <Newsletter onSubscribe={() => setToast('You’re on the list. Talk soon!')} />
    </main>}

    {page === 'products' && <main className="inner-page"><div className="inner-page-heading"><div className="eyebrow">MADE FOR THE LONG RUN</div><h1>Our <em>products.</em></h1><p>Considered watches and wall clocks, made to find their place in your everyday.</p></div><div className="section-wrap product-listing"><div className="collection-toolbar"><div className="filter-tabs" role="tablist" aria-label="Filter products">{['Everything', 'Watches', 'Wall clocks'].map((filter) => <button key={filter} role="tab" aria-selected={activeFilter === filter} className={activeFilter === filter ? 'active' : ''} onClick={() => setActiveFilter(filter)}>{filter}</button>)}</div><span className="item-count">{pageProducts.length} pieces</span></div>{productsLoading ? <div className="catalog-state">Loading the collection…</div> : productsError ? <div className="catalog-state catalog-error">{productsError}</div> : pageProducts.length ? productGrid(pageProducts) : <div className="empty-state">No products match “{query}”.</div>}</div></main>}

    {page === 'cart' && <main className="inner-page cart-page"><div className="inner-page-heading"><div className="eyebrow">SAVED FOR YOUR EVERYDAY</div><h1>Your <em>bag.</em></h1><p>{cartCount ? `${cartCount} ${cartCount === 1 ? 'piece' : 'pieces'} ready for a new home.` : 'A little space for something timeless.'}</p></div>{cart.length ? <div className="cart-layout"><div className="cart-items">{cart.map((item) => <article className="cart-row" key={item.id}><img src={item.image} alt={item.name} /><div className="cart-item-main"><span className="eyebrow">{item.category}</span><h2>{item.name}</h2><p>{item.type}</p><button className="remove-item" onClick={() => removeFromCart(item.id)}>Remove</button></div><div className="cart-item-end"><strong>{money(item.price * item.quantity)}</strong><div className="quantity-control"><button aria-label={`Remove one ${item.name}`} onClick={() => changeQuantity(item.id, -1)}>−</button><span>{item.quantity}</span><button aria-label={`Add one ${item.name}`} onClick={() => changeQuantity(item.id, 1)}>+</button></div></div></article>)}</div><aside className="order-summary"><div className="eyebrow">THE LITTLE DETAILS</div><h2>Order summary</h2><div className="summary-line"><span>Subtotal</span><strong>{money(cart.reduce((sum, item) => sum + item.price * item.quantity, 0))}</strong></div><div className="summary-line"><span>Shipping</span><span>Complimentary</span></div><div className="summary-total"><span>Total</span><strong>{money(cart.reduce((sum, item) => sum + item.price * item.quantity, 0))}</strong></div><button className="button button-dark checkout-button" onClick={handleCheckout}>Continue to checkout <Icon name="arrow" size={17} /></button><p>Shipping and taxes calculated at checkout.</p><button className="text-link" onClick={() => navigate('products')}>Continue exploring <Icon name="arrow" size={16} /></button></aside></div> : <EmptyPage title="Your bag is taking it slow." message="You haven’t found your forever piece just yet." action="Explore our products" onAction={() => navigate('products')} />}</main>}

    {page === 'payment' && user && (cart.length ? <PaymentPage user={user} items={cart} onBack={() => navigate('cart')} onComplete={handleOrderComplete} /> : <EmptyPage title="Your bag is taking it slow." message="Add a piece to your bag before checking out." action="Explore our products" onAction={() => navigate('products')} />)}
    {page === 'confirmation' && user && <OrderConfirmation order={completedOrder} onOrders={() => navigate('profile')} onShop={() => navigate('products')} />}

    {page === 'wishlist' && <main className="inner-page wishlist-page"><div className="inner-page-heading"><div className="eyebrow">THE ONES THAT STAY WITH YOU</div><h1>Your <em>wishlist.</em></h1><p>{favoriteProducts.length ? `${favoriteProducts.length} pieces you’ve had your eye on.` : 'Keep the things you love close by.'}</p></div><div className="section-wrap product-listing">{favoriteProducts.length ? productGrid(favoriteProducts) : <EmptyPage title="A little room for the lovely things." message="Tap the heart on a piece to save it here." action="Browse the collection" onAction={() => navigate('products')} />}</div></main>}

    {page === 'admin' && user?.role === 'admin' && adminAccess === true && <AdminDashboard products={products} productsLoading={productsLoading} productsError={productsError} onNavigate={navigate} onCatalogChanged={refreshProducts} />}
    {page === 'login' && !user && !authLoading && <AuthPage onAuthenticated={handleAuthenticated} onContinueShopping={() => navigate('home')} />}
    {page === 'profile' && user && <ProfilePage user={user} onUserUpdate={setUser} onLogout={handleLogout} onShop={() => navigate('products')} />}
    {authLoading && ['login', 'profile', 'admin'].includes(page) && <main className="admin-guard-loading"><span className="eyebrow">CHECKING YOUR ACCOUNT</span></main>}
    {page === 'admin' && user?.role === 'admin' && adminAccess !== true && <main className="admin-guard-loading"><span className="eyebrow">VERIFYING ADMIN SESSION</span></main>}

    <footer className="site-footer"><div className="footer-top"><button className="wordmark footer-wordmark" onClick={() => navigate('home')}><BrandLogo /></button><p>For the long run.<br />And every little moment.</p><button className="footer-back-top" onClick={() => { navigate('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Back to the beginning ↑</button></div><div className="footer-bottom"><span>© 2026 Momentum Studio</span><span>Made with intention, wherever you are.</span><div><a href="mailto:hello@momentum.example">Contact</a><a href="#story" onClick={() => navigate('home')}>Care guide</a><a href="#story" onClick={() => navigate('home')}>Instagram ↗</a></div></div></footer>
    {toast && <div className="toast" role="status"><span className="toast-check">✓</span>{toast}<button aria-label="Dismiss notification" onClick={() => setToast('')}><Icon name="close" size={16} /></button></div>}
  </div>;
}

function AdminDashboard({ products: inventory, productsLoading, productsError, onNavigate, onCatalogChanged }) {
  const [adminSection, setAdminSection] = useState('overview');
  const monthlyOrders = [
    { month: 'Jan', count: 79 }, { month: 'Feb', count: 85 }, { month: 'Mar', count: 93 },
    { month: 'Apr', count: 82 }, { month: 'May', count: 103 }, { month: 'Jun', count: 110 },
    { month: 'Jul', count: 106 }, { month: 'Aug', count: 123 }, { month: 'Sep', count: 135 },
    { month: 'Oct', count: 128 }, { month: 'Nov', count: 165 }, { month: 'Dec', count: 75 },
  ];
  const recentOrders = [
    { id: '#MO-2841', customer: 'Olivia Rhye', date: 'Dec 06, 2026', item: 'The Meridian', total: 4499, status: 'Processing' },
    { id: '#MO-2840', customer: 'Phoenix Baker', date: 'Dec 06, 2026', item: 'Studio No. 04', total: 2499, status: 'Paid' },
    { id: '#MO-2839', customer: 'Lana Steiner', date: 'Dec 05, 2026', item: 'The Fieldwork', total: 3699, status: 'Shipped' },
    { id: '#MO-2838', customer: 'Demi Wilkinson', date: 'Dec 05, 2026', item: 'Sunday Morning', total: 2899, status: 'Paid' },
  ];
  const transactions = [
    { name: 'Olivia Rhye', method: 'Cash on delivery', id: 'MOM-88241', amount: 4499, status: 'Pending' },
    { name: 'Phoenix Baker', method: 'Cash on delivery', id: 'MOM-88240', amount: 2499, status: 'Pending' },
    { name: 'Lana Steiner', method: 'Cash on delivery', id: 'MOM-88239', amount: 3699, status: 'Pending' },
  ];
  const totalStock = inventory.reduce((sum, product) => sum + product.stock, 0);
  const lowStock = inventory.filter((product) => product.stock <= 5);
  const maxOrders = Math.max(...monthlyOrders.map((item) => item.count));

  return <main className="admin-layout">
    <aside className="admin-sidebar"><div className="admin-side-brand"><span className="admin-brand-mark">M</span><span>STUDIO<br /><strong>COMMERCE</strong></span></div><div className="admin-store-switch"><span className="store-avatar">M</span><span><strong>Momentum Studio</strong><small>Online store</small></span><span className="switch-chevron">⌄</span></div><div className="admin-side-label">WORKSPACE</div><button className={`admin-side-link ${adminSection === 'overview' ? 'active' : ''}`} onClick={() => setAdminSection('overview')}><span>▦</span>Overview</button><a className="admin-side-link" href="#recent-orders" onClick={() => setAdminSection('overview')}><span>▤</span>Orders <i>12</i></a><button className={`admin-side-link ${adminSection === 'products' ? 'active' : ''}`} onClick={() => setAdminSection('products')}><span>◫</span>Products</button><a className="admin-side-link" href="#payments" onClick={() => setAdminSection('overview')}><span>◉</span>Payments</a><div className="admin-side-bottom"><span className="admin-avatar">M</span><span><strong>Momentum Studio</strong><small>Store administrator</small></span><span className="switch-chevron">···</span></div></aside>
    <section className="admin-content">{adminSection === 'overview' ? <>
      <div className="admin-topbar"><div className="admin-breadcrumb">Momentum Studio <span>/</span> <strong>Overview</strong></div><div className="admin-top-actions"><span className="demo-chip"><i /> Sample order data</span><button className="admin-view-store" onClick={() => onNavigate('home')}>View storefront <Icon name="arrow" size={14} /></button><span className="admin-avatar small">M</span></div></div>
      <div className="admin-heading-row"><div><div className="eyebrow">SUNDAY, DECEMBER 6, 2026</div><h1>Good morning, <em>Momentum.</em></h1><p>Here’s how your store is moving this month.</p></div><button className="date-select">This year <span>⌄</span></button></div>
      <div className="metric-grid">
        <article className="metric-card"><div className="metric-top"><span>Total orders</span><span className="metric-icon">↗</span></div><strong>1,284</strong><div className="metric-foot"><span className="positive-change">↑ 12.8%</span><span>vs. last year</span></div><div className="sparkline spark-orders"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div></article>
        <article className="metric-card"><div className="metric-top"><span>Products available</span><span className="metric-icon">◫</span></div><strong>{totalStock}<small> units</small></strong><div className="metric-foot"><span>{inventory.length} active SKUs</span><span className="inventory-alert">{lowStock.length} running low</span></div><div className="metric-progress"><i style={{ width: `${Math.min(100, Math.round((totalStock / 180) * 100))}%` }} /></div></article>
        <article className="metric-card"><div className="metric-top"><span>Gross payments</span><span className="metric-icon">?</span></div><strong>?18,64,200</strong><div className="metric-foot"><span className="positive-change">↑ 8.4%</span><span>vs. last year</span></div><div className="metric-foot metric-subfoot"><span>1,256 successful transactions</span></div></article>
        <article className="metric-card"><div className="metric-top"><span>Payment success</span><span className="metric-icon">✓</span></div><strong>97.8<small>%</small></strong><div className="metric-foot"><span>1,256 captured</span><span>28 need attention</span></div><div className="metric-progress payment-progress"><i style={{ width: '97.8%' }} /></div></article>
      </div>

      <div className="admin-analytics-grid">
        <section className="admin-panel orders-chart-panel"><div className="admin-panel-heading"><div><div className="admin-panel-kicker">ORDER ACTIVITY</div><h2>Orders over time</h2><p>Monthly orders · 2026</p></div><button className="chart-options">Monthly <span>⌄</span></button></div><div className="chart-total"><strong>1,284</strong><span>total orders this year</span></div><div className="chart-area"><div className="chart-y-labels"><span>200</span><span>150</span><span>100</span><span>50</span><span>0</span></div><div className="bar-chart">{monthlyOrders.map((item, index) => <div className={`bar-column ${index === 10 ? 'bar-highlight' : ''} ${index === 11 ? 'bar-current' : ''}`} key={item.month} title={`${item.month}: ${item.count} orders`}><div className="bar-value" style={{ height: `${(item.count / maxOrders) * 100}%` }}><span>{item.count}</span></div><small>{item.month}</small></div>)}</div></div></section>
        <section className="admin-panel inventory-panel"><div className="admin-panel-heading"><div><div className="admin-panel-kicker">KEEP AN EYE ON</div><h2>Stock watch</h2><p>Products at or below 5 units</p></div><span className="low-count">{lowStock.length}</span></div><div className="low-stock-list">{productsLoading ? <p className="catalog-state">Loading stock…</p> : productsError ? <p className="catalog-state catalog-error">{productsError}</p> : lowStock.map((product) => <div className="low-stock-row" key={product.id}><img src={product.image} alt="" /><span><strong>{product.name}</strong><small>{product.category} · {product.type}</small></span><span className="stock-quantity">{product.stock}<small> left</small></span></div>)}</div><button className="admin-panel-link" onClick={() => setAdminSection('products')}>Manage products <Icon name="arrow" size={14} /></button></section>
      </div>

      <section className="admin-panel recent-orders-panel" id="recent-orders"><div className="admin-panel-heading"><div><div className="admin-panel-kicker">JUST CAME IN</div><h2>Recent orders</h2><p>A quick look at what customers are choosing.</p></div><button className="admin-panel-link">All orders <Icon name="arrow" size={14} /></button></div><div className="orders-table-wrap"><table className="orders-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>PRODUCT</th><th>DATE</th><th>STATUS</th><th className="align-right">TOTAL</th></tr></thead><tbody>{recentOrders.map((order) => <tr key={order.id}><td className="order-id">{order.id}</td><td>{order.customer}</td><td>{order.item}</td><td>{order.date}</td><td><span className={`status-pill ${order.status.toLowerCase()}`}><i />{order.status}</span></td><td className="align-right order-total">{money(order.total)}</td></tr>)}</tbody></table></div></section>

      <section className="admin-panel payments-panel" id="payments"><div className="admin-panel-heading"><div><div className="admin-panel-kicker">PAYMENT ACTIVITY</div><h2>Recent payments</h2><p>Latest transactions from your customers.</p></div><button className="chart-options">All payments <span>↗</span></button></div><div className="payments-table-wrap"><table className="payments-table"><thead><tr><th>CUSTOMER</th><th>PAYMENT METHOD</th><th>REFERENCE</th><th>STATUS</th><th className="align-right">AMOUNT</th></tr></thead><tbody>{transactions.map((payment) => <tr key={payment.id}><td>{payment.name}</td><td>{payment.method}</td><td className="payment-ref">{payment.id}</td><td><span className={`status-pill ${payment.status.toLowerCase()}`}><i />{payment.status}</span></td><td className="align-right order-total">{money(payment.amount)}</td></tr>)}</tbody></table></div></section>
      <div className="admin-disclaimer">Order and payment analytics use sample figures. The catalog and inventory above are loaded from MongoDB.</div>
    </> : <><div className="admin-topbar"><div className="admin-breadcrumb">Momentum Studio <span>/</span> <strong>Products</strong></div><div className="admin-top-actions"><button className="admin-view-store" onClick={() => onNavigate('home')}>View storefront <Icon name="arrow" size={14} /></button><span className="admin-avatar small">M</span></div></div><AdminProductManager onBack={() => setAdminSection('overview')} onCatalogChanged={onCatalogChanged} /></>}
    </section>
  </main>;
}

function EmptyPage({ title, message, action, onAction }) {
  return <div className="empty-page"><span className="empty-page-icon">✳</span><h2>{title}</h2><p>{message}</p><button className="button button-dark" onClick={onAction}>{action}<Icon name="arrow" size={17} /></button></div>;
}

function Newsletter({ onSubscribe }) {
  return <section className="newsletter-section"><div className="newsletter-mark">M<span>.</span></div><div className="eyebrow">A LETTER, NOW AND THEN</div><h2>A little more <em>room.</em></h2><p>Thoughts on keeping time, making things, and finding a slower pace. Straight from our studio, not a sales funnel.</p><form className="newsletter-form" onSubmit={(event) => { event.preventDefault(); onSubscribe(); event.currentTarget.reset(); }}><label className="sr-only" htmlFor="email">Your email address</label><input id="email" type="email" placeholder="Your email address" required /><button type="submit" aria-label="Subscribe to studio letters"><Icon name="arrow" size={18} /></button></form><span className="newsletter-small">A good note, every so often. Unsubscribe whenever.</span></section>;
}

createRoot(document.getElementById('root')).render(<App />);
