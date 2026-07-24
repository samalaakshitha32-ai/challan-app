
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api/client";

type Customer = { id: number; name: string };
type Product = { id: number; name: string; price: number; current_stock: number };
type LineItem = { product_id: number; qty: number };

export default function NewChallan() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState<string>("");
  const [items, setItems] = useState<LineItem[]>([]);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch("/customers").then(setCustomers);
    apiFetch("/products").then(setProducts);
  }, []);

  const addItem = () => {
    if (products.length === 0) return;
    setItems([...items, { product_id: products[0].id, qty: 1 }]);
  };

  const updateItem = (index: number, field: "product_id" | "qty", value: number) => {
    const copy = [...items];
    copy[index] = { ...copy[index], [field]: value };
    setItems(copy);
  };

  const removeItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!customerId || items.length === 0) {
      setError("Pick a customer and add at least one product.");
      return;
    }
    try {
      await apiFetch("/challans", {
        method: "POST",
        body: JSON.stringify({ customer_id: Number(customerId), items }),
      });
      navigate("/challans");
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h2>New Sales Challan</h2>
      <form onSubmit={submit}>
        <div style={{ marginBottom: 12 }}>
          <label>Customer: </label>
          <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
            <option value="">-- select --</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        <table width="100%" border={1} cellPadding={6} style={{ borderCollapse: "collapse", marginBottom: 12 }}>
          <thead><tr><th>Product</th><th>Qty</th><th></th></tr></thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={i}>
                <td>
                  <select value={item.product_id} onChange={(e) => updateItem(i, "product_id", Number(e.target.value))}>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} (stock: {p.current_stock})</option>
                    ))}
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    min={1}
                    value={item.qty}
                    onChange={(e) => updateItem(i, "qty", Number(e.target.value))}
                    style={{ width: 60 }}
                  />
                </td>
                <td><button type="button" onClick={() => removeItem(i)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>

        <button type="button" onClick={addItem} style={{ marginBottom: 12 }}>+ Add Product</button>
        <br />
        <button type="submit">Save Challan (Draft)</button>
      </form>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}
