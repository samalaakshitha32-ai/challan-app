import { Router } from "express";
import { pool } from "../db/pool";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/challans
// Includes creator name and total quantity (sum of all line item quantities).
router.get("/", async (_req, res) => {
  const result = await pool.query(
    `SELECT c.*, cu.name AS customer_name, u.name AS created_by_name,
       COALESCE((SELECT SUM(qty) FROM challan_items WHERE challan_id = c.id), 0) AS total_quantity
     FROM challans c
     JOIN customers cu ON cu.id = c.customer_id
     LEFT JOIN users u ON u.id = c.created_by
     ORDER BY c.created_at DESC`
  );
  res.json(result.rows);
});

// GET /api/challans/:id  (header + items)
router.get("/:id", async (req, res) => {
  const header = await pool.query(
    `SELECT c.*, cu.name AS customer_name, u.name AS created_by_name,
       COALESCE((SELECT SUM(qty) FROM challan_items WHERE challan_id = c.id), 0) AS total_quantity
     FROM challans c
     JOIN customers cu ON cu.id = c.customer_id
     LEFT JOIN users u ON u.id = c.created_by
     WHERE c.id = $1`,
    [req.params.id]
  );
  if (!header.rows[0]) return res.status(404).json({ error: "Not found" });
  const items = await pool.query("SELECT * FROM challan_items WHERE challan_id = $1", [req.params.id]);
  res.json({ ...header.rows[0], items: items.rows });
});

// POST /api/challans   { customer_id, items: [{ product_id, qty }] }
// Creates a draft challan. Snapshots product name/price NOW, before confirm.
router.post("/", async (req: AuthedRequest, res) => {
  const { customer_id, items } = req.body;
  if (!customer_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "customer_id and at least one item are required" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const countRes = await client.query("SELECT COUNT(*) FROM challans");
    const challanNo = `CH-${String(Number(countRes.rows[0].count) + 1).padStart(4, "0")}`;

    const challanRes = await client.query(
      `INSERT INTO challans (challan_no, customer_id, created_by) VALUES ($1,$2,$3) RETURNING *`,
      [challanNo, customer_id, req.user?.id]
    );
    const challan = challanRes.rows[0];

    for (const item of items) {
      const productRes = await client.query("SELECT * FROM products WHERE id = $1", [item.product_id]);
      const product = productRes.rows[0];
      if (!product) throw new Error(`Product ${item.product_id} not found`);

      await client.query(
        `INSERT INTO challan_items (challan_id, product_id, product_name, unit_price, qty)
         VALUES ($1,$2,$3,$4,$5)`,
        [challan.id, product.id, product.name, product.price, item.qty]
      );
    }

    await client.query("COMMIT");
    res.status(201).json(challan);
  } catch (err: any) {
    await client.query("ROLLBACK");
    res.status(400).json({ error: err.message });
  } finally {
    client.release();
  }
});

// POST /api/challans/:id/confirm
// Checks stock for every line item; if any is short, rejects the WHOLE confirm
// with a clear error (no partial deduction). Otherwise deducts stock for all
// items and marks the challan confirmed, in one transaction.
router.post("/:id/confirm", requireRole("admin", "sales"), async (req: AuthedRequest, res) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const challanRes = await client.query("SELECT * FROM challans WHERE id = $1 FOR UPDATE", [req.params.id]);
    const challan = challanRes.rows[0];
    if (!challan) throw new Error("Challan not found");
    if (challan.status !== "draft") throw new Error(`Challan is already ${challan.status}`);

    const itemsRes = await client.query("SELECT * FROM challan_items WHERE challan_id = $1", [req.params.id]);
    const items = itemsRes.rows;

    for (const item of items) {
      const productRes = await client.query("SELECT * FROM products WHERE id = $1 FOR UPDATE", [item.product_id]);
      const product = productRes.rows[0];
      if (!product) throw new Error(`Product "${item.product_name}" no longer exists`);
      if (Number(product.current_stock) < Number(item.qty)) {
        throw new Error(
          `Insufficient stock for "${product.name}": have ${product.current_stock}, need ${item.qty}`
        );
      }
    }

    for (const item of items) {
      await client.query(
        `UPDATE products SET current_stock = current_stock - $1, updated_at = now() WHERE id = $2`,
        [item.qty, item.product_id]
      );
      await client.query(
        `INSERT INTO stock_movements (product_id, qty, direction, reason, created_by)
         VALUES ($1,$2,'OUT',$3,$4)`,
        [item.product_id, item.qty, `challan ${challan.challan_no}`, req.user?.id]
      );
    }

    const updated = await client.query(
      `UPDATE challans SET status = 'confirmed', confirmed_at = now() WHERE id = $1 RETURNING *`,
      [req.params.id]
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
