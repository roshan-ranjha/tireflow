import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  CreditCard,
  DollarSign,
  Download,
  Filter,
  Gauge,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  Plus,
  Search,
  Settings2,
  ShoppingCart,
  Sparkles,
  Sun,
  Truck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import OrderComposer from "@/pages/OrderComposer";
import CustomerProfileDrawer from "@/components/CustomerProfileDrawer";

type OrderStatus = "Pending" | "Processing" | "Shipped" | "Cancelled";
type View = "Overview" | "Orders" | "Products" | "Customers";

type Product = { id: string; name: string; sku: string; category: string; price: number; stock: number; color: string };
type Order = { id: string; customer: string; initials: string; date: string; items: number; total: number; status: OrderStatus; payment: string; product: string };

const productsSeed: Product[] = [];
const ordersSeed: Order[] = [];
const salesData: { day: string; value: number }[] = [];

const currency = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);

function TireMark({ small = false }: { small?: boolean }) {
  return <div className={`tire-mark ${small ? "small" : ""}`}><div className="tire-hub" /></div>;
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`status-badge ${status.toLowerCase()}`}><span className="status-dot" />{status}</span>;
}

function AppShell({ view, setView, dark, toggleTheme, children }: { view: View; setView: (v: View) => void; dark: boolean; toggleTheme: () => void; children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "Account";
  const nav = [
    { label: "Overview", icon: LayoutDashboard }, { label: "Orders", icon: ShoppingCart },
    { label: "Products", icon: Package }, { label: "Customers", icon: Users },
  ];
  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? "open" : ""}`}>
      <div className="brand"><TireMark /><span><b>Tire</b>Flow</span><small>OPERATIONS</small></div>
      <div className="workspace-switch"><div className="workspace-avatar">TF</div><div><strong>TireFlow workspace</strong><span>Business workspace</span></div><ChevronDown size={15} /></div>
      <div className="nav-label">Workspace</div>
      <nav>{nav.map(item => { const Icon = item.icon; return <button key={item.label} className={`nav-item ${view === item.label ? "active" : ""}`} onClick={() => { setView(item.label as View); setMobileOpen(false); }}><Icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{item.label === "Orders" && <em>12</em>}</button> })}</nav>
      <div className="nav-label secondary-label">Manage</div>
      <nav><button className="nav-item"><Gauge size={17} strokeWidth={1.8} /><span>Analytics</span></button><button className="nav-item"><Settings2 size={17} strokeWidth={1.8} /><span>Settings</span></button></nav>
      <div className="sidebar-footer"><div className="help-card"><div className="help-icon"><CircleHelp size={16} /></div><div><strong>Need a hand?</strong><span>Visit the help center</span></div><ChevronRight size={15} /></div><div className="profile"><div className="avatar profile-avatar">{displayName.slice(0, 2).toUpperCase()}</div><div><strong>{displayName}</strong><span>Signed-in user</span></div><ChevronDown size={15} /></div></div>
    </aside>
    {mobileOpen && <button className="mobile-overlay" onClick={() => setMobileOpen(false)} aria-label="Close navigation" />}
    <main className="main-content">
      <header className="topbar"><button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20} /></button><div className="breadcrumbs"><span>Workspace</span><ChevronRight size={13} /><strong>{view}</strong></div><div className="top-actions"><button className="icon-button"><Search size={18} /></button><button className="icon-button notification"><Bell size={18} /><i /></button><button className="theme-toggle" onClick={toggleTheme}>{dark ? <Sun size={16} /> : <Moon size={16} />}<span>{dark ? "Light" : "Dark"}</span></button></div></header>
      <div className="page-container">{children}</div>
    </main>
  </div>;
}

function KpiCard({ label, value, detail, icon: Icon, tone, trend }: { label: string; value: string; detail: string; icon: any; tone: string; trend?: string }) {
  return <motion.div className="kpi-card" whileHover={{ y: -3 }} transition={{ duration: .2 }}><div className={`kpi-icon ${tone}`}><Icon size={18} /></div><div className="kpi-copy"><span>{label}</span><strong>{value}</strong><small>{trend && <b className={trend.startsWith("−") ? "down" : "up"}>{trend.startsWith("−") ? <ArrowDownRight size={12} /> : <ArrowUpRight size={12} />}{trend}</b>}{detail}</small></div><div className="kpi-menu">•••</div></motion.div>;
}

function SalesChart() {
  return <div className="chart-wrap"><p className="empty-state">Sales activity will appear here once real orders are recorded.</p></div>;
}

function Overview({ setView, onSelectOrder }: { setView: (v: View) => void; onSelectOrder: (o: Order) => void }) {
  const { isAuthenticated, user } = useAuth();
  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "there";
  const summaryQuery = trpc.dashboard.summary.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const recentOrdersQuery = trpc.orders.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const inventoryQuery = trpc.products.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const totalSales = summaryQuery.data?.totalSales ?? 0;
  const recentOrders: Order[] = (recentOrdersQuery.data ?? []).slice(0, 5).map((o: any) => ({ dbId: o.id, id: o.orderNumber, customer: o.customerName || `Customer #${o.customerId}`, initials: (o.customerName || "CU").split(" ").map((part: string) => part[0]).join("").slice(0, 2), date: new Date(o.createdAt).toLocaleString(), items: o.items?.reduce((sum: number, item: any) => sum + item.quantity, 0) ?? 0, total: Number(o.total), status: (o.status[0].toUpperCase() + o.status.slice(1)) as OrderStatus, payment: "Not tracked", product: o.items?.map((item: any) => `${item.productName} × ${item.quantity}`).join(", ") || "No line items" }));
  const lowStockProducts = (inventoryQuery.data ?? []).filter((product: any) => product.inventory <= 5);
  return <>
    <div className="page-heading"><div><p className="eyebrow"><Sparkles size={13} /> {new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</p><h1>Welcome, {displayName}.</h1><p className="subheading">Here’s your business overview.</p></div><div className="heading-actions"><button className="button secondary"><Download size={15} /> Export report</button><button className="button primary" onClick={() => { setView("Orders"); toast.success("New order workspace opened"); }}><Plus size={16} /> New order</button></div></div>
    <div className="kpi-grid"><KpiCard label="Total orders" value={summaryQuery.data ? summaryQuery.data.totalOrders.toLocaleString() : "—"} detail="Recorded orders" icon={ShoppingCart} tone="lime" /><KpiCard label="Total sales" value={currency(totalSales)} detail="Recorded sales" icon={DollarSign} tone="violet" /><KpiCard label="Pending orders" value={summaryQuery.data ? String(summaryQuery.data.pendingOrders) : "—"} detail="Needs fulfillment attention" icon={Clock3} tone="amber" /><KpiCard label="Low-stock products" value={summaryQuery.data ? String(summaryQuery.data.lowStockProducts) : "—"} detail="At or below 5 units" icon={Box} tone="rose" /></div>
    <div className="dashboard-grid"><section className="panel sales-panel"><div className="panel-header"><div><h2>Sales overview</h2><p>Revenue performance across the last 7 days</p></div><div className="select-chip">Last 7 days <ChevronDown size={14} /></div></div><div className="sales-total"><strong>{currency(totalSales)}</strong><small>Revenue recorded in the database</small></div><SalesChart /></section><section className="panel status-panel"><div className="panel-header"><div><h2>Order status</h2><p>Current order distribution</p></div><button className="more-button">•••</button></div><div className="donut-area">{summaryQuery.isLoading ? <p className="empty-state">Loading order status…</p> : summaryQuery.isError ? <p className="empty-state">Order status is unavailable.</p> : <div className="legend">{(["shipped", "processing", "pending", "cancelled"] as const).map(status => <div key={status}><i className={`dot ${status === "shipped" ? "lime" : status === "processing" ? "blue" : status === "pending" ? "amber" : "grey"}`} /><span>{status[0].toUpperCase() + status.slice(1)}</span><b>{summaryQuery.data?.statusCounts[status] ?? 0}</b></div>)}</div>}</div></section></div>
    <div className="lower-grid"><section className="panel recent-panel"><div className="panel-header"><div><h2>Recent orders</h2><p>The latest activity across your store</p></div><button className="text-button" onClick={() => setView("Orders")}>View all <ChevronRight size={14} /></button></div><div className="table-scroll">{recentOrdersQuery.isLoading ? <p className="empty-state">Loading recent orders…</p> : recentOrdersQuery.isError ? <p className="empty-state">Recent orders are unavailable.</p> : recentOrders.length === 0 ? <p className="empty-state">No orders have been recorded yet.</p> : <table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th className="align-right">Total</th></tr></thead><tbody>{recentOrders.map(order => <tr key={order.id} onClick={() => onSelectOrder(order)}><td><strong>{order.id}</strong></td><td>{order.customer}</td><td className="muted">{order.date}</td><td><StatusBadge status={order.status} /></td><td className="align-right"><strong>{currency(order.total)}</strong></td></tr>)}</tbody></table>}</div></section><section className="panel low-stock-panel"><div className="panel-header"><div><h2>Inventory watch</h2><p>Products that need attention</p></div><button className="text-button" onClick={() => setView("Products")}>Manage <ChevronRight size={14} /></button></div><div className="inventory-list">{inventoryQuery.isLoading ? <p className="empty-state">Loading inventory…</p> : inventoryQuery.isError ? <p className="empty-state">Inventory is unavailable.</p> : lowStockProducts.length === 0 ? <p className="empty-state">No low-stock products.</p> : lowStockProducts.map((product: any) => <div className="inventory-item" key={product.id}><div className="product-art"><div className="mini-tire" /></div><div className="inventory-info"><strong>{product.name}</strong><span>{product.sku}</span></div><div className="stock-count"><b className={product.inventory <= 2 ? "critical" : "warning"}>{product.inventory}</b><span>in stock</span></div></div>)}</div></section></div>
  </>;
}

function OrdersView({ onSelectOrder }: { onSelectOrder: (o: Order) => void }) {
  const { isAuthenticated } = useAuth();
  const [showComposer, setShowComposer] = useState(false);
  const ordersQuery = trpc.orders.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const updateStatus = trpc.orders.updateStatus.useMutation({ onSuccess: () => { ordersQuery.refetch(); toast.success("Order status updated"); }, onError: (error) => toast.error(error.message) });
  const [query, setQuery] = useState(""); const [filter, setFilter] = useState<"All" | OrderStatus>("All");
  const persistedOrders = ordersQuery.data?.map((o: any) => ({ dbId: o.id, id: o.orderNumber, customer: o.customerName || `Customer #${o.customerId}`, initials: (o.customerName || "CU").split(" ").map((part: string) => part[0]).join("").slice(0, 2), date: new Date(o.createdAt).toLocaleString(), items: o.items?.reduce((sum: number, item: any) => sum + item.quantity, 0) ?? 0, total: Number(o.total), status: (o.status[0].toUpperCase() + o.status.slice(1)) as OrderStatus, payment: "Not tracked", product: o.items?.map((item: any) => `${item.productName} × ${item.quantity}`).join(", ") || "No line items" })) ?? [];
  const visibleOrders = persistedOrders;
  const filtered = visibleOrders.filter(o => (filter === "All" || o.status === filter) && `${o.id} ${o.customer} ${o.product}`.toLowerCase().includes(query.toLowerCase()));
  const advance = (id: string) => { const current = visibleOrders.find(o => o.id === id); const next = current?.status === "Pending" ? "processing" : current?.status === "Processing" ? "shipped" : null; if (isAuthenticated && next) updateStatus.mutate({ id: (current as any)?.dbId ?? Number(id.replace("TF-", "")), status: next }); else toast.error("You must be signed in to update orders"); };
  return <><div className="page-heading"><div><p className="eyebrow"><ShoppingCart size={13} /> Operations</p><h1>Orders</h1><p className="subheading">Track, fulfill, and resolve every order in one place.</p></div><button className="button primary" onClick={() => setShowComposer(true)}><Plus size={16} /> New order</button></div><div className="toolbar"><div className="search-box"><Search size={16} /><input placeholder="Search orders, customers, products..." value={query} onChange={e => setQuery(e.target.value)} /></div><div className="filter-group">{["All", "Pending", "Processing", "Shipped", "Cancelled"].map(item => <button key={item} className={filter === item ? "selected" : ""} onClick={() => setFilter(item as any)}>{item}</button>)}</div><button className="button secondary compact"><Filter size={15} /> Filters</button></div><section className="panel orders-table-panel"><div className="panel-header"><div><h2>Order queue <span className="count-pill">{filtered.length}</span></h2><p>Updated a few seconds ago</p></div><button className="icon-button"><Download size={16} /></button></div><div className="table-scroll">{ordersQuery.isLoading ? <p className="empty-state">Loading orders…</p> : ordersQuery.isError ? <p className="empty-state">Orders could not be loaded. Check the database connection and try again.</p> : filtered.length === 0 ? <p className="empty-state">No matching orders found.</p> : <table className="orders-table"><thead><tr><th>Order</th><th>Customer</th><th>Product</th><th>Date</th><th>Status</th><th className="align-right">Total</th><th /></tr></thead><tbody>{filtered.map(order => <tr key={order.id} onClick={() => onSelectOrder(order)}><td><strong>{order.id}</strong><span className="table-sub">{order.items} items</span></td><td><div className="customer-cell"><div className="avatar">{order.initials}</div><span>{order.customer}</span></div></td><td>{order.product}<span className="table-sub">{order.payment}</span></td><td className="muted">{order.date}</td><td><StatusBadge status={order.status} /></td><td className="align-right"><strong>{currency(order.total)}</strong></td><td><button className="row-action" onClick={e => { e.stopPropagation(); advance(order.id); }}>{order.status === "Pending" || order.status === "Processing" ? "Advance" : "View"}<ChevronRight size={13} /></button></td></tr>)}</tbody></table>}</div></section>{showComposer && <OrderComposer onClose={() => setShowComposer(false)} onCreated={() => ordersQuery.refetch()} />}</>;
}

function ProductsView() {
  const { isAuthenticated } = useAuth();
  const productsQuery = trpc.products.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const createProduct = trpc.products.create.useMutation({ onSuccess: () => { productsQuery.refetch(); toast.success("Product saved to the catalogue"); }, onError: (error) => toast.error(error.message) });
  const updateProduct = trpc.products.update.useMutation({ onSuccess: () => { productsQuery.refetch(); toast.success("Product updated"); }, onError: (error) => toast.error(error.message) });
  const deleteProduct = trpc.products.remove.useMutation({ onSuccess: () => { productsQuery.refetch(); toast.success("Product deleted"); }, onError: (error) => toast.error(error.message) });
  const [query, setQuery] = useState(""); const [showForm, setShowForm] = useState(false); const [name, setName] = useState(""); const [sku, setSku] = useState(""); const [category, setCategory] = useState(""); const [price, setPrice] = useState(""); const [inventory, setInventory] = useState("");
  const persistedProducts = productsQuery.data?.map((p: any) => ({ id: `P-${p.id}`, name: p.name, sku: p.sku, category: p.category, price: Number(p.price), stock: p.inventory, color: "green" })) ?? [];
  const visibleProducts = persistedProducts;
  const filtered = visibleProducts.filter(p => `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(query.toLowerCase()));
  const addProduct = () => { if (!name.trim() || !sku.trim() || !category.trim()) return toast.error("Name, SKU and category are required"); if (price.trim() === "" || !Number.isFinite(Number(price)) || Number(price) < 0) return toast.error("Enter a valid product price"); if (inventory.trim() === "" || !Number.isInteger(Number(inventory)) || Number(inventory) < 0) return toast.error("Enter a valid inventory quantity"); if (visibleProducts.some(p => p.sku.toLowerCase() === sku.toLowerCase())) return toast.error("That SKU already exists"); if (isAuthenticated) { createProduct.mutate({ name: name.trim(), sku: sku.trim(), category: category.trim(), price: Number(price), inventory: Number(inventory) }); } else { toast.error("Sign in as an administrator to add products"); return; } setName(""); setSku(""); setCategory(""); setPrice(""); setInventory(""); setShowForm(false); };
  return <><div className="page-heading"><div><p className="eyebrow"><Package size={13} /> Catalogue</p><h1>Products</h1><p className="subheading">Keep your catalogue, pricing, and inventory in sync.</p></div><button className="button primary" onClick={() => setShowForm(true)}><Plus size={16} /> Add product</button></div><div className="toolbar"><div className="search-box"><Search size={16} /><input placeholder="Search by product, SKU, or category..." value={query} onChange={e => setQuery(e.target.value)} /></div><button className="button secondary compact"><Filter size={15} /> Filter</button></div><section className="panel products-panel"><div className="panel-header"><div><h2>All products <span className="count-pill">{filtered.length}</span></h2><p>Inventory is synced with your warehouse</p></div><span className="sync-status"><i /> Database records</span></div><div className="product-grid">{productsQuery.isLoading ? <p className="empty-state">Loading products…</p> : productsQuery.isError ? <p className="empty-state">Products could not be loaded. Check the database connection and try again.</p> : filtered.length === 0 ? <p className="empty-state">No products yet. Add your first product to get started.</p> : filtered.map(p => <motion.div layout key={p.id} className="product-card" whileHover={{ y: -3 }}><div className={`product-art large ${p.color}`}><div className="mini-tire" /><span>{p.category}</span></div><div className="product-card-body"><div><span className="table-sub">{p.id} · {p.sku}</span><h3>{p.name}</h3></div><div className="product-meta"><strong>{currency(p.price)}</strong><span className={p.stock <= 4 ? "stock-critical" : "stock-ok"}><i /> {p.stock} in stock</span></div><div className="product-actions"><button className="profile-link" onClick={() => { const nextName = window.prompt("Product name", p.name); if (nextName && isAuthenticated) updateProduct.mutate({ id: Number(p.id.replace("P-", "")), name: nextName, sku: p.sku, category: p.category, price: p.price, inventory: p.stock }); }}>Edit <ChevronRight size={13} /></button><button className="profile-link" onClick={() => { if (isAuthenticated && window.confirm(`Delete ${p.name}?`)) deleteProduct.mutate({ id: Number(p.id.replace("P-", "")) }); }}>Delete <X size={13} /></button></div></div></motion.div>)}</div></section>{showForm && <div className="modal-backdrop" onClick={() => setShowForm(false)}><motion.div className="modal" initial={{ opacity: 0, y: 12, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} onClick={e => e.stopPropagation()}><div className="modal-header"><div><span className="eyebrow">Catalogue action</span><h2>Add a product</h2></div><button className="icon-button" onClick={() => setShowForm(false)}><X size={18} /></button></div><label>Product name<input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. RidgeRunner A/T 265/70R17" /></label><label>SKU<input value={sku} onChange={e => setSku(e.target.value)} placeholder="Enter SKU" /></label><label>Category<input value={category} onChange={e => setCategory(e.target.value)} placeholder="e.g. All-terrain tire" /></label><label>Unit price<input type="number" min="0" step="0.01" value={price} onChange={e => setPrice(e.target.value)} placeholder="0.00" /></label><label>Opening inventory<input type="number" min="0" step="1" value={inventory} onChange={e => setInventory(e.target.value)} placeholder="0" /></label><div className="modal-actions"><button className="button secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="button primary" onClick={addProduct}>Add product</button></div></motion.div></div>}</>;
}

function CustomersView() { const { isAuthenticated } = useAuth(); const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null); const customersQuery = trpc.customers.list.useQuery(undefined, { enabled: isAuthenticated, retry: false }); const createCustomer = trpc.customers.create.useMutation({ onSuccess: () => { customersQuery.refetch(); toast.success("Customer saved"); }, onError: (error) => toast.error(error.message) }); const persistedCustomers = customersQuery.data?.map((c: any) => ({ id: c.id, initials: c.name.split(" ").map((part: string) => part[0]).join("").slice(0,2), name: c.name, email: c.email, orders: 0, spent: "—" })) ?? []; const visibleCustomers = persistedCustomers; const [query, setQuery] = useState(""); const filtered = visibleCustomers.filter(c => `${c.name} ${c.email}`.toLowerCase().includes(query.toLowerCase())); return <><div className="page-heading"><div><p className="eyebrow"><Users size={13} /> Relationships</p><h1>Customers</h1><p className="subheading">A clear view of the people behind every order.</p></div><button className="button primary" onClick={() => { const name = window.prompt("Customer name"); const email = window.prompt("Customer email"); if (name && email && isAuthenticated) createCustomer.mutate({ name, email }); else if (!isAuthenticated) toast.error("Sign in as an administrator to add customers"); }}><Plus size={16} /> Add customer</button></div><div className="toolbar"><div className="search-box"><Search size={16} /><input placeholder="Search customers..." value={query} onChange={e => setQuery(e.target.value)} /></div></div><section className="panel customers-panel"><div className="panel-header"><div><h2>Customer directory <span className="count-pill">{filtered.length}</span></h2><p>{isAuthenticated ? "Live records from the managed database" : "Only real customer records are shown"}</p></div></div><div className="customer-grid">{customersQuery.isLoading ? <p className="empty-state">Loading customers…</p> : customersQuery.isError ? <p className="empty-state">Customers could not be loaded. Check the database connection and try again.</p> : filtered.length === 0 ? <p className="empty-state">No customers yet. Add your first customer to get started.</p> : filtered.map(c => <div className="customer-card" key={c.email}><div className="customer-top"><div className="avatar large-avatar">{c.initials}</div><button className="more-button">•••</button></div><h3>{c.name}</h3><span>{c.email}</span><button className="profile-link" onClick={() => { if ((c as any).id) setSelectedCustomerId((c as any).id); else toast.info("Sign in with live customer records to open a full profile"); }}>View profile <ChevronRight size={14} /></button></div>)}</div></section>{selectedCustomerId && <CustomerProfileDrawer customerId={selectedCustomerId} onClose={() => setSelectedCustomerId(null)} />}</>;
}

function OrderDrawer({ order, onClose }: { order: Order; onClose: () => void }) { return <div className="drawer-backdrop" onClick={onClose}><motion.aside className="order-drawer" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 28 }} onClick={e => e.stopPropagation()}><div className="drawer-header"><div><span className="eyebrow">Order detail</span><h2>{order.id}</h2></div><button className="icon-button" onClick={onClose}><X size={18} /></button></div><div className="drawer-status"><StatusBadge status={order.status} /><span>Placed {order.date.toLowerCase()}</span></div><div className="drawer-section"><h4>Customer</h4><div className="drawer-customer"><div className="avatar">{order.initials}</div><div><strong>{order.customer}</strong><span>Customer record</span></div></div></div><div className="drawer-section"><h4>Items <span>({order.items})</span></h4><div className="line-item"><div className="product-art"><div className="mini-tire" /></div><div><strong>{order.product}</strong><span>Order item details are not yet available.</span></div><b>{currency(order.total)}</b></div></div><div className="drawer-total"><strong>Order total</strong><strong>{currency(order.total)}</strong></div></motion.aside></div>; }

export default function Home() { const { theme, toggleTheme } = useTheme(); useAuth({ redirectOnUnauthenticated: true }); const dark = theme === "dark"; const [view, setView] = useState<View>("Overview"); const [selectedOrder, setSelectedOrder] = useState<Order | null>(null); return <AppShell view={view} setView={setView} dark={dark} toggleTheme={() => toggleTheme?.()}><AnimatePresence>{selectedOrder && <OrderDrawer order={selectedOrder} onClose={() => setSelectedOrder(null)} />}</AnimatePresence>{view === "Overview" && <Overview setView={setView} onSelectOrder={setSelectedOrder} />}{view === "Orders" && <OrdersView onSelectOrder={setSelectedOrder} />}{view === "Products" && <ProductsView />}{view === "Customers" && <CustomersView />}</AppShell>; }
