import { Router } from "express";
import { pool } from "../db/pool";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/products?search=xyz
router.get("/", async (req, res) => {
  const search = (req.query.search as string) || "";
  const result = await pool.query(
    `SELECT *, (current_stock <= min_stock) AS low_stock
     FROM products
     WHERE name ILIKE $1 OR sku ILIKE $1 OR category ILIKE $1
     ORDER BY name`,
    [`%${search}%`]
  );
  res.json(result.rows);
});

router.get("/:id", async (req, res) => {
  const result = await pool.query(
    "SELECT *, (current_stock <= min_stock) AS low_stock FROM products WHERE id = $1",
    [req.params.id]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json(result.rows[0]);
});

router.post("/", async (req, res) => {
  const { name, sku, price, unit, current_stock, category, min_stock, quality, location } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });
  const result = await pool.query(
    `INSERT INTO products (name, sku, price, unit, current_stock, category, min_stock, quality, location)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    [name, sku, price ?? 0, unit ?? "pcs", current_stock ?? 0, category, min_stock ?? 0, quality, location]
  );
  res.status(201).json(result.rows[0]);
});

router.put("/:id", async (req, res) => {
  const { name, sku, price, unit, category, min_stock, quality, location } = req.body;
  const result = await pool.query(
    `UPDATE products SET name=$1, sku=$2, price=$3, unit=$4, category=$5, min_stock=$6,
       quality=$7, location=$8, updated_at=now()
     WHERE id=$9 RETURNING *`,
    [name, sku, price, unit, category, min_stock, quality, location, req.params.id]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json(result.rows[0]);
});

// GET /api/products/alerts/low-stock
router.get("/alerts/low-stock", async (_req, res) => {
  const result = await pool.query(
    `SELECT * FROM products WHERE current_stock <= min_stock ORDER BY name`
  );
  res.json(result.rows);
});

// POST /api/products/:id/adjust-stock  { qty, direction: 'IN'|'OUT', reason }
router.post("/:id/adjust-stock", requireRole("admin", "warehouse"), async (req: AuthedRequest, res) => {
  const { qty, direction, reason } = req.body;
  if (!qty || !["IN", "OUT"].includes(direction)) {
    return res.status(400).json({ error: "qty and direction ('IN'|'OUT') required" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const delta = direction === "IN" ? qty : -qty;
    const updated = await client.query(
      `UPDATE products SET current_stock = current_stock + $1, updated_at = now()
       WHERE id = $2 RETURNING *`,
      [delta, req.params.id]
    );
    if (!updated.rows[0]) throw new Error("Product not found");
    await client.query(
      `INSERT INTO stock_movements (product_id, qty, direction, reason, created_by)
       VALUES ($1,$2,$3,$4,$5)`,
      [req.params.id, qty, direction, reason || "manual adjustment", req.user?.id]
    );
    await client.query("COMMIT");
    res.json(updated.rows[0]);
  } catch (err: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

export default router;