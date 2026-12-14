
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./db");
const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// Home
app.get("/", (req, res) => {
  res.send("Welcome to NearKart API!");
});

// Status
app.get("/api/status", (req, res) => {
  res.json({
    success: true,
    message: "NearKart backend is running!"
  });
});

// Get products
app.get("/api/products", (req, res) => {
  const sql = `
    SELECT p.id, p.name, p.brand, p.description,
           c.name AS category
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ORDER BY p.id DESC
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({
        success: false,
        message: "Unable to fetch products"
      });
    }

    res.json({
      success: true,
      count: results.length,
      products: results
    });
  });
});

// Compare product prices
app.get("/api/compare/:productId", (req, res) => {
  const productId = Number(req.params.productId);

  if (!Number.isInteger(productId) || productId < 1) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID"
    });
  }

  const sql = `
    SELECT p.name AS product_name,
           s.name AS shop_name,
           s.address, s.city, s.phone,
           sp.price, sp.stock_quantity, sp.updated_at
    FROM shop_products sp
    JOIN products p ON p.id = sp.product_id
    JOIN shops s ON s.id = sp.shop_id
    WHERE p.id = ?
    ORDER BY sp.price ASC
  `;

  db.query(sql, [productId], (err, results) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({
        success: false,
        message: "Could not compare prices"
      });
    }

    res.json({
      success: true,
      count: results.length,
      comparisons: results
    });
  });
});

// Get shops by city
app.get("/api/shops", (req, res) => {
  const city = req.query.city;

  let sql = `
    SELECT id, name, address, city, phone,
           latitude, longitude, is_verified
    FROM shops
  `;

  const params = [];

  if (city && city.toLowerCase() !== "all") {
    sql += " WHERE LOWER(city) = LOWER(?)";
    params.push(city.trim());
  }

  sql += " ORDER BY name ASC";

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error(err.message);
      return res.status(500).json({
        success: false,
        message: "Unable to fetch shops"
      });
    }

    res.json({
      success: true,
      count: results.length,
      shops: results
    });
  });
});

app.listen(PORT, () => {
  console.log(`NearKart server running at http://localhost:${PORT}`);
});
