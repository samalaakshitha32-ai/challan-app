import { Router } from "express";
import { pool } from "../db/pool";
import { requireAuth } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/warehouse/movements?product_id=&limit=
// Full stock movement history, newest first. Optional filter by product.
router.get("/movements", async (req, res) => {
  const { product_id, limit } = req.query;
  const params: any[] = [];
  let where = "";
  if (product_id) {
    params.push(product_id);
    where = `WHERE sm.product_id = $${params.length}`;
  }
  params.push(Number(limit) || 100);
  const result = await pool.query(
    `SELECT sm.*, p.name AS product_name, p.sku, u.name AS created_by_name
     FROM stock_movements sm
     JOIN products p ON p.id = sm.product_id
     LEFT JOIN users u ON u.id = sm.created_by
     ${where}
     ORDER BY sm.created_at DESC
     LIMIT $${params.length}`,
    params
  );
  res.json(result.rows);
});

// GET /api/warehouse/stock-summary
// Current stock levels per location, with low-stock flag.
router.get("/stock-summary", async (_req, res) => {
  const result = await pool.query(
    `SELECT id, name, sku, category, location, current_stock, min_stock,
            (current_stock <= min_stock) AS low_stock
     FROM products
     ORDER BY location NULLS LAST, name`
  );
  res.json(result.rows);
});

export default router;