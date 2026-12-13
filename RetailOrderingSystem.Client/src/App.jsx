
import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard, Package, ShoppingCart, Users, Tags,
  BarChart3, Bell, Search, Plus, ArrowUpRight, Menu, X,
  AlertTriangle, Truck, CircleDollarSign, ChevronDown,
  Filter, Pencil, Trash2, Download, Boxes, Clock3, LogOut,
  Minus, User, ShoppingBag, ArrowLeft, RefreshCw, Save,
  Settings, Eye, TrendingUp, CheckCircle, XCircle, Pizza
} from "lucide-react";

import Storefront from "./Storefront.jsx";

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis,
  CartesianGrid, Tooltip, PieChart, Pie, Cell
} from "recharts";

const API = "http://localhost:5000/api";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Products", icon: Package },
  { name: "Categories", icon: Tags },
  { name: "Orders", icon: ShoppingCart },
  { name: "Customers", icon: Users },
  { name: "Inventory", icon: Boxes },
  { name: "Reports", icon: BarChart3 }
];

const ORDER_STATUSES = [
  { value: "Placed", label: "Pending" },
  { value: "Preparing", label: "Processing" },
  { value: "OutForDelivery", label: "Shipped" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" }
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(amount) || 0);

const getStatus = (stock) =>
  stock <= 0 ? "Out of Stock" :
  stock <= 10 ? "Low Stock" : "In Stock";

const mapProduct = (product) => ({
  ...product,
  category: product.category?.name || "Uncategorized",
  status: getStatus(Number(product.stock || 0))
});

const displayOrderStatus = (status) => {
  const found = ORDER_STATUSES.find((item) => item.value === status);
  return found?.label || status || "Pending";
};

const rawOrderStatus = (status) => {
  const found = ORDER_STATUSES.find((item) => item.label === status);
  return found?.value || status || "Placed";
};

const getOrderDate = (order) => order.date || order.createdAt || null;

const readError = async (response) => {
  const text = await response.text();
  if (!text) return `Request failed (${response.status})`;
  try {
    const data = JSON.parse(text);
    return data.message || data.title || text;
  } catch {
    return text;
  }
};

function Status({ value }) {
  const className = String(value || "")
    .toLowerCase()
    .replaceAll(" ", "-");

  return <span className={`status status-${className}`}>{value || "Unknown"}</span>;
}

function EmptyState({ icon: Icon = Package, title, description }) {
  return (
    <div className="empty-state">
      <Icon size={34} />
      <strong>{title}</strong>
      {description && <span>{description}</span>}
    </div>
  );
}

function Modal({ title, description, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="product-modal" onClick={(event) => event.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <h3>{title}</h3>
            {description && <p>{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

// CUSTOMER SHOPPING INTERFACE
function CustomerApp({ token, customerName, onLogout }) {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [page, setPage] = useState("Shop");
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  const loadProducts = async () => {
    try {
      setError("");
      const response = await fetch(`${API}/products`);
      if (!response.ok) throw new Error(await readError(response));
      const data = await response.json();
      setProducts(data.map(mapProduct));
    } catch (error) {
      setError(error.message);
    }
  };

  const loadMyOrders = async () => {
    try {
      const response = await fetch(`${API}/orders/mine`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error(await readError(response));
      setOrders(await response.json());
    } catch (error) {
      setError("Orders load nahi hue: " + error.message);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  useEffect(() => {
    if (page === "My Orders") loadMyOrders();
  }, [page]);

  const addToCart = (product) => {
    if (product.stock <= 0) {
      setMessage("This product is out of stock.");
      return;
    }

    setCart((oldCart) => {
      const existing = oldCart.find((item) => item.id === product.id);

      if (existing) {
        if (existing.quantity >= product.stock) {
          setMessage("Available stock limit reached.");
          return oldCart;
        }
        return oldCart.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...oldCart, { ...product, quantity: 1 }];
    });

    setMessage(`${product.name} added to cart.`);
  };

  const updateQuantity = (id, change) => {
    setCart((oldCart) =>
      oldCart
        .map((item) => {
          if (item.id !== id) return item;
          const quantity = item.quantity + change;
          if (quantity > item.stock) {
            setMessage("Available stock limit reached.");
            return item;
          }
          return { ...item, quantity };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity, 0
  );

  const placeOrder = async () => {
    if (!cart.length) {
      setMessage("Your cart is empty.");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/orders`, {
        method: "POST",
        headers,
        body: JSON.stringify(
          cart.map((item) => ({
            productId: item.id,
            quantity: item.quantity
          }))
        )
      });

      if (!response.ok) throw new Error(await readError(response));

      setCart([]);
      setMessage("Order placed successfully!");
      await loadProducts();
      await loadMyOrders();
      setPage("My Orders");
    } catch (error) {
      setError("Order failed: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const customerNav = (label, Icon) => (
    <button
      className={`customer-nav-button ${page === label ? "selected" : ""}`}
      onClick={() => {
        setPage(label);
        setMessage("");
        setError("");
      }}
    >
      <Icon size={17} />
      {label === "Cart" ? `My Cart${cart.length ? ` (${cart.length})` : ""}` : label}
    </button>
  );

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.category}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="customer-app">
      <header className="customer-header">
        <div className="customer-brand">
          <div className="brand-mark"><Pizza size={22} /></div>
          <strong>Pizza<span>Hub</span></strong>
        </div>

        <nav className="customer-nav">
          {customerNav("Shop", Package)}
          {customerNav("Cart", ShoppingCart)}
          {customerNav("My Orders", ShoppingBag)}
        </nav>

        <div className="customer-account">
          <span>Hi, {customerName}</span>
          <button className="outline-btn" onClick={onLogout}>
            <LogOut size={16} /> Logout
          </button>
        </div>
      </header>

      <main className="customer-main">
        <div className="customer-page-heading">
          <div>
            <span className="welcome-label">PIZZAHUB / CUSTOMER PORTAL</span>
            <h1>{page === "Shop" ? "Explore Products" : page}</h1>
            <p>
              {page === "Shop"
                ? "Discover products and shop your favourites."
                : page === "Cart"
                ? "Review your items before placing your order."
                : "View your previous orders and their status."}
            </p>
          </div>
          {page === "Shop" && (
            <div className="search-box customer-search">
              <Search size={17} />
              <input
                placeholder="Search products..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          )}
        </div>

        {message && <div className="notice success-notice">{message}</div>}
        {error && <div className="notice error-notice">{error}</div>}

        {page === "Shop" && (
          <>
            {filteredProducts.length ? (
              <div className="customer-product-grid">
                {filteredProducts.map((product) => (
                  <article className="customer-product-card" key={product.id}>
                    {product.imageUrl ? (
                      <img src={product.imageUrl} alt={product.name} />
                    ) : (
                      <div className="customer-product-placeholder">
                        <Package size={42} />
                      </div>
                    )}
                    <div className="customer-product-info">
                      <span className="muted-cell">{product.category}</span>
                      <h3>{product.name}</h3>
                      <p>{product.description || "Quality product from PizzaHub."}</p>
                      <div className="customer-product-price">
                        <strong>{formatCurrency(product.price)}</strong>
                        <span className={product.stock > 0 ? "stock-available" : "stock-unavailable"}>
                          {product.stock > 0 ? `${product.stock} available` : "Out of stock"}
                        </span>
                      </div>
                      <button
                        className="primary-btn customer-add-button"
                        disabled={product.stock <= 0}
                        onClick={() => addToCart(product)}
                      >
                        <Plus size={16} /> Add to Cart
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState icon={Package} title="No products found" description="Try another search or check back later." />
            )}
          </>
        )}

        {page === "Cart" && (
          <section className="content-card customer-cart-card">
            {!cart.length ? (
              <EmptyState icon={ShoppingCart} title="Your cart is empty" description="Explore products and add items to your cart." />
            ) : (
              <>
                {cart.map((item) => (
                  <div className="cart-row" key={item.id}>
                    <div className="cart-product-info">
                      {item.imageUrl
                        ? <img src={item.imageUrl} alt={item.name} />
                        : <div className="cart-placeholder"><Package size={22} /></div>}
                      <div>
                        <strong>{item.name}</strong>
                        <span>{formatCurrency(item.price)} each</span>
                      </div>
                    </div>
                    <div className="cart-controls">
                      <button className="icon-btn" onClick={() => updateQuantity(item.id, -1)}><Minus size={16} /></button>
                      <strong>{item.quantity}</strong>
                      <button className="icon-btn" onClick={() => updateQuantity(item.id, 1)}><Plus size={16} /></button>
                      <strong>{formatCurrency(item.price * item.quantity)}</strong>
                      <button className="icon-btn danger-icon" onClick={() => setCart((old) => old.filter((x) => x.id !== item.id))}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="cart-total-row">
                  <div>
                    <span className="muted-cell">Total Amount</span>
                    <h2>{formatCurrency(cartTotal)}</h2>
                  </div>
                  <button className="primary-btn" disabled={loading} onClick={placeOrder}>
                    {loading ? "Placing Order..." : "Place Order"}
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {page === "My Orders" && (
          <section className="content-card">
            <div className="section-heading">
              <div>
                <h3>My Order History</h3>
                <p>Your orders and their latest status.</p>
              </div>
              <button className="outline-btn" onClick={loadMyOrders}>
                <RefreshCw size={16} /> Refresh
              </button>
            </div>
            {orders.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Order ID</th><th>Date</th><th>Amount</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => (
                      <tr key={order.id}>
                        <td className="bold-cell">ORD-{String(order.id).padStart(4, "0")}</td>
                        <td>{getOrderDate(order) ? new Date(getOrderDate(order)).toLocaleDateString("en-IN") : "-"}</td>
                        <td>{formatCurrency(order.total)}</td>
                        <td><Status value={displayOrderStatus(order.status)} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={ShoppingBag} title="No orders yet" description="Your placed orders will appear here." />
            )}
          </section>
        )}
      </main>

      <footer className="customer-footer">© 2026 PizzaHub · Pizza Ordering</footer>
    </div>
  );
}

// MAIN APPLICATION
function App() {
  const [token, setToken] = useState(() => localStorage.getItem("retailToken") || "");
  const [role, setRole] = useState(() => localStorage.getItem("retailRole") || "");
  const [adminName, setAdminName] = useState(() => localStorage.getItem("retailAdmin") || "Admin");

  const [authMode, setAuthMode] = useState("choose");
  const [authVisible, setAuthVisible] = useState(false);
  const [loginRole, setLoginRole] = useState("Admin");
  const [isRegister, setIsRegister] = useState(false);
  const [loginData, setLoginData] = useState({
    email: "admin@retail.com",
    password: "Admin@123",
    name: ""
  });
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customersError, setCustomersError] = useState("");
  const [apiError, setApiError] = useState("");

  const [activePage, setActivePage] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [showProductForm, setShowProductForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newProduct, setNewProduct] = useState({
    name: "", description: "", categoryId: "", price: "", stock: "", imageUrl: ""
  });

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [categoryName, setCategoryName] = useState("");

  const [stockProduct, setStockProduct] = useState(null);
  const [stockValue, setStockValue] = useState("");
  const [saving, setSaving] = useState(false);

  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  };

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [activePage]);

  const loadData = async () => {
    try {
      setApiError("");
      const [productResponse, categoryResponse] = await Promise.all([
        fetch(`${API}/products`),
        fetch(`${API}/categories`)
      ]);

      if (!productResponse.ok) throw new Error(await readError(productResponse));
      if (!categoryResponse.ok) throw new Error(await readError(categoryResponse));

      const [productData, categoryData] = await Promise.all([
        productResponse.json(),
        categoryResponse.json()
      ]);

      setProducts(productData.map(mapProduct));
      setCategories(categoryData);
    } catch (error) {
      setApiError(error.message || "Could not load database data.");
    }
  };

  const loadOrders = async () => {
    if (!token || role !== "Admin") return;

    try {
      const response = await fetch(`${API}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error(await readError(response));

      const data = await response.json();
      setOrders(data.map((order) => ({
        ...order,
        displayId: `#ORD-${String(order.id).padStart(4, "0")}`,
        customerName: order.customer || "Customer",
        displayDate: getOrderDate(order)
          ? new Date(getOrderDate(order)).toLocaleDateString("en-IN")
          : "-",
        displayStatus: displayOrderStatus(order.status),
        amount: Number(order.amount ?? order.total ?? 0)
      })));
    } catch (error) {
      setApiError("Orders loading failed: " + error.message);
    }
  };

  const loadCustomers = async () => {
    if (!token || role !== "Admin") return;

    setCustomersLoading(true);
    setCustomersError("");

    try {
      const response = await fetch(`${API}/customers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error(await readError(response));
      setCustomers(await response.json());
    } catch (error) {
      setCustomersError("Customers load nahi hue: " + error.message);
    } finally {
      setCustomersLoading(false);
    }
  };

  useEffect(() => {
    if (token && role === "Admin") {
      loadData();
      loadOrders();
      loadCustomers();
    } else {
      loadData();
      setOrders([]);
      setCustomers([]);
    }
  }, [token, role]);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    setLoginError("");

    try {
      const endpoint = isRegister ? "register" : "login";
      const body = isRegister
        ? { name: loginData.name, email: loginData.email, password: loginData.password }
        : { email: loginData.email, password: loginData.password };

      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      if (!response.ok) throw new Error(await readError(response));
      const data = await response.json();

      if (loginRole === "Admin" && data.role !== "Admin") {
        throw new Error("This is not an Admin account. Select Customer Login.");
      }
      if (loginRole === "Customer" && data.role === "Admin") {
        throw new Error("Please use Admin Login for this account.");
      }

      localStorage.setItem("retailToken", data.token);
      localStorage.setItem("retailRole", data.role);
      localStorage.setItem("retailAdmin", data.name);

      setToken(data.token);
      setRole(data.role);
      setAdminName(data.name);
      setAuthMode("choose");
      setAuthVisible(false);
      setLoginError("");
    } catch (error) {
      setLoginError(error.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("retailToken");
    localStorage.removeItem("retailRole");
    localStorage.removeItem("retailAdmin");
    setToken("");
    setRole("");
    setAdminName("Admin");
    setProducts([]);
    setCategories([]);
    setOrders([]);
    setCustomers([]);
    setCustomersError("");
    setApiError("");
    setAuthMode("choose");
    setIsRegister(false);
    setLoginData({ email: "", password: "", name: "" });
    setActivePage("Dashboard");
  };

  const emptyProduct = {
    name: "", description: "", categoryId: "",
    price: "", stock: "", imageUrl: ""
  };

  const openAddProduct = () => {
    setEditingId(null);
    setNewProduct({
      ...emptyProduct,
      categoryId: categories.length ? String(categories[0].id) : ""
    });
    setShowProductForm(true);
  };

  const openEditProduct = (product) => {
    setEditingId(product.id);
    setNewProduct({
      name: product.name || "",
      description: product.description || "",
      categoryId: String(product.categoryId || ""),
      price: String(product.price ?? ""),
      stock: String(product.stock ?? ""),
      imageUrl: product.imageUrl || ""
    });
    setShowProductForm(true);
  };

  const saveProduct = async (event) => {
    event.preventDefault();

    const payload = {
      name: newProduct.name.trim(),
      description: newProduct.description,
      price: Number(newProduct.price),
      stock: Number(newProduct.stock),
      imageUrl: newProduct.imageUrl,
      categoryId: Number(newProduct.categoryId)
    };

    setSaving(true);
    try {
      const isEditing = editingId !== null;
      const response = await fetch(
        isEditing ? `${API}/products/${editingId}` : `${API}/products`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: authHeaders,
          body: JSON.stringify(payload)
        }
      );
      if (!response.ok) throw new Error(await readError(response));

      await loadData();
      setShowProductForm(false);
      setEditingId(null);
      alert(isEditing ? "Product updated successfully!" : "Product added successfully!");
    } catch (error) {
      alert("Product save failed: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteProduct = async (id) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;

    try {
      const response = await fetch(`${API}/products/${id}`, {
        method: "DELETE",
        headers: authHeaders
      });
      if (!response.ok) throw new Error(await readError(response));
      await loadData();
      alert("Product deleted successfully!");
    } catch (error) {
      alert("Delete failed: " + error.message);
    }
  };

  // CATEGORY MANAGEMENT
  const openAddCategory = () => {
    setEditingCategoryId(null);
    setCategoryName("");
    setShowCategoryForm(true);
  };

  const openEditCategory = (category) => {
    setEditingCategoryId(category.id);
    setCategoryName(category.name);
    setShowCategoryForm(true);
  };

  const saveCategory = async (event) => {
    event.preventDefault();
    setSaving(true);

    try {
      const isEditing = editingCategoryId !== null;
      const response = await fetch(
        isEditing
          ? `${API}/categories/${editingCategoryId}`
          : `${API}/categories`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: authHeaders,
          body: JSON.stringify({ name: categoryName.trim() })
        }
      );

      if (!response.ok) throw new Error(await readError(response));

      await loadData();
      setShowCategoryForm(false);
      setCategoryName("");
      setEditingCategoryId(null);
      alert(isEditing ? "Category updated successfully!" : "Category added successfully!");
    } catch (error) {
      alert("Category save failed: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteCategory = async (id) => {
    if (!window.confirm("Delete this category? Categories containing products cannot be deleted.")) return;

    try {
      const response = await fetch(`${API}/categories/${id}`, {
        method: "DELETE",
        headers: authHeaders
      });
      if (!response.ok) throw new Error(await readError(response));
      await loadData();
      alert("Category deleted successfully!");
    } catch (error) {
      alert("Category delete failed: " + error.message);
    }
  };

  // ORDER STATUS MANAGEMENT
  const updateOrderStatus = async (orderId, newStatus) => {
    if (!newStatus) return;

    try {
      const response = await fetch(`${API}/orders/${orderId}/status`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(newStatus)
      });

      if (!response.ok) throw new Error(await readError(response));
      await loadOrders();
      alert("Order status updated successfully!");
    } catch (error) {
      alert("Status update failed: " + error.message);
    }
  };

  // INVENTORY STOCK MANAGEMENT
  const openStockEditor = (product) => {
    setStockProduct(product);
    setStockValue(String(product.stock));
  };

  const saveStock = async (event) => {
    event.preventDefault();
    if (!stockProduct) return;

    const categoryId = Number(
      stockProduct.categoryId ||
      categories.find((category) => category.name === stockProduct.category)?.id
    );

    const payload = {
      name: stockProduct.name,
      description: stockProduct.description || "",
      price: Number(stockProduct.price),
      stock: Number(stockValue),
      imageUrl: stockProduct.imageUrl || "",
      categoryId
    };

    setSaving(true);
    try {
      const response = await fetch(`${API}/products/${stockProduct.id}`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(payload)
      });
      if (!response.ok) throw new Error(await readError(response));

      await loadData();
      setStockProduct(null);
      alert("Stock quantity updated successfully!");
    } catch (error) {
      alert("Stock update failed: " + error.message);
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.category} ${product.id}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const filteredOrders = orders.filter((order) =>
    `${order.displayId} ${order.customerName} ${order.displayStatus}`
      .toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = orders.reduce((sum, order) => sum + order.amount, 0);
  const lowStockProducts = products.filter((product) => product.stock <= 10);
  const outOfStockProducts = products.filter((product) => product.stock <= 0);

  const stats = [
    {
      title: "Total Revenue",
      value: formatCurrency(totalRevenue),
      subtitle: "From loaded orders",
      icon: CircleDollarSign,
      color: "blue"
    },
    {
      title: "Total Orders",
      value: String(orders.length),
      subtitle: "Live database",
      icon: ShoppingCart,
      color: "purple"
    },
    {
      title: "Total Customers",
      value: String(customers.length),
      subtitle: "Registered accounts",
      icon: Users,
      color: "orange"
    },
    {
      title: "Total Products",
      value: String(products.length),
      subtitle: "Live database",
      icon: Package,
      color: "green"
    }
  ];

  const salesData = useMemo(() => {
    const days = [];
    for (let offset = 6; offset >= 0; offset--) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);

      const key = date.toLocaleDateString("en-CA");
      const sales = orders.reduce((sum, order) => {
        const rawDate = getOrderDate(order);
        if (!rawDate) return sum;
        const orderDate = new Date(rawDate);
        const orderKey = [
          orderDate.getFullYear(),
          String(orderDate.getMonth() + 1).padStart(2, "0"),
          String(orderDate.getDate()).padStart(2, "0")
        ].join("-");
        return orderKey === key ? sum + order.amount : sum;
      }, 0);

      days.push({
        day: date.toLocaleDateString("en-IN", { weekday: "short" }),
        sales
      });
    }
    return days;
  }, [orders]);

  const orderStatusData = [
    { name: "Delivered", value: orders.filter((o) => o.displayStatus === "Delivered").length, color: "#19b68a" },
    { name: "Processing", value: orders.filter((o) => o.displayStatus === "Processing").length, color: "#4169e1" },
    { name: "Pending", value: orders.filter((o) => o.displayStatus === "Pending").length, color: "#f5a742" },
    { name: "Shipped", value: orders.filter((o) => o.displayStatus === "Shipped").length, color: "#9165d8" },
    { name: "Cancelled", value: orders.filter((o) => o.displayStatus === "Cancelled").length, color: "#e26a6a" }
  ].filter((item) => item.value > 0);

  const renderTable = (headers, rows) => (
    <div className="table-wrap">
      <table>
        <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );

  const renderProducts = () => (
    <section className="content-card">
      <div className="section-heading">
        <div>
          <h3>Product Management</h3>
          <p>Manage your product catalogue, pricing and stock.</p>
        </div>
        <button className="primary-btn" onClick={openAddProduct}>
          <Plus size={17} /> Add Product
        </button>
      </div>

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={17} />
          <input placeholder="Search products..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        <button className="outline-btn" onClick={loadData}><RefreshCw size={16} /> Refresh</button>
      </div>

      {apiError && <div className="notice error-notice">{apiError}</div>}

      {filteredProducts.length ? renderTable(
        ["Photo", "Product ID", "Product Name", "Category", "Price", "Stock", "Status", "Action"],
        filteredProducts.map((product) => (
          <tr key={product.id}>
            <td>
              {product.imageUrl
                ? <img className="table-product-image" src={product.imageUrl} alt={product.name} />
                : <div className="table-image-placeholder"><Package size={20} /></div>}
            </td>
            <td>PRD-{String(product.id).padStart(3, "0")}</td>
            <td className="bold-cell">{product.name}</td>
            <td>{product.category}</td>
            <td>{formatCurrency(product.price)}</td>
            <td>{product.stock}</td>
            <td><Status value={product.status} /></td>
            <td>
              <div className="action-buttons">
                <button title="Edit product" onClick={() => openEditProduct(product)}><Pencil size={16} /></button>
                <button title="Delete product" onClick={() => deleteProduct(product.id)}><Trash2 size={16} /></button>
              </div>
            </td>
          </tr>
        ))
      ) : <EmptyState icon={Package} title="No products found" description="Add a product or change your search." />}
    </section>
  );

  const renderCategories = () => (
    <section className="content-card">
      <div className="section-heading">
        <div>
          <h3>Category Management</h3>
          <p>Create and organise product categories.</p>
        </div>
        <button className="primary-btn" onClick={openAddCategory}>
          <Plus size={17} /> Add Category
        </button>
      </div>

      {apiError && <div className="notice error-notice">{apiError}</div>}

      {categories.length ? (
        <div className="category-grid">
          {categories.map((category) => {
            const count = products.filter((product) => Number(product.categoryId) === Number(category.id)).length;
            return (
              <article className="category-item" key={category.id}>
                <div className="category-card-top">
                  <div className="category-icon"><Tags size={22} /></div>
                  <div className="action-buttons">
                    <button title="Edit category" onClick={() => openEditCategory(category)}><Pencil size={16} /></button>
                    <button title="Delete category" onClick={() => deleteCategory(category.id)}><Trash2 size={16} /></button>
                  </div>
                </div>
                <strong>{category.name}</strong>
                <span>{category.productCount ?? count} products</span>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState icon={Tags} title="No categories available" description="Add your first category to organise products." />
      )}
    </section>
  );

  const renderOrders = () => (
    <section className="content-card">
      <div className="section-heading">
        <div>
          <h3>Order Management</h3>
          <p>Track orders and update their delivery status.</p>
        </div>
        <button className="outline-btn" onClick={loadOrders}><RefreshCw size={16} /> Refresh Orders</button>
      </div>

      <div className="table-toolbar">
        <div className="search-box">
          <Search size={17} />
          <input placeholder="Search orders..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
      </div>

      {filteredOrders.length ? renderTable(
        ["Order ID", "Customer", "Order Date", "Amount", "Status", "Update Status"],
        filteredOrders.map((order) => (
          <tr key={order.id}>
            <td className="bold-cell">{order.displayId}</td>
            <td>{order.customerName}</td>
            <td>{order.displayDate}</td>
            <td>{formatCurrency(order.amount)}</td>
            <td><Status value={order.displayStatus} /></td>
            <td>
              <select
                className="status-select"
                value={rawOrderStatus(order.status)}
                onChange={(event) => updateOrderStatus(order.id, event.target.value)}
                aria-label={`Update status for ${order.displayId}`}
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>{status.label}</option>
                ))}
              </select>
            </td>
          </tr>
        ))
      ) : (
        <EmptyState icon={ShoppingCart} title="No orders found" description="Customer orders will appear here after checkout." />
      )}
    </section>
  );

  const renderCustomers = () => (
    <section className="content-card">
      <div className="section-heading">
        <div>
          <h3>Customer Management</h3>
          <p>Registered customer accounts and order activity.</p>
        </div>
        <button className="outline-btn" onClick={loadCustomers} disabled={customersLoading}>
          <RefreshCw size={16} /> {customersLoading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {customersError && <div className="notice error-notice">{customersError}</div>}

      <div className="customer-summary-card">
        <div className="stat-icon orange"><Users size={21} /></div>
        <div><span>Total Customers</span><strong>{customers.length}</strong></div>
      </div>

      {customersLoading ? (
        <EmptyState icon={Users} title="Loading customers..." />
      ) : customers.length ? renderTable(
        ["Customer ID", "Customer Name", "Email Address", "Role", "Total Orders"],
        customers.map((customer) => (
          <tr key={customer.id}>
            <td>CUS-{String(customer.id).padStart(3, "0")}</td>
            <td className="bold-cell">{customer.name}</td>
            <td>{customer.email}</td>
            <td><Status value={customer.role} /></td>
            <td>{customer.orderCount}</td>
          </tr>
        ))
      ) : <EmptyState icon={Users} title="No registered customers" description="New customer registrations will appear here." />}
    </section>
  );

  const renderDashboard = () => (
    <>
      <div className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article className="stat-card" key={stat.title}>
              <div className="stat-top">
                <span>{stat.title}</span>
                <div className={`stat-icon ${stat.color}`}><Icon size={21} /></div>
              </div>
              <h2>{stat.value}</h2>
              <div className="stat-bottom"><span>{stat.subtitle}</span><span>Overview</span></div>
            </article>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <section className="content-card">
          <div className="section-heading">
            <div><h3>Sales Overview</h3><p>Sales from orders created in the last 7 days</p></div>
            <span className="live-label">LIVE DATA</span>
          </div>
          <div className="chart-area">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesData}>
                <defs>
                  <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4169e1" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#4169e1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="day" />
                <YAxis tickFormatter={(value) => `₹${value}`} />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Area type="monotone" dataKey="sales" stroke="#4169e1" strokeWidth={3} fill="url(#salesGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          {!orders.length && <p className="chart-note">No orders have been recorded yet. Sales will appear after customers place orders.</p>}
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div><h3>Order Status</h3><p>Current order distribution</p></div>
          </div>
          <div className="donut-wrap">
            {orderStatusData.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={orderStatusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={86} paddingAngle={3}>
                    {orderStatusData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <EmptyState icon={ShoppingCart} title="No orders yet" />}
            <div className="donut-center"><strong>{orders.length}</strong><span>Total Orders</span></div>
          </div>
          <div className="legend-list">
            {[
              ["Delivered", "#19b68a"],
              ["Processing", "#4169e1"],
              ["Pending", "#f5a742"],
              ["Shipped", "#9165d8"],
              ["Cancelled", "#e26a6a"]
            ].map(([label, color]) => (
              <div key={label}><i style={{ background: color }} />{label}<strong>{orders.filter((order) => order.displayStatus === label).length}</strong></div>
            ))}
          </div>
        </section>
      </div>

      <div className="dashboard-grid bottom-grid">
        <section className="content-card">
          <div className="section-heading">
            <div><h3>Recent Orders</h3><p>Latest customer transactions</p></div>
            <button className="text-btn" onClick={() => setActivePage("Orders")}>View all <ArrowUpRight size={15} /></button>
          </div>
          {orders.length ? renderTable(
            ["Order ID", "Customer", "Amount", "Status"],
            orders.slice(0, 5).map((order) => (
              <tr key={order.id}>
                <td className="bold-cell">{order.displayId}</td>
                <td>{order.customerName}</td>
                <td>{formatCurrency(order.amount)}</td>
                <td><Status value={order.displayStatus} /></td>
              </tr>
            ))
          ) : <EmptyState icon={ShoppingCart} title="No orders available" description="Recent orders will appear here." />}
        </section>

        <section className="content-card">
          <div className="section-heading">
            <div><h3>Low Stock Alerts</h3><p>Products that need attention</p></div>
            <AlertTriangle size={19} color="#e79a36" />
          </div>
          {lowStockProducts.length ? lowStockProducts.slice(0, 5).map((product) => (
            <div className="stock-item" key={product.id}>
              <div className="stock-product">
                <div className="stock-symbol"><Package size={18} /></div>
                <div><strong>{product.name}</strong><span>PRD-{String(product.id).padStart(3, "0")}</span></div>
              </div>
              <span className="stock-count">{product.stock} left</span>
            </div>
          )) : <EmptyState icon={CheckCircle} title="Stock looks good" description="No low-stock products right now." />}
          <button className="text-btn stock-link" onClick={() => setActivePage("Inventory")}>View inventory <ArrowUpRight size={15} /></button>
        </section>
      </div>
    </>
  );

  const renderInventory = () => (
    <section className="content-card">
      <div className="section-heading">
        <div><h3>Inventory Management</h3><p>Monitor available stock and update product quantities.</p></div>
        <button className="outline-btn" onClick={loadData}><RefreshCw size={16} /> Refresh</button>
      </div>

      <div className="inventory-summary">
        <div><span>Total Products</span><strong>{products.length}</strong></div>
        <div><span>Low Stock</span><strong>{lowStockProducts.length}</strong></div>
        <div><span>Out of Stock</span><strong>{outOfStockProducts.length}</strong></div>
      </div>

      {renderTable(
        ["Product", "Category", "Available Stock", "Stock Status", "Action"],
        products.map((product) => (
          <tr key={product.id}>
            <td className="bold-cell">{product.name}</td>
            <td>{product.category}</td>
            <td>{product.stock}</td>
            <td><Status value={product.status} /></td>
            <td><button className="outline-btn compact-btn" onClick={() => openStockEditor(product)}><Pencil size={14} /> Update Stock</button></td>
          </tr>
        ))
      )}
      {!products.length && <EmptyState icon={Boxes} title="No inventory records" description="Add products to start tracking stock." />}
    </section>
  );

  const renderReports = () => {
    const delivered = orders.filter((order) => order.displayStatus === "Delivered").length;
    const cancelled = orders.filter((order) => order.displayStatus === "Cancelled").length;
    const pending = orders.filter((order) => order.displayStatus === "Pending").length;
    const averageOrder = orders.length ? totalRevenue / orders.length : 0;

    const monthlyReports = {};
    orders.forEach((order) => {
      const rawDate = getOrderDate(order);
      if (!rawDate) return;
      const date = new Date(rawDate);
      const month = date.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
      if (!monthlyReports[month]) monthlyReports[month] = { month, revenue: 0, orders: 0 };
      monthlyReports[month].revenue += order.amount;
      monthlyReports[month].orders += 1;
    });

    const monthlyRows = Object.values(monthlyReports).reverse();

    return (
      <>
        <div className="stats-grid">
          <div className="stat-card"><div className="stat-top"><span>Total Revenue</span><div className="stat-icon blue"><CircleDollarSign size={21} /></div></div><h2>{formatCurrency(totalRevenue)}</h2><div className="stat-bottom">Based on loaded orders</div></div>
          <div className="stat-card"><div className="stat-top"><span>Average Order Value</span><div className="stat-icon purple"><TrendingUp size={21} /></div></div><h2>{formatCurrency(averageOrder)}</h2><div className="stat-bottom">Revenue ÷ total orders</div></div>
          <div className="stat-card"><div className="stat-top"><span>Delivered Orders</span><div className="stat-icon green"><CheckCircle size={21} /></div></div><h2>{delivered}</h2><div className="stat-bottom">Successfully delivered</div></div>
          <div className="stat-card"><div className="stat-top"><span>Cancelled Orders</span><div className="stat-icon orange"><XCircle size={21} /></div></div><h2>{cancelled}</h2><div className="stat-bottom">Cancelled order count</div></div>
        </div>

        <section className="content-card report-card">
          <div className="section-heading">
            <div><h3>Monthly Order Summary</h3><p>Grouped from the dates and amounts of existing orders.</p></div>
            <span className="live-label">DATABASE REPORT</span>
          </div>
          {monthlyRows.length ? renderTable(
            ["Month", "Orders", "Revenue"],
            monthlyRows.map((row) => (
              <tr key={row.month}><td className="bold-cell">{row.month}</td><td>{row.orders}</td><td>{formatCurrency(row.revenue)}</td></tr>
            ))
          ) : <EmptyState icon={BarChart3} title="No report data yet" description="Reports will be generated automatically when orders are placed." />}
        </section>

        <section className="content-card report-card">
          <div className="section-heading"><div><h3>Order Summary</h3><p>Current status totals.</p></div></div>
          <div className="report-status-grid">
            <div><span>Pending</span><strong>{pending}</strong></div>
            <div><span>Delivered</span><strong>{delivered}</strong></div>
            <div><span>Cancelled</span><strong>{cancelled}</strong></div>
            <div><span>Total Orders</span><strong>{orders.length}</strong></div>
          </div>
        </section>
      </>
    );
  };

  const renderSettings = () => (
    <section className="content-card settings-card">
      <div className="section-heading">
        <div><h3>Account Settings</h3><p>PizzaHub administrator account and application information.</p></div>
      </div>
      <div className="settings-profile">
        <div className="settings-avatar">{adminName?.charAt(0)?.toUpperCase() || "A"}</div>
        <div><strong>{adminName}</strong><span>Administrator</span></div>
      </div>
      <div className="settings-detail"><span>Application</span><strong>PizzaHub</strong></div>
      <div className="settings-detail"><span>System</span><strong>Pizza Ordering & Inventory Management</strong></div>
      <div className="settings-detail"><span>Backend API</span><strong>http://localhost:5000/api</strong></div>
      <div className="settings-detail"><span>Frontend</span><strong>React + Vite</strong></div>
      <div className="settings-actions">
        <button className="outline-btn" onClick={() => { loadData(); loadOrders(); loadCustomers(); }}><RefreshCw size={16} /> Refresh Data</button>
        <button className="primary-btn" onClick={handleLogout}><LogOut size={16} /> Logout</button>
      </div>
    </section>
  );

  // Public customer storefront; existing customer storefront remains unchanged.
  if (!token && !authVisible) {
    return <Storefront onLogin={(requestedRole = "Customer") => {
      setLoginRole(requestedRole);
      setIsRegister(false);
      setLoginData(requestedRole === "Admin" ? { email: "admin@retail.com", password: "Admin@123", name: "" } : { email: "", password: "", name: "" });
      setAuthMode("choose");
      setAuthVisible(true);
    }} />;
  }

  // LOGIN AND REGISTRATION
  if (!token) {
    return (
      <div className="auth-screen">
        <div className="auth-card">
          <div className="auth-brand">
            <div className="brand-mark"><Pizza size={30} /></div>
            <h1>Pizza<span>Hub</span></h1>
            <p>Fresh Pizza • Fast Delivery • Great Taste</p>
          </div>

          {authMode === "choose" ? (
            <>
              <h2>Welcome!</h2>
              <p className="auth-description">Choose how you want to continue.</p>
              <button className="outline-btn auth-main-button" onClick={() => setAuthVisible(false)}>← Back to Store</button>
              <button className="primary-btn auth-main-button" onClick={() => {
                setLoginRole("Admin");
                setIsRegister(false);
                setLoginData({ email: "admin@retail.com", password: "Admin@123", name: "" });
                setAuthMode("form");
              }}>
                <LayoutDashboard size={18} /> Admin Login
              </button>
              <button className="outline-btn auth-main-button" onClick={() => {
                setLoginRole("Customer");
                setIsRegister(false);
                setLoginData({ email: "", password: "", name: "" });
                setAuthMode("form");
              }}>
                <ShoppingBag size={18} /> Customer Login
              </button>
              <p className="auth-hint">New customer? Select Customer Login to create an account.</p>
            </>
          ) : (
            <>
              <button className="back-button" onClick={() => { setAuthMode("choose"); setLoginError(""); setIsRegister(false); }}>
                <ArrowLeft size={16} /> Back
              </button>
              <h2>{isRegister ? "Create Customer Account" : `${loginRole} Login`}</h2>
              <p className="auth-description">{isRegister ? "Register to start shopping." : "Enter your account details to continue."}</p>

              <form className="auth-form" onSubmit={handleLogin}>
                {isRegister && (
                  <label>Full Name
                    <input required value={loginData.name} onChange={(event) => setLoginData({ ...loginData, name: event.target.value })} placeholder="Enter your name" />
                  </label>
                )}
                <label>Email
                  <input type="email" required value={loginData.email} onChange={(event) => setLoginData({ ...loginData, email: event.target.value })} placeholder="Enter your email" />
                </label>
                <label>Password
                  <input type="password" required minLength={6} value={loginData.password} onChange={(event) => setLoginData({ ...loginData, password: event.target.value })} placeholder="Minimum 6 characters" />
                </label>
                {loginError && <div className="notice error-notice">{loginError}</div>}
                <button className="primary-btn auth-main-button" type="submit" disabled={loading}>
                  {loading ? "Please wait..." : isRegister ? "Create Account" : "Login"}
                </button>
              </form>

              {loginRole === "Customer" && (
                <p className="auth-hint">
                  {isRegister ? "Already have an account?" : "New customer?"}{" "}
                  <button className="inline-link" onClick={() => { setIsRegister(!isRegister); setLoginError(""); }}>
                    {isRegister ? "Login" : "Register"}
                  </button>
                </p>
              )}
              {loginRole === "Admin" && <p className="auth-hint">Default admin: admin@retail.com</p>}
            </>
          )}
        </div>
      </div>
    );
  }

  if (role === "Customer") {
    return <Storefront token={token} customerName={adminName} onLogout={handleLogout} onLogin={() => {}} />;
  }

  const pageDescription = {
    Dashboard: "Welcome back! Here's what's happening with your pizza store today.",
    Products: "Manage your pizza catalogue, pricing and availability.",
    Categories: "Organise pizzas and other products into categories.",
    Orders: "Track customer orders and update their fulfilment status.",
    Customers: "View registered customers and their order activity.",
    Inventory: "Monitor stock levels and update inventory quantities.",
    Reports: "Review sales and order performance from database records.",
    Settings: "Manage your administrator account and application settings."
  };

  return (
    <div className="app-shell">
      {sidebarOpen && <div className="mobile-overlay" onClick={() => setSidebarOpen(false)} />}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark"><Pizza size={25} /></div>
          <div><strong>Pizza<span>Hub</span></strong><small>MANAGEMENT SYSTEM</small></div>
          <button className="close-sidebar" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
        </div>

        <div className="nav-label">WORKSPACE</div>
        <nav>
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? "active" : ""}`}
                onClick={() => { setActivePage(item.name); setSearch(""); setSidebarOpen(false); }}
              >
                <Icon size={19} /><span>{item.name}</span>
                {item.name === "Inventory" && lowStockProducts.length > 0 && <small>{lowStockProducts.length}</small>}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><Truck size={19} /></div>
            <strong>Need assistance?</strong>
            <p>Manage your pizza store operations from one place.</p>
            <button onClick={() => setActivePage("Settings")}>Account Settings <ArrowUpRight size={14} /></button>
          </div>

          <button className={`nav-item settings-item ${activePage === "Settings" ? "active" : ""}`} onClick={() => { setActivePage("Settings"); setSidebarOpen(false); }}>
            <Settings size={19} /><span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">{adminName?.charAt(0)?.toUpperCase() || "A"}</div>
            <div><strong>{adminName}</strong><span>Administrator</span></div>
            <button title="Log out" onClick={handleLogout}><LogOut size={17} /></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-btn" onClick={() => setSidebarOpen(true)}><Menu size={22} /></button>
            <div className="breadcrumb">PizzaHub <span>/</span> <strong>{activePage}</strong></div>
          </div>
          <div className="topbar-right">
            <div className="top-search">
              <Search size={17} />
              <input placeholder="Search current page..." value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <button className="notification-btn" title={`${lowStockProducts.length} low stock products`} onClick={() => setActivePage("Inventory")}>
              <Bell size={19} />
              {lowStockProducts.length > 0 && <i />}
            </button>
            <div className="top-avatar">{adminName?.charAt(0)?.toUpperCase() || "A"}</div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="welcome-label">PIZZAHUB / MANAGEMENT WORKSPACE</div>
              <h1>{activePage === "Dashboard" ? "Dashboard Overview" : activePage}</h1>
              <p>{pageDescription[activePage]}</p>
            </div>
            <div className="heading-actions">
              <span className="date-display"><Clock3 size={15} /> {new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span>
              <button className="primary-btn" onClick={() => {
                if (activePage === "Products") openAddProduct();
                else if (activePage === "Categories") openAddCategory();
                else if (activePage === "Inventory") setActivePage("Products");
                else setActivePage("Products");
              }}>
                <Plus size={17} />
                {activePage === "Products" ? "Add Product" : activePage === "Categories" ? "Add Category" : "Manage Products"}
              </button>
            </div>
          </div>

          {apiError && <div className="notice error-notice page-error">{apiError}</div>}

          {activePage === "Dashboard" ? renderDashboard()
            : activePage === "Products" ? renderProducts()
            : activePage === "Categories" ? renderCategories()
            : activePage === "Orders" ? renderOrders()
            : activePage === "Customers" ? renderCustomers()
            : activePage === "Inventory" ? renderInventory()
            : activePage === "Reports" ? renderReports()
            : renderSettings()}

          <footer className="footer">
            <span>© 2026 PizzaHub · Pizza Ordering & Inventory Management</span>
            <span>Fresh Pizza · Smart Operations · Great Taste</span>
          </footer>
        </div>
      </main>

      {showProductForm && (
        <Modal
          title={editingId ? "Edit Product" : "Add New Product"}
          description="Enter the product details below."
          onClose={() => setShowProductForm(false)}
        >
          <form onSubmit={saveProduct}>
            <label>Product Name
              <input required value={newProduct.name} onChange={(event) => setNewProduct({ ...newProduct, name: event.target.value })} placeholder="Enter product name" />
            </label>
            <label>Description
              <input value={newProduct.description} onChange={(event) => setNewProduct({ ...newProduct, description: event.target.value })} placeholder="Enter description" />
            </label>
            <label>Category
              <select required value={newProduct.categoryId} onChange={(event) => setNewProduct({ ...newProduct, categoryId: event.target.value })}>
                <option value="">Select Category</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <div className="form-row">
              <label>Price (₹)
                <input type="number" min="1" step="0.01" required value={newProduct.price} onChange={(event) => setNewProduct({ ...newProduct, price: event.target.value })} placeholder="0" />
              </label>
              <label>Stock Quantity
                <input type="number" min="0" required value={newProduct.stock} onChange={(event) => setNewProduct({ ...newProduct, stock: event.target.value })} placeholder="0" />
              </label>
            </div>
            <label>Product Image URL
              <input type="url" value={newProduct.imageUrl} onChange={(event) => setNewProduct({ ...newProduct, imageUrl: event.target.value })} placeholder="Paste product image URL" />
            </label>
            {newProduct.imageUrl && (
              <div className="image-preview">
                <span>Image Preview</span>
                <img src={newProduct.imageUrl} alt="Product preview" />
              </div>
            )}
            <div className="modal-actions">
              <button type="button" className="outline-btn" onClick={() => setShowProductForm(false)}>Cancel</button>
              <button type="submit" className="primary-btn" disabled={saving}>
                <Save size={16} /> {saving ? "Saving..." : editingId ? "Update Product" : "Save Product"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showCategoryForm && (
        <Modal
          title={editingCategoryId ? "Edit Category" : "Add New Category"}
          description="Category names help organise your product catalogue."
          onClose={() => setShowCategoryForm(false)}
        >
          <form onSubmit={saveCategory}>
            <label>Category Name
              <input required maxLength={80} value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="e.g. Pizza, Sides, Beverages" />
            </label>
            <div className="modal-actions">
              <button type="button" className="outline-btn" onClick={() => setShowCategoryForm(false)}>Cancel</button>
              <button type="submit" className="primary-btn" disabled={saving}>
                <Save size={16} /> {saving ? "Saving..." : editingCategoryId ? "Update Category" : "Save Category"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {stockProduct && (
        <Modal
          title="Update Inventory Stock"
          description={`Change available stock for ${stockProduct.name}.`}
          onClose={() => setStockProduct(null)}
        >
          <form onSubmit={saveStock}>
            <label>Product
              <input value={stockProduct.name} disabled />
            </label>
            <label>Available Quantity
              <input type="number" min="0" required value={stockValue} onChange={(event) => setStockValue(event.target.value)} />
            </label>
            <div className="modal-actions">
              <button type="button" className="outline-btn" onClick={() => setStockProduct(null)}>Cancel</button>
              <button type="submit" className="primary-btn" disabled={saving}>
                <Save size={16} /> {saving ? "Updating..." : "Update Stock"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default App;
