import { Link, Outlet, useNavigate } from "react-router-dom";

export default function Layout() {
  const navigate = useNavigate();
  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };
  return (
    <div style={{ fontFamily: "sans-serif", maxWidth: 900, margin: "0 auto", padding: 16 }}>
      <nav style={{ display: "flex", gap: 12, marginBottom: 20, alignItems: "center" }}>
        <Link to="/customers">Customers</Link>
        <Link to="/products">Products</Link>
        <Link to="/challans">Challans</Link>
        <button onClick={logout} style={{ marginLeft: "auto" }}>Logout</button>
      </nav>
      <Outlet />
    </div>
  );
}
