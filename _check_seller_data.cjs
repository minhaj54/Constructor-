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
    // Check products by seller
    console.log('=== Products by seller ===');
    const [products] = await pool.query(`
      SELECT p.id, p.product_name, p.seller_id, p.status, p.category_id, p.stock_quantity, p.price
      FROM products p
      ORDER BY p.seller_id, p.id
    `);
    console.log(JSON.stringify(products, null, 2));

    // Check all required tables
    console.log('\n=== Required tables ===');
    const tables = ['users', 'sellers', 'products', 'categories', 'product_images', 
                    'product_approvals', 'inventory', 'orders', 'order_items', 
                    'deliveries', 'seller_payouts', 'payments', 'stock_movements',
                    'brands', 'subcategories', 'addresses', 'coupons'];
    for (const table of tables) {
      const [rows] = await pool.query("SHOW TABLES LIKE ?", [table]);
      const count = rows.length > 0 ? await pool.query(`SELECT COUNT(*) AS cnt FROM \`${table}\``) : [{cnt: 'N/A'}];
      console.log(`${table}: exists=${rows.length > 0}, count=${count[0][0].cnt}`);
    }

    // Check sellers joined with products
    console.log('\n=== Sellers with product counts ===');
    const [sellerProducts] = await pool.query(`
      SELECT s.id AS sellerId, s.business_name, s.status,
             COUNT(p.id) AS productCount
      FROM sellers s
      LEFT JOIN products p ON p.seller_id = s.id
      GROUP BY s.id, s.business_name, s.status
    `);
    console.log(JSON.stringify(sellerProducts, null, 2));

    // Check orders by seller
    console.log('\n=== Orders by seller ===');
    const [ordersBySeller] = await pool.query(`
      SELECT s.id AS sellerId, s.business_name,
             COUNT(DISTINCT o.id) AS orderCount
      FROM sellers s
      LEFT JOIN products p ON p.seller_id = s.id
      LEFT JOIN order_items oi ON oi.product_id = p.id
      LEFT JOIN orders o ON o.id = oi.order_id
      GROUP BY s.id, s.business_name
    `);
    console.log(JSON.stringify(ordersBySeller, null, 2));

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await pool.end();
  }
}

main();
