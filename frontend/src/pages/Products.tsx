import { useEffect, useState } from "react";
import { apiFetch } from "../api/client";

type Product = {
  id: number;
  name: string;
  sku?: string;
  price: number;
  current_stock: number;
  category?: string;
  min_stock?: number;
  quality?: string;
  location?: string;
  low_stock?: boolean;
};

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [price, setPrice] = useState("");
  const [stock, setStock] = useState("");
  const [category, setCategory] = useState("");
  const [minStock, setMinStock] = useState("");
  const [quality, setQuality] = useState("");
  const [location, setLocation] = useState("");

  const load = async () => setProducts(await apiFetch("/products"));
  useEffect(() => { load(); }, []);

  const addProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/products", {
      method: "POST",
      body: JSON.stringify({
        name,
        sku,
        price: Number(price),
        current_stock: Number(stock) || 0,
        category,
        min_stock: Number(minStock) || 0,
        quality,
        location,
      }),
    });
    setName(""); setSku(""); setPrice(""); setStock("");
    setCategory(""); setMinStock(""); setQuality(""); setLocation("");
    load();
  };

  return (
    <div>
      <h2>Products</h2>
      <form onSubmit={addProduct} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input placeholder="SKU" value={sku} onChange={(e) => setSku(e.target.value)} />
        <input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
        <input placeholder="Price" value={price} onChange={(e) => setPrice(e.target.value)} />
        <input placeholder="Starting stock" value={stock} onChange={(e) => setStock(e.target.value)} />
        <input placeholder="Minimum stock" value={minStock} onChange={(e) => setMinStock(e.target.value)} />
        <input placeholder="Quality" value={quality} onChange={(e) => setQuality(e.target.value)} />
        <input placeholder="Location/Warehouse" value={location} onChange={(e) => setLocation(e.target.value)} />
        <button type="submit">Add</button>
      </form>

      <table width="100%" border={1} cellPadding={6} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Name</th><th>SKU</th><th>Category</th><th>Price</th>
            <th>Stock</th><th>Min Stock</th><th>Quality</th><th>Location</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} style={p.low_stock ? { backgroundColor: "#ffe5e5" } : {}}>
              <td>{p.name} {p.low_stock && <strong style={{ color: "red" }}>(LOW)</strong>}</td>
              <td>{p.sku}</td>
              <td>{p.category}</td>
              <td>{p.price}</td>
              <td>{p.current_stock}</td>
              <td>{p.min_stock}</td>
              <td>{p.quality}</td>
              <td>{p.location}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}