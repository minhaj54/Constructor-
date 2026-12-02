const mysql = require('mysql2/promise');

async function main() {
  const pool = mysql.createPool({
    host: '127.0.0.1',
    port: 3306,
    user: 'root',
    password: 'Saquib2006@',
    database: 'construction_marketplace',
  });
  try {
    // Check orders table schema
    console.log('=== Orders table schema ===');
    const [ordersCols] = await pool.query("SHOW COLUMNS FROM orders");
    console.log(JSON.stringify(ordersCols, null, 2));

    // Check order_items table schema
    console.log('\n=== Order items table schema ===');
    const [oiCols] = await pool.query("SHOW COLUMNS FROM order_items");
    console.log(JSON.stringify(oiCols, null, 2));

    // Check inventory table schema
    console.log('\n=== Inventory table schema ===');
    const [invCols] = await pool.query("SHOW COLUMNS FROM inventory");
    console.log(JSON.stringify(invCols, null, 2));

    // Check stock_movements table schema
    console.log('\n=== Stock movements table schema ===');
    const [smCols] = await pool.query("SHOW COLUMNS FROM stock_movements");
    console.log(JSON.stringify(smCols, null, 2));

    // Check seller_payouts table schema
    console.log('\n=== Seller payouts table schema ===');
    const [spCols] = await pool.query("SHOW COLUMNS FROM seller_payouts");
    console.log(JSON.stringify(spCols, null, 2));

    // Check payments table schema
    console.log('\n=== Payments table schema ===');
    const [payCols] = await pool.query("SHOW COLUMNS FROM payments");
    console.log(JSON.stringify(payCols, null, 2));

    // Test the analytics query directly (without auth)
    console.log('\n=== Test analytics summary query ===');
    try {
      const [summary] = await pool.execute(
        "SELECT COUNT(DISTINCT o.id) AS orderCount," +
        " COALESCE(SUM(oi.total_price), 0) AS grossSales" +
        " FROM order_items oi JOIN products p ON p.id = oi.product_id JOIN orders o ON o.id = oi.order_id WHERE p.seller_id = ?",
        [1]
      );
      console.log('Analytics summary works:', JSON.stringify(summary, null, 2));
    } catch (e) {
      console.log('Analytics summary FAILED:', e.message);
    }

    // Test the seller orders query directly
    console.log('\n=== Test seller orders query ===');
    try {
      const [orders] = await pool.execute(`
        SELECT o.id AS orderId, o.order_status AS status, o.payment_status AS paymentStatus, o.created_at AS createdAt,
               o.total_amount AS orderTotal, u.name AS customer,
               oi.product_id AS productId, oi.product_name AS product, c.name AS category,
               oi.quantity AS quantity, oi.unit_price AS unitPrice, oi.total_price AS amount
        FROM order_items oi
        JOIN products p ON p.id = oi.product_id
        JOIN categories c ON c.id = p.category_id
        JOIN orders o ON o.id = oi.order_id
        JOIN users u ON u.id = o.user_id
        WHERE p.seller_id = ?
        ORDER BY o.created_at DESC, o.id DESC, oi.id ASC
      `, [1]);
      console.log('Seller orders works, count:', orders.length);
    } catch (e) {
      console.log('Seller orders FAILED:', e.message);
    }

    // Test the seller inventory query directly
    console.log('\n=== Test seller inventory query ===');
    try {
      const [inventory] = await pool.execute(`
        SELECT p.id AS productId, p.product_name AS name, p.sku, p.unit,
               p.category_id AS categoryId, c.name AS category,
               p.stock_quantity AS stock, COALESCE(i.available_quantity, p.stock_quantity, 0) AS availableQuantity,
               COALESCE(i.reserved_quantity, 0) AS reservedQuantity,
               COALESCE(i.low_stock_alert, 10) AS lowStockAlert,
               p.updated_at AS updatedAt
        FROM products p
        LEFT JOIN inventory i ON i.product_id = p.id
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.seller_id = ?
        ORDER BY p.product_name ASC
      `, [1]);
      console.log('Seller inventory works, count:', inventory.length);
      console.log(JSON.stringify(inventory, null, 2));
    } catch (e) {
      console.log('Seller inventory FAILED:', e.message);
    }

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

main();
