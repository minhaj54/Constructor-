import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config({ path: 'C:\\Users\\saqui\\OneDrive\\Desktop\\constructor\\.env' });
const pool = mysql.createPool({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT||3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, database: process.env.DB_NAME });
(async () => {
  const tables = ['users','sellers','customers','orders','order_items','products','customer_notes','customer_interactions','follow_ups','customer_tags','customer_segments'];
  for (const t of tables) {
    try {
      const [rows] = await pool.query(`SELECT COUNT(*) AS c FROM ${t}`);
      console.log(`${t}: ${rows[0].c} rows`);
    } catch (e) {
      console.log(`${t}: NOT EXISTS (${e.code})`);
    }
  }
  await pool.end();
})().catch(e=>{console.error(e);process.exit(1);});