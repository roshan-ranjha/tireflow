import { useState } from "react";
import { X, Plus, Minus, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function OrderComposer({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const customers = trpc.customers.list.useQuery(undefined, { retry: false });
  const products = trpc.products.list.useQuery(undefined, { retry: false });
  const createOrder = trpc.orders.create.useMutation({ onSuccess: () => { toast.success("Order created and inventory reserved"); onCreated(); onClose(); }, onError: error => toast.error(error.message) });
  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const submit = () => {
    if (!customerId || !productId) return toast.error("Select a customer and product");
    createOrder.mutate({ customerId: Number(customerId), idempotencyKey: `ui-${crypto.randomUUID()}`, items: [{ productId: Number(productId), quantity }] });
  };
  return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={e => e.stopPropagation()}><div className="modal-header"><div><span className="eyebrow"><ShoppingCart size={13} /> Order workflow</span><h2>New order</h2></div><button className="icon-button" onClick={onClose}><X size={18} /></button></div><label>Customer<select value={customerId} onChange={e => setCustomerId(e.target.value)}><option value="">Select a customer</option>{customers.data?.map(c => <option key={c.id} value={c.id}>{c.name} · {c.email}</option>)}</select></label><label>Product<select value={productId} onChange={e => setProductId(e.target.value)}><option value="">Select a product</option>{products.data?.map(p => <option key={p.id} value={p.id}>{p.name} · {p.inventory} in stock</option>)}</select></label><label>Quantity<div className="quantity-control"><button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))}><Minus size={14} /></button><strong>{quantity}</strong><button type="button" onClick={() => setQuantity(quantity + 1)}><Plus size={14} /></button></div></label><div className="modal-actions"><button className="button secondary" onClick={onClose}>Cancel</button><button className="button primary" onClick={submit} disabled={createOrder.isPending}>Create order</button></div></div></div>;
}
