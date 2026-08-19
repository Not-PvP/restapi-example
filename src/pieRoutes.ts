import express, { Router, type Request, type Response } from "express";
import { pool } from "./db.js";
import type { Pie } from "./types.js";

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

    const result = await pool.query<Pie>(queryText, queryParams);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// POST
pieRoutes.post("/", async(req: Request, res: Response) => {
  const { name, crust_type, filling, is_baked, slice_count }: Pie = req.body;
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
pieRoutes.put('/:id', async(req: Request, res: Response) => {
  const { id } = req.params;
  const { name, crust_type, filling, is_baked, slice_count }: Pie = req.body;
  try {
    const result = await pool.query(
      `UPDATE pies
       SET name = $1, crust_type = $2, filling = $3, is_baked = $4, slice_count = $5
       WHERE id = $6
       RETURNING *`,
      [name, crust_type, filling, is_baked, slice_count, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Pie not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
  
});

//DELETE
pieRoutes.delete('/:id', async(req: Request, res: Response) => {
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
