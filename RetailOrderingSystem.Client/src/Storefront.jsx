
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, Search, ShoppingCart, UserRound, Menu as MenuIcon, X,
  Plus, Minus, Trash2, Truck, ShieldCheck, Star, Clock3, Pizza,
  ChevronRight, PackageCheck, LogOut, ClipboardList
} from 'lucide-react';
import './Storefront.css';

const API = 'http://localhost:5000/api';

const money = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

const foodFallbacks = {
  pizza: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=700&q=85',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=700&q=85',
  drink: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=700&q=85',
  default: 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?w=700&q=85'
};

const getFoodImage = (product) => {
  if (product.imageUrl) return product.imageUrl;

  const text = `${product.name || ''} ${product.category?.name || ''}`.toLowerCase();

  if (text.includes('pizza')) return foodFallbacks.pizza;
  if (text.includes('burger')) return foodFallbacks.burger;
  if (text.includes('pasta')) return 'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=700&q=85';
  if (text.includes('drink') || text.includes('juice') || text.includes('cola')) return foodFallbacks.drink;

  return foodFallbacks.default;
};

const ORDER_STAGES = [
  'Placed',
  'Preparing',
  'OutForDelivery',
  'Delivered'
];

const ORDER_LABELS = [
  'Order Placed',
  'Preparing',
  'Out for Delivery',
  'Delivered'
];

export default function Storefront({
  token = '',
  customerName = '',
  onLogin,
  onLogout
}) {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]);
  const [page, setPage] = useState('Home');
  const [category, setCategory] = useState('All Items');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [orders, setOrders] = useState([]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [placing, setPlacing] = useState(false);
  const [builderProduct, setBuilderProduct] = useState(null);
  const [pizzaSize, setPizzaSize] = useState('Medium');
  const [pizzaCrust, setPizzaCrust] = useState('Regular Crust');
  const [pizzaToppings, setPizzaToppings] = useState([]);

  const loadCatalog = async () => {
    setLoading(true);
    setError('');

    try {
      const [p, c] = await Promise.all([
        fetch(`${API}/products`),
        fetch(`${API}/categories`)
      ]);

      if (!p.ok) throw new Error(`Products API returned ${p.status}`);
      if (!c.ok) throw new Error(`Categories API returned ${c.status}`);

      setProducts(await p.json());
      setCategories(await c.json());
    } catch (e) {
      setError(`Store data could not be loaded. Make sure the backend is running at ${API}. (${e.message})`);
    } finally {
      setLoading(false);
    }
  };

  const loadOrders = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API}/orders/mine`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`Orders API returned ${response.status}`);
      }

      setOrders(await response.json());
    } catch (e) {
      setError(`Order history could not be loaded: ${e.message}`);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    if (page === 'My Orders' && token) {
      loadOrders();
    }
  }, [page, token]);

  useEffect(() => {
    if (page !== 'My Orders' || !token) return;

    const timer = setInterval(loadOrders, 10000);

    return () => clearInterval(timer);
  }, [page, token]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const categoryName =
        p.category?.name ||
        categories.find((c) => c.id === p.categoryId)?.name ||
        'Uncategorized';

      const matchesCategory =
        category === 'All Items' ||
        categoryName.toLowerCase() === category.toLowerCase();

      const matchesSearch =
        `${p.name} ${p.description || ''} ${categoryName}`
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [products, categories, category, search]);

  const total = cart.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );

  const sizeExtra = {
    Small: 0,
    Medium: 60,
    Large: 120
  };

  const crustExtra = {
    'Thin Crust': 0,
    'Regular Crust': 0,
    'Cheese Burst': 50
  };

  const toppingExtra = {
    'Extra Cheese': 25,
    Onion: 10,
    Capsicum: 10,
    Mushroom: 20,
    Jalapeno: 15,
    'Sweet Corn': 15,
    Paneer: 30,
    Olives: 20
  };

  const customPrice =
    Number(builderProduct?.price || 0) +
    sizeExtra[pizzaSize] +
    crustExtra[pizzaCrust] +
    pizzaToppings.reduce((n, t) => n + toppingExtra[t], 0);

  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  const add = (product) => {
    if (Number(product.stock) <= 0) {
      setNotice('This item is currently out of stock.');
      return;
    }

    setCart((old) => {
      const found = old.find((item) => item.id === product.id);

      if (found) {
        return old.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + 1,
                  Number(product.stock)
                )
              }
            : item
        );
      }

      return [...old, { ...product, quantity: 1 }];
    });

    setNotice(`${product.name} added to your cart.`);
  };

  const changeQty = (id, delta) => {
    setCart((old) =>
      old
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const checkout = async () => {
    if (!token) {
      setNotice('Please login or create an account to place your order.');
      onLogin?.('Customer');
      return;
    }

    if (!cart.length) {
      setNotice('Your cart is empty.');
      return;
    }

    setPlacing(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch(`${API}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(
          cart.map((item) => ({
            productId: item.productId || item.id,
            quantity: item.quantity,
            ...(item.customization || {})
          }))
        )
      });

      if (!response.ok) {
        throw new Error(await response.text());
      }

      setCart([]);
      setNotice('Your order has been placed successfully!');
      setPage('My Orders');

      await loadCatalog();
      await loadOrders();
    } catch (e) {
      setError(`Order could not be placed: ${e.message}`);
    } finally {
      setPlacing(false);
    }
  };

  const go = (name) => {
    setPage(name);
    setMobileOpen(false);
    setNotice('');
    setError('');

    if (name === 'Menu') {
      setTimeout(() => {
        document.getElementById('menu-section')?.scrollIntoView({
          behavior: 'smooth'
        });
      }, 100);
    }
  };

  return (
    <div className="storefront">
      <header className="store-header">
        <button
          className="store-brand"
          onClick={() => go('Home')}
          aria-label="Pizza Express home"
        >
          <span className="store-brand-mark">🍕</span>
          <span>Pizza<strong>Express</strong></span>
        </button>

        <button
          className="store-mobile-toggle"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X /> : <MenuIcon />}
        </button>

        <nav className={mobileOpen ? 'store-nav open' : 'store-nav'}>
          {[
            'Home',
            'Menu',
            'Build Pizza',
            ...(token ? ['My Orders'] : []),
            'Offers',
            'About',
            'Contact'
          ].map((item) => (
            <button
              key={item}
              className={page === item ? 'active' : ''}
              onClick={() => go(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="store-actions">
          <button
            className="store-icon-btn"
            aria-label="Search"
            onClick={() => {
              go('Menu');
              setTimeout(() => {
                document.getElementById('store-search')?.focus();
              }, 100);
            }}
          >
            <Search />
          </button>

          <button
            className="store-icon-btn cart-shortcut"
            aria-label="Shopping cart"
            onClick={() => go('Cart')}
          >
            <ShoppingCart />
            <i>{count}</i>
          </button>

          {token ? (
            <button className="store-login" onClick={onLogout}>
              <LogOut size={15} /> Logout
            </button>
          ) : (
            <button
              className="store-login"
              onClick={() => onLogin?.('Customer')}
            >
              Login
            </button>
          )}
        </div>
      </header>

      {notice && (
        <div className="store-notice">
          {notice}
          <button onClick={() => setNotice('')}>
            <X size={15} />
          </button>
        </div>
      )}

      {error && (
        <div className="store-error">
          {error}
          <button onClick={page === 'My Orders' ? loadOrders : loadCatalog}>
            Retry
          </button>
        </div>
      )}

      {page === 'Home' && (
        <>
          <section className="store-hero">
            <div className="hero-copy">
              <span className="eyebrow">
                HOT &amp; DELICIOUS <i />
              </span>

              <h1>
                Pizza Makes<br />
                Everything <em>Better!</em>
              </h1>

              <p>Fresh ingredients, great taste, always.</p>

              <div className="hero-buttons">
                <button className="red-cta" onClick={() => go('Menu')}>
                  Order Now <ArrowRight size={17} />
                </button>

                <button className="watch-link" onClick={() => go('About')}>
                  <span>▶</span> Our Story
                </button>
              </div>

              <div className="hero-rating">
                <span>★★★★★</span> Loved by pizza fans across the city
              </div>
            </div>

            <div
              className="hero-image"
              role="img"
              aria-label="Freshly baked pizza"
            />

            <div className="hero-stats">
              <div>
                <Truck />
                <span>
                  <b>Fast Delivery</b>
                  <small>Freshly prepared</small>
                </span>
              </div>

              <div>
                <ShieldCheck />
                <span>
                  <b>Secure Ordering</b>
                  <small>Safe checkout</small>
                </span>
              </div>

              <div>
                <Star />
                <span>
                  <b>Best Quality</b>
                  <small>Always delicious</small>
                </span>
              </div>
            </div>
          </section>

          <section className="store-featured" id="menu-section">
            <div className="store-section-heading">
              <div>
                <span className="eyebrow red-eyebrow">
                  FRESH FROM OUR KITCHEN
                </span>
                <h2>Popular on our menu</h2>
                <p>Made fresh. Delivered with love.</p>
              </div>

              <button className="text-cta" onClick={() => go('Menu')}>
                View full menu <ArrowRight size={16} />
              </button>
            </div>

            {loading ? (
              <div className="store-loading">Loading menu...</div>
            ) : (
              <div className="store-product-grid">
                {products.slice(0, 4).map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAdd={add}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {page === 'Menu' && (
        <section className="store-menu-page">
          <div className="store-section-heading">
            <div>
              <span className="eyebrow red-eyebrow">MADE FRESH FOR YOU</span>
              <h2>Our Menu</h2>
              <p>Delicious food, just a click away!</p>
            </div>

            <label className="store-search">
              <Search size={17} />
              <input
                id="store-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for items..."
              />
            </label>
          </div>

          <div className="menu-layout">
            <aside className="category-list">
              <h3>Categories</h3>

              {['All Items', ...categories.map((c) => c.name)].map((name) => (
                <button
                  key={name}
                  className={category === name ? 'selected' : ''}
                  onClick={() => setCategory(name)}
                >
                  {name === 'All Items' ? '▦' : '🍕'}
                  <span>{name}</span>
                </button>
              ))}
            </aside>

            <div className="menu-results">
              {loading ? (
                <div className="store-loading">Loading menu...</div>
              ) : filtered.length ? (
                <div className="store-product-grid">
                  {filtered.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onAdd={add}
                    />
                  ))}
                </div>
              ) : (
                <div className="store-empty">
                  <Pizza size={38} />
                  <h3>No menu items found</h3>
                  <p>
                    Add products from the admin dashboard or try another
                    category.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {page === 'Build Pizza' && (
        <section className="store-menu-page">
          <div className="store-section-heading">
            <div>
              <span className="eyebrow red-eyebrow">MAKE IT YOURS</span>
              <h2>Build Your Own Pizza</h2>
              <p>Choose your base, crust and favourite toppings.</p>
            </div>
          </div>

          <div className="pizza-builder">
            <div className="builder-preview">
              <img
                src={builderProduct ? getFoodImage(builderProduct) : foodFallbacks.pizza}
                alt="Pizza preview"
              />
              <span>Freshly baked, just your way</span>
            </div>

            <div className="builder-controls">
              <label>
                Pizza base
                <select
                  value={builderProduct?.id || ''}
                  onChange={(e) =>
                    setBuilderProduct(
                      products.find(
                        (p) => String(p.id) === e.target.value
                      ) || null
                    )
                  }
                >
                  <option value="">Choose a pizza base</option>

                  {products
                    .filter(
                      (p) => /pizza/i.test(p.name) && Number(p.stock) > 0
                    )
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {money(p.price)}
                      </option>
                    ))}
                </select>
              </label>

              <label>
                Size
                <select
                  value={pizzaSize}
                  onChange={(e) => setPizzaSize(e.target.value)}
                >
                  {Object.keys(sizeExtra).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>

              <label>
                Crust
                <select
                  value={pizzaCrust}
                  onChange={(e) => setPizzaCrust(e.target.value)}
                >
                  {Object.keys(crustExtra).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>

              <div className="builder-toppings">
                <b>Choose toppings</b>

                <div>
                  {Object.keys(toppingExtra).map((t) => (
                    <label key={t}>
                      <input
                        type="checkbox"
                        checked={pizzaToppings.includes(t)}
                        onChange={(e) =>
                          setPizzaToppings((old) =>
                            e.target.checked
                              ? [...old, t]
                              : old.filter((x) => x !== t)
                          )
                        }
                      />
                      {t} <small>+{money(toppingExtra[t])}</small>
                    </label>
                  ))}
                </div>
              </div>

              <div className="builder-total">
                <span>Custom pizza price</span>
                <strong>{money(customPrice)}</strong>
              </div>

              <button
                className="red-cta"
                disabled={!builderProduct}
                onClick={() => {
                  setCart((old) => [
                    ...old,
                    {
                      ...builderProduct,
                      id: `custom-${builderProduct.id}-${Date.now()}`,
                      productId: builderProduct.id,
                      price: customPrice,
                      quantity: 1,
                      customization: {
                        size: pizzaSize,
                        crust: pizzaCrust,
                        toppings: pizzaToppings
                      }
                    }
                  ]);

                  setNotice('Your custom pizza has been added to cart.');
                  go('Cart');
                }}
              >
                Add custom pizza to cart <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
      )}

      {page === 'Cart' && (
        <section className="store-cart-page">
          <div className="store-section-heading">
            <div>
              <span className="eyebrow red-eyebrow">YOUR ORDER</span>
              <h2>Your Cart</h2>
              <p>Review your items before checkout.</p>
            </div>

            <button className="text-cta" onClick={() => go('Menu')}>
              Continue shopping <ArrowRight size={16} />
            </button>
          </div>

          <div className="cart-checkout-grid">
            <div className="cart-items-panel">
              {cart.length ? (
                cart.map((item) => (
                  <div className="store-cart-row" key={item.id}>
                    <img src={getFoodImage(item)} alt={item.name} />

                    <div className="store-cart-name">
                      <b>{item.name}</b>
                      <span>{money(item.price)}</span>

                      {item.customization && (
                        <small>
                          {item.customization.size} · {item.customization.crust}
                          {' · '}
                          {item.customization.toppings.join(', ') ||
                            'No extra toppings'}
                        </small>
                      )}
                    </div>

                    <div className="store-qty">
                      <button onClick={() => changeQty(item.id, -1)}>
                        <Minus size={14} />
                      </button>
                      <b>{item.quantity}</b>
                      <button onClick={() => changeQty(item.id, 1)}>
                        <Plus size={14} />
                      </button>
                    </div>

                    <strong>{money(item.price * item.quantity)}</strong>

                    <button
                      className="remove-item"
                      onClick={() =>
                        setCart((old) =>
                          old.filter((x) => x.id !== item.id)
                        )
                      }
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="store-empty">
                  <ShoppingCart size={38} />
                  <h3>Your cart is empty</h3>
                  <p>Explore our menu and add something delicious.</p>
                  <button className="red-cta" onClick={() => go('Menu')}>
                    Explore Menu <ArrowRight size={16} />
                  </button>
                </div>
              )}
            </div>

            <aside className="checkout-panel">
              <h3>Checkout</h3>

              <label>
                Delivery Address
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter your delivery address"
                />
              </label>

              <div className="payment-info">
                <b>Payment Method</b>
                <p>Payment on delivery</p>
                <small>
                  Online payment can be enabled when a payment gateway is
                  configured.
                </small>
              </div>

              <div className="bill-line">
                <span>Subtotal</span>
                <b>{money(total)}</b>
              </div>

              <div className="bill-line">
                <span>Delivery Charges</span>
                <b>{cart.length ? '₹40' : '₹0'}</b>
              </div>

              <div className="bill-total">
                <span>Total Amount</span>
                <strong>{money(total + (cart.length ? 40 : 0))}</strong>
              </div>

              <button
                className="red-cta checkout-button"
                disabled={!cart.length || placing}
                onClick={checkout}
              >
                {placing
                  ? 'Placing order...'
                  : token
                    ? 'Place Order'
                    : 'Login to Checkout'}
                <ArrowRight size={17} />
              </button>

              <small className="secure-note">
                <ShieldCheck size={14} /> Secure order processing
              </small>
            </aside>
          </div>
        </section>
      )}

      {page === 'My Orders' && token && (
        <section className="store-menu-page">
          <div className="store-section-heading">
            <div>
              <span className="eyebrow red-eyebrow">ORDER HISTORY</span>
              <h2>My Orders</h2>
              <p>Track your recent orders and delivery progress.</p>
            </div>

            <button className="text-cta" onClick={loadOrders}>
              <PackageCheck size={16} /> Refresh Orders
            </button>
          </div>

          {orders.length ? (
            <div className="store-orders">
              {orders.map((o) => {
                const currentStage = ORDER_STAGES.indexOf(o.status);

                return (
                  <div key={o.id} className="customer-order-card">
                    <div className="customer-order-heading">
                      <span>Order #{o.id}</span>
                      <b>{money(o.total)}</b>
                      <em>{o.status}</em>
                    </div>

                    <div className="order-progress">
                      {ORDER_STAGES.map((stage, i) => (
                        <span
                          className={
                            currentStage >= i ? 'done' : ''
                          }
                          key={stage}
                        >
                          {ORDER_LABELS[i]}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="store-empty">
              <ClipboardList size={38} />
              <h3>No orders yet</h3>
              <p>Your placed orders will appear here.</p>
              <button className="red-cta" onClick={() => go('Menu')}>
                Explore Menu <ArrowRight size={16} />
              </button>
            </div>
          )}
        </section>
      )}

      {['Offers', 'About', 'Contact'].includes(page) && (
        <section className="store-info-page">
          <span className="eyebrow red-eyebrow">PIZZA EXPRESS</span>

          <h2>
            {page === 'Offers'
              ? 'Fresh deals, made for sharing.'
              : page === 'About'
                ? 'Good food brings people together.'
                : 'We would love to hear from you.'}
          </h2>

          <p>
            {page === 'Offers'
              ? 'Explore our menu for freshly prepared favourites and seasonal specials.'
              : page === 'About'
                ? 'We believe great pizza starts with fresh ingredients, careful preparation and a little extra love.'
                : 'For order support, please contact your store administrator.'}
          </p>

          <button className="red-cta" onClick={() => go('Menu')}>
            Explore Menu <ArrowRight size={16} />
          </button>
        </section>
      )}

      <footer className="store-footer">
        <div className="store-footer-brand">
          <span>🍕</span>
          <b>Pizza Express</b>
        </div>

        <p>Fresh ingredients. Great taste. Always.</p>

        <span>© 2026 Retail Ordering &amp; Inventory Management System</span>

        <button
          className="store-admin-link"
          onClick={() => onLogin?.('Admin')}
        >
          Admin Portal
        </button>
      </footer>
    </div>
  );
}

function ProductCard({ product, onAdd }) {
  const categoryName = product.category?.name || 'Freshly made';

  return (
    <article className="store-product-card">
      <div className="store-product-image">
        <img
          src={getFoodImage(product)}
          alt={product.name}
          loading="lazy"
        />
        <span className="product-fresh-tag">Fresh</span>
      </div>

      <div className="store-product-info">
        <span>{categoryName}</span>
        <h3>{product.name}</h3>
        <p>
          {product.description ||
            'Prepared fresh with quality ingredients.'}
        </p>

        <div className="store-product-bottom">
          <strong>{money(product.price)}</strong>

          <button
            disabled={Number(product.stock) <= 0}
            onClick={() => onAdd(product)}
          >
            <Plus size={15} /> Add
          </button>
        </div>
      </div>
    </article>
  );
}
