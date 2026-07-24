import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch } from "../api/client";

export default function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState<any>(null);
  const [followups, setFollowups] = useState<any[]>([]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    const data = await apiFetch(`/customers/${id}`);
    setCustomer(data);
    setFollowups(data.followups || []);
  };

  useEffect(() => { load(); }, [id]);

  const addNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    try {
      await apiFetch(`/customers/${id}/followups`, {
        method: "POST",
        body: JSON.stringify({ note }),
      });
      setNote("");
      load();
    } catch (err: any) {
      setError(err.message || "Failed to add note");
    }
  };

  if (!customer) return <div>Loading...</div>;

  return (
    <div>
      <Link to="/customers">&larr; Back to customers</Link>
      <h2>{customer.name}</h2>

      <table border={1} cellPadding={6} style={{ borderCollapse: "collapse", marginBottom: 20 }}>
        <tbody>
          <tr><th>Phone</th><td>{customer.phone}</td></tr>
          <tr><th>Email</th><td>{customer.email}</td></tr>
          <tr><th>Business Name</th><td>{customer.business_name}</td></tr>
          <tr><th>GSTIN</th><td>{customer.gstin}</td></tr>
          <tr><th>Type</th><td>{customer.customer_type}</td></tr>
          <tr><th>Status</th><td>{customer.status}</td></tr>
          <tr><th>Address</th><td>{customer.address}</td></tr>
          <tr><th>Notes</th><td>{customer.notes}</td></tr>
        </tbody>
      </table>

      <h3>Follow-up Notes</h3>
      <form onSubmit={addNote} style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <input placeholder="Add a note..." value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="submit">Add</button>
      </form>
      {error && <div style={{ color: "red" }}>{error}</div>}

      {followups.length === 0 && <div>No follow-up notes yet.</div>}
      {followups.map((f: any) => (
        <div key={f.id} style={{ borderBottom: "1px solid #ddd", padding: "8px 0" }}>
          <div>{f.note}</div>
          <div style={{ fontSize: 12, color: "#888" }}>{new Date(f.created_at).toLocaleString()}</div>
        </div>
      ))}
    </div>
  );
}