import { useEffect, useState } from "react";
import { apiFetch } from "../api/client";

type Movement = {
  id: number;
  product_id: number;
  product_name: string;
  sku?: string;
  qty: number;
  direction: "IN" | "OUT";
  reason: string;
  created_by_name?: string;
  created_at: string;
};

type StockRow = {
  id: number;
  name: string;
  sku?: string;
  category?: string;
  location?: string;
  current_stock: number;
  min_stock: number;
  low_stock: boolean;
};

export default function Warehouse() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [stockSummary, setStockSummary] = useState<StockRow[]>([]);

  const load = async () => {
    const [m, s] = await Promise.all([
      apiFetch("/warehouse/movements"),
      apiFetch("/warehouse/stock-summary"),
    ]);
    setMovements(m);
    setStockSummary(s);
  };

  useEffect(() => { load(); }, []);

  return (
    <div>
      <h2>Warehouse</h2>

      <h3>Stock Summary by Location</h3>
      <table width="100%" border={1} cellPadding={6} style={{ borderCollapse: "collapse", marginBottom: 24 }}>
        <thead>
          <tr>
            <th>Product</th><th>SKU</th><th>Category</th><th>Location</th>
            <th>Current Stock</th><th>Min Stock</th><th></th>
          </tr>
        </thead>
        <tbody>
          {stockSummary.map((p) => (
            <tr key={p.id} style={p.low_stock ? { backgroundColor: "#ffe5e5" } : {}}>
              <td>{p.name}</td>
              <td>{p.sku}</td>
              <td>{p.category}</td>
              <td>{p.location}</td>
              <td>{p.current_stock}</td>
              <td>{p.min_stock}</td>
              <td>{p.low_stock && <strong style={{ color: "red" }}>LOW</strong>}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Stock Movement History</h3>
      <table width="100%" border={1} cellPadding={6} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Date</th><th>Product</th><th>SKU</th><th>Qty</th>
            <th>Direction</th><th>Reason</th><th>By</th>
          </tr>
        </thead>
        <tbody>
          {movements.map((m) => (
            <tr key={m.id}>
              <td>{new Date(m.created_at).toLocaleString()}</td>
              <td>{m.product_name}</td>
              <td>{m.sku}</td>
              <td>{m.qty}</td>
              <td style={{ color: m.direction === "IN" ? "green" : "red" }}>{m.direction}</td>
              <td>{m.reason}</td>
              <td>{m.created_by_name}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}