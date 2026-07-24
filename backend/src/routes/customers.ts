import { Router } from "express";
import { pool } from "../db/pool";
import { requireAuth, requireRole, AuthedRequest } from "../middleware/auth";

const router = Router();
router.use(requireAuth);

// GET /api/customers?search=xyz
router.get("/", async (req, res) => {
  const search = (req.query.search as string) || "";
  const result = await pool.query(
    `SELECT * FROM customers WHERE name ILIKE $1 OR phone ILIKE $1 OR business_name ILIKE $1 ORDER BY created_at DESC`,
    [`%${search}%`]
  );
  res.json(result.rows);
});

// GET /api/customers/:id
// GET /api/customers/:id
router.get("/:id", async (req, res) => {
  const result = await pool.query("SELECT * FROM customers WHERE id = $1", [req.params.id]);
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });

  const followups = await pool.query(
    "SELECT * FROM customer_followups WHERE customer_id = $1 ORDER BY created_at DESC",
    [req.params.id]
  );

  res.json({ ...result.rows[0], followups: followups.rows });
});

// POST /api/customers/:id/followups
router.post("/:id/followups", async (req: AuthedRequest, res) => {
  const { note } = req.body;
  if (!note) return res.status(400).json({ error: "note is required" });

  const result = await pool.query(
    "INSERT INTO customer_followups (customer_id, note, created_by) VALUES ($1,$2,$3) RETURNING *",
    [req.params.id, note, req.user?.id]
  );
  res.status(201).json(result.rows[0]);
});

// POST /api/customers
router.post("/", async (req: AuthedRequest, res) => {
  const { name, phone, email, address, gstin, business_name, customer_type, status, follow_up_date, notes } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });
  const result = await pool.query(
    `INSERT INTO customers (name, phone, email, address, gstin, business_name, customer_type, status, follow_up_date, notes, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [name, phone, email, address, gstin, business_name, customer_type, status || "active", follow_up_date || null, notes, req.user?.id]
  );
  res.status(201).json(result.rows[0]);
});

// PUT /api/customers/:id
router.put("/:id", async (req, res) => {
  const { name, phone, email, address, gstin, business_name, customer_type, status, follow_up_date, notes } = req.body;
  const result = await pool.query(
    `UPDATE customers SET name=$1, phone=$2, email=$3, address=$4, gstin=$5,
       business_name=$6, customer_type=$7, status=$8, follow_up_date=$9, notes=$10, updated_at=now()
     WHERE id=$11 RETURNING *`,
    [name, phone, email, address, gstin, business_name, customer_type, status, follow_up_date || null, notes, req.params.id]
  );
  if (!result.rows[0]) return res.status(404).json({ error: "Not found" });
  res.json(result.rows[0]);
});

// DELETE /api/customers/:id
router.delete("/:id", requireRole("admin"), async (req, res) => {
  await pool.query("DELETE FROM customers WHERE id = $1", [req.params.id]);
  res.status(204).send();
});

export default router;