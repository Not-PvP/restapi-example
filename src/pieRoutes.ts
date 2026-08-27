import express, { Router, type Request, type Response } from "express";
import { pool } from "./db.js";
import { validateResource } from "./validate.js";
import { createPieSchema, updatePieSchema } from "./schemas.js";
import { authenticateToken } from "./authMiddleware.js";

export const pieRoutes = Router();

// GET
pieRoutes.get("/", async (req: Request, res: Response) => {
  // access the db
  const { search } = req.query;

  try {
    let queryText = 'SELECT * FROM pies';
    const queryParams: (string | number)[] = [];

    if (search && typeof search === 'string') {
      queryText += ' WHERE name ILIKE $1';
      queryParams.push(`%${search}%`);
    }

    queryText += ' ORDER BY id ASC';

    const result = await pool.query(queryText, queryParams);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// POST
pieRoutes.post("/", authenticateToken, validateResource(createPieSchema), async(req: Request, res: Response) => {
  const { name, crust_type, filling, is_baked, slice_count } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO pies (name, crust_type, filling, is_baked, slice_count)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [name, crust_type, filling, is_baked ?? false, slice_count ?? 8]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// PUT
pieRoutes.put(
  "/:id",
  authenticateToken,
  validateResource(updatePieSchema),
  async (req: Request, res: Response) => {
    const { id } = req.params;
    const { name, crust_type, filling, is_baked, slice_count } = req.body;
    try {
      let query = `UPDATE pies SET`;
      let i = 1;
      const presentParams = [];
      // if name is present, add it to the SQL string
      if (name) {
        query += ` name = $${i++} `;
        presentParams.push(name);
      }

      if (crust_type) {
        query += ` crust_type = $${i++} `;
        presentParams.push(crust_type);
      }

      if (filling) {
        query += ` filling = $${i++} `;
        presentParams.push(filling);
      }

      if (is_baked) {
        query += ` is_baked = $${i++} `;
        presentParams.push(is_baked);
      }

      if (slice_count) {
        query += ` slice_count = $${i++} `;
        presentParams.push(slice_count);
      }

      query += ` WHERE id = $${i} RETURNING *`;
      presentParams.push(id);
      const result = await pool.query(query, presentParams);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Pie not found" });
      }
      res.json(result.rows[0]);
    } catch (error) {
      res.status(500).json({ error: (error as Error).message });
    }
  }
);

//DELETE
pieRoutes.delete('/:id', authenticateToken, async(req: Request, res: Response) => {
  const { id } = req.params;
  try {
    const result = await pool.query(
      `DELETE FROM pies
       WHERE id = $1
       RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pie not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});
