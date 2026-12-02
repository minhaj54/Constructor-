const http = require('http');

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const reqOpts = {
      hostname: '127.0.0.1',
      port: 3001,
      path,
      method: options.method || 'GET',
      headers: options.headers || {},
      timeout: 5000,
    };
    if (options.body) {
      reqOpts.headers['Content-Type'] = 'application/json';
      reqOpts.headers['Content-Length'] = Buffer.byteLength(options.body);
    }
    const req = http.request(reqOpts, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, headers: res.headers, body: data });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
    if (options.body) req.write(options.body);
    req.end();
  });
}

async function main() {
  try {
    console.log('=== Health Check (no auth) ===');
    const health = await request('/api/health');
    console.log('Status:', health.status);
    console.log('Body:', health.body);

    console.log('\n=== Auth Me (no cookie) ===');
    const me = await request('/api/auth/me');
    console.log('Status:', me.status);
    console.log('Body:', me.body);

    console.log('\n=== Seller Profile (no cookie) ===');
    const profile = await request('/api/seller/profile');
    console.log('Status:', profile.status);
    console.log('Body:', profile.body);

    console.log('\n=== Seller Products (no cookie) ===');
    const products = await request('/api/seller/products');
    console.log('Status:', products.status);
    console.log('Body:', products.body);

    console.log('\n=== Seller Orders (no cookie) ===');
    const orders = await request('/api/seller/orders');
    console.log('Status:', orders.status);
    console.log('Body:', orders.body);

    console.log('\n=== Seller Inventory (no cookie) ===');
    const inventory = await request('/api/seller/inventory');
    console.log('Status:', inventory.status);
    console.log('Body:', inventory.body);

    console.log('\n=== Seller Analytics (no cookie) ===');
    const analytics = await request('/api/seller/analytics');
    console.log('Status:', analytics.status);
    console.log('Body:', analytics.body);

  } catch (error) {
    console.error('Error:', error.message);
  }
}

main();
