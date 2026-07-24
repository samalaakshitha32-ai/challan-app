import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../api/client";

type Challan = {
  id: number;
  challan_no: string;
  customer_name: string;
  status: string;
  created_at: string;
  created_by_name?: string;
  total_quantity?: number;
};

export default function Challans() {
  const [challans, setChallans] = useState<Challan[]>([]);
  const load = async () => setChallans(await apiFetch("/challans"));
  useEffect(() => { load(); }, []);

  const confirm = async (id: number) => {
    try {
      await apiFetch(`/challans/${id}/confirm`, { method: "POST" });
      load();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div>
      <h2>Sales Challans</h2>
      <Link to="/challans/new"><button style={{ marginBottom: 16 }}>+ New Challan</button></Link>
      <table width="100%" border={1} cellPadding={6} style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>No.</th><th>Customer</th><th>Total Qty</th><th>Status</th>
            <th>Created By</th><th>Created Date</th><th></th>
          </tr>
        </thead>
        <tbody>
          {challans.map((c) => (
            <tr key={c.id}>
              <td>{c.challan_no}</td>
              <td>{c.customer_name}</td>
              <td>{c.total_quantity}</td>
              <td>{c.status}</td>
              <td>{c.created_by_name}</td>
              <td>{new Date(c.created_at).toLocaleDateString()}</td>
              <td>{c.status === "draft" && <button onClick={() => confirm(c.id)}>Confirm</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
