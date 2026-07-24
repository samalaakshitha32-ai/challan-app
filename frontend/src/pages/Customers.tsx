import { useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { Link } from "react-router-dom";

type Customer = {
  id: number;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  business_name?: string;
  customer_type?: string;
  status?: string;
  follow_up_date?: string;
  notes?: string;
};

const emptyForm = {
  name: "", phone: "", email: "", address: "", business_name: "",
  customer_type: "", status: "active", follow_up_date: "", notes: "",
};

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const load = async () => {
    const data = await apiFetch(`/customers?search=${encodeURIComponent(search)}`);
    setCustomers(data);
  };

  useEffect(() => { load(); }, [search]);

  const setField = (field: keyof typeof emptyForm, value: string) =>
    setForm((f) => ({ ...f, [field]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = JSON.stringify({ ...form, follow_up_date: form.follow_up_date || null });
    if (editingId) {
      await apiFetch(`/customers/${editingId}`, { method: "PUT", body });
    } else {
      await apiFetch("/customers", { method: "POST", body });
    }
    setForm(emptyForm);
    setEditingId(null);
    load();
  };

  const startEdit = (c: Customer) => {
    setEditingId(c.id);
    setForm({
      name: c.name || "", phone: c.phone || "", email: c.email || "",
      address: c.address || "", business_name: c.business_name || "",
      customer_type: c.customer_type || "", status: c.status || "active",
      follow_up_date: c.follow_up_date ? c.follow_up_date.slice(0, 10) : "",
      notes: c.notes || "",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  return (
    <div>
      <h2>Customers</h2>
      <form onSubmit={submit} style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        <input placeholder="Name" value={form.name} onChange={(e) => setField("name", e.target.value)} required />
        <input placeholder="Phone" value={form.phone} onChange={(e) => setField("phone", e.target.value)} />
        <input placeholder="Email" value={form.email} onChange={(e) => setField("email", e.target.value)} />
        <input placeholder="Address" value={form.address} onChange={(e) => setField("address", e.target.value)} />
        <input placeholder="Business Name" value={form.business_name} onChange={(e) => setField("business_name", e.target.value)} />
        <select value={form.customer_type} onChange={(e) => setField("customer_type", e.target.value)}>
          <option value="">-- customer type --</option>
          <option value="retail">Retail</option>
          <option value="wholesale">Wholesale</option>
          <option value="distributor">Distributor</option>
        </select>
        <select value={form.status} onChange={(e) => setField("status", e.target.value)}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="lead">Lead</option>
        </select>
        <input type="date" value={form.follow_up_date} onChange={(e) => setField("follow_up_date", e.target.value)} />
        <input placeholder="Notes" value={form.notes} onChange={(e) => setField("notes", e.target.value)} />
        <button type="submit">{editingId ? "Save Changes" : "Add"}</button>
        {editingId && <button type="button" onClick={cancelEdit}>Cancel</button>}
      </form>

      <input placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ marginBottom: 12 }} />

      <table width="100%" border={1} cellPadding={6} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th>Business</th>
            <th>Type</th><th>Status</th><th>Follow-up</th><th>Notes</th><th></th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => (
            <tr key={c.id}>
              <td><Link to={`/customers/${c.id}`}>{c.name}</Link></td>
              <td>{c.phone}</td>
              <td>{c.email}</td>
              <td>{c.address}</td>
              <td>{c.business_name}</td>
              <td>{c.customer_type}</td>
              <td>{c.status}</td>
              <td>{c.follow_up_date ? new Date(c.follow_up_date).toLocaleDateString() : ""}</td>
              <td>{c.notes}</td>
              <td><button type="button" onClick={() => startEdit(c)}>Edit</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
