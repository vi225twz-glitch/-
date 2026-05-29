const express = require('express');
const router = express.Router();
const db = require('../middleware/db');

// GET sales by date range
router.get('/', async (req, res) => {
  try {
    const { start_date, end_date, date } = req.query;
    let query = `SELECT s.*, p.category as product_category 
                 FROM sales s 
                 LEFT JOIN products p ON s.product_id = p.id
                 WHERE 1=1`;
    const params = [];

    if (date) {
      query += ' AND s.sale_date = ?';
      params.push(date);
    } else if (start_date && end_date) {
      query += ' AND s.sale_date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }
    query += ' ORDER BY s.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET today summary
router.get('/today-summary', async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const [summary] = await db.query(
      `SELECT 
        COUNT(*) as total_transactions,
        SUM(quantity) as total_items,
        SUM(total_revenue) as total_revenue,
        SUM(cost_of_goods) as total_cost,
        SUM(profit) as total_profit,
        SUM(discount_amount) as total_discount
       FROM sales WHERE sale_date = ?`,
      [today]
    );
    const [byProduct] = await db.query(
      `SELECT product_name, product_id,
        SUM(quantity) as qty_sold,
        SUM(total_revenue) as revenue,
        SUM(cost_of_goods) as cost,
        SUM(profit) as profit,
        discount_type,
        SUM(discount_amount) as total_discount
       FROM sales WHERE sale_date = ?
       GROUP BY product_name, product_id, discount_type`,
      [today]
    );
    res.json({ success: true, summary: summary[0], byProduct });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST record a sale
router.post('/', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const {
      sale_date, product_id, quantity,
      discount_type, discount_amount, discount_note
    } = req.body;

    // Get product info
    const [[product]] = await conn.query('SELECT * FROM products WHERE id = ?', [product_id]);
    if (!product) throw new Error('ไม่พบสินค้า');
    if (product.stock < quantity) throw new Error('สินค้าในสต็อกไม่เพียงพอ');

    // Calculate cost from recipes
    const [recipeItems] = await conn.query(
      `SELECT r.quantity_per_unit, i.cost_per_unit
       FROM recipes r JOIN ingredients i ON r.ingredient_id = i.id
       WHERE r.product_id = ?`,
      [product_id]
    );
    const costPerUnit = recipeItems.reduce((sum, r) => sum + (r.quantity_per_unit * r.cost_per_unit), 0);

    // Calculate revenue
    const original_price = product.selling_price;
    let unit_price = original_price;
    let actual_discount = 0;
    let actual_quantity = quantity;

    if (discount_type === 'discount') {
      unit_price = original_price - (discount_amount || 0);
      actual_discount = discount_amount || 0;
    } else if (discount_type === 'free') {
      // discount_amount = number of free items
      actual_quantity = quantity - (discount_amount || 0);
    }

    const total_revenue = unit_price * actual_quantity;
    const cost_of_goods = costPerUnit * quantity;

    // Insert sale
    const [result] = await conn.query(
      `INSERT INTO sales 
        (sale_date, product_id, product_name, quantity, unit_price, original_price, 
         discount_type, discount_amount, discount_note, total_revenue, cost_of_goods)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      [sale_date || new Date().toISOString().split('T')[0],
       product_id, product.name, quantity, unit_price, original_price,
       discount_type || 'none', discount_amount || 0, discount_note || null,
       total_revenue, cost_of_goods]
    );

    // Deduct product stock
    await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [quantity, product_id]);

    // Deduct ingredient stock based on recipe
    if (recipeItems.length > 0) {
      const [fullRecipe] = await conn.query(
        `SELECT r.ingredient_id, r.quantity_per_unit, i.name, i.unit, i.cost_per_unit
         FROM recipes r JOIN ingredients i ON r.ingredient_id = i.id
         WHERE r.product_id = ?`,
        [product_id]
      );
      for (const item of fullRecipe) {
        const qty_used = item.quantity_per_unit * quantity;
        await conn.query(
          'UPDATE ingredients SET quantity = GREATEST(0, quantity - ?) WHERE id = ?',
          [qty_used, item.ingredient_id]
        );
        // Log usage
        await conn.query(
          `INSERT INTO daily_ingredient_usage 
            (usage_date, ingredient_id, ingredient_name, quantity_used, unit, cost_per_unit, total_cost, note)
           VALUES (?,?,?,?,?,?,?,?)`,
          [sale_date || new Date().toISOString().split('T')[0],
           item.ingredient_id, item.name, qty_used, item.unit,
           item.cost_per_unit, qty_used * item.cost_per_unit,
           `จากการขาย: ${product.name} x${quantity}`]
        );
      }
    }

    await conn.commit();
    res.json({ success: true, id: result.insertId, message: 'บันทึกการขายสำเร็จ' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, error: err.message });
  } finally {
    conn.release();
  }
});

// DELETE sale
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM sales WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'ลบรายการสำเร็จ' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
