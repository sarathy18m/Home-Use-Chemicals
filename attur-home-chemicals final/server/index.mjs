import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { db, getAllProductsWithRatings, getStoreSettings } from './db.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(cors());
app.use(express.json({ limit: '1mb' }));

function requireAdmin(req, res, next) {
  const providedPin = String(req.headers['x-admin-pin'] || '');
  const settings = getStoreSettings(true);
  if (!providedPin || providedPin !== settings.adminPin) {
    return res.status(401).json({ error: 'Invalid admin PIN' });
  }
  next();
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, originalHash] = String(stored || '').split(':');
  if (!salt || !originalHash) return false;
  const hashBuffer = crypto.scryptSync(password, salt, 64);
  const originalBuffer = Buffer.from(originalHash, 'hex');
  if (hashBuffer.length !== originalBuffer.length) return false;
  return crypto.timingSafeEqual(hashBuffer, originalBuffer);
}

// ================= CUSTOMER AUTH ROUTES =================

app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim().slice(0, 80);
  const phone = String(req.body?.phone || '').replace(/[^\d+]/g, '').slice(0, 20);
  const password = String(req.body?.password || '');

  if (!name || phone.length < 10 || password.length < 4) {
    return res.status(400).json({
      error: 'Please enter your full name, valid 10-digit mobile number, and password (min 4 characters).',
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE phone = ?').get(phone);
  if (existing) {
    return res.status(409).json({
      error: 'This mobile number is already registered. Please Login instead.',
    });
  }

  const id = crypto.randomUUID();
  const sessionToken = crypto.randomBytes(24).toString('hex');
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO users (id, name, phone, passwordHash, isLoggedIn, sessionToken, lastLoginAt, createdAt)
    VALUES (?, ?, ?, ?, 1, ?, ?, ?)
  `).run(id, name, phone, hashPassword(password), sessionToken, now, now);

  res.status(201).json({
    sessionToken,
    user: { id, name, phone, isLoggedIn: true, lastLoginAt: now, createdAt: now },
  });
});

app.post('/api/auth/login', (req, res) => {
  const phone = String(req.body?.phone || '').replace(/[^\d+]/g, '').slice(0, 20);
  const password = String(req.body?.password || '');

  if (!phone || !password) {
    return res.status(400).json({ error: 'Mobile number and password are required.' });
  }

  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid mobile number or password.' });
  }

  const sessionToken = crypto.randomBytes(24).toString('hex');
  const now = new Date().toISOString();

  db.prepare(
    'UPDATE users SET isLoggedIn = 1, sessionToken = ?, lastLoginAt = ? WHERE id = ?',
  ).run(sessionToken, now, user.id);

  res.json({
    sessionToken,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      isLoggedIn: true,
      lastLoginAt: now,
      createdAt: user.createdAt,
    },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const token = String(req.headers['x-session-token'] || req.body?.sessionToken || '');
  if (token) {
    db.prepare('UPDATE users SET isLoggedIn = 0, sessionToken = NULL WHERE sessionToken = ?').run(
      token,
    );
  }
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const token = String(req.headers['x-session-token'] || '');
  if (!token) return res.status(401).json({ error: 'Not logged in' });
  const user = db
    .prepare('SELECT id, name, phone, isLoggedIn, lastLoginAt, createdAt FROM users WHERE sessionToken = ? AND isLoggedIn = 1')
    .get(token);
  if (!user) return res.status(401).json({ error: 'Session expired' });
  res.json({
    user: { ...user, isLoggedIn: Boolean(user.isLoggedIn) },
  });
});

// Public Store Settings (never exposes adminPin)
app.get('/api/store', (_req, res) => {
  res.json(getStoreSettings(false));
});

// Public Products with public star ratings
app.get('/api/products', (_req, res) => {
  res.json(getAllProductsWithRatings());
});

// Public Rating submission (visible to everyone as aggregate stars)
app.post('/api/products/:id/rate', (req, res) => {
  const { id } = req.params;
  const rating = Number(req.body?.rating);
  const customerName = String(req.body?.customerName || 'Verified Customer').trim().slice(0, 60);

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5' });
  }

  const product = db.prepare('SELECT id FROM products WHERE id = ?').get(id);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  db.prepare(
    'INSERT INTO ratings (id, productId, customerName, rating, createdAt) VALUES (?, ?, ?, ?, ?)',
  ).run(crypto.randomUUID(), id, customerName || 'Customer', rating, new Date().toISOString());

  const updated = getAllProductsWithRatings().find((p) => p.id === id);
  res.json(updated);
});

// Private Customer Feedback (ONLY visible to owner in Admin Dashboard)
app.post('/api/feedback', (req, res) => {
  const customerName = String(req.body?.customerName || '').trim().slice(0, 80);
  const phone = String(req.body?.phone || '').trim().slice(0, 30);
  const productId = req.body?.productId ? String(req.body.productId) : null;
  const rating = req.body?.rating ? Number(req.body.rating) : null;
  const message = String(req.body?.message || '').trim().slice(0, 1000);

  if (!customerName || !message) {
    return res.status(400).json({ error: 'Name and feedback message are required' });
  }

  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO feedback (id, customerName, phone, productId, rating, message, isRead, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
  ).run(crypto.randomUUID(), customerName, phone, productId, rating, message, now);

  if (productId && rating && rating >= 1 && rating <= 5) {
    db.prepare(
      'INSERT INTO ratings (id, productId, customerName, rating, createdAt) VALUES (?, ?, ?, ?, ?)',
    ).run(crypto.randomUUID(), productId, customerName, rating, now);
  }

  res.status(201).json({
    ok: true,
    messageEn: 'Your private feedback has been sent directly to the owner.',
    messageTa: 'உங்கள் தனிப்பட்ட கருத்து உரிமையாளருக்கு மட்டுமே அனுப்பப்பட்டது.',
  });
});

// Place Order + Compute Stock-Based Delivery ETA + Generate Owner WhatsApp Link
app.post('/api/orders', (req, res) => {
  const token = String(req.headers['x-session-token'] || '');
  const sessionUser = token
    ? db
        .prepare('SELECT id, phone FROM users WHERE sessionToken = ? AND isLoggedIn = 1')
        .get(token)
    : null;
  const customerName = String(req.body?.customerName || '').trim();
  const customerPhone = String(req.body?.customerPhone || '').trim();
  const deliveryZoneId = String(req.body?.deliveryZoneId || '').trim();
  const customerAddress = String(req.body?.customerAddress || '').trim();
  const notes = String(req.body?.notes || '').trim();
  const requestedItems = Array.isArray(req.body?.items) ? req.body.items : [];

  if (!customerName || !customerPhone || !deliveryZoneId || requestedItems.length === 0) {
    return res.status(400).json({ error: 'Customer name, phone, delivery zone, and items are required.' });
  }

  const settings = getStoreSettings(false);
  const zone = settings.deliveryZones.find((z) => z.id === deliveryZoneId);
  if (!zone) {
    return res.status(400).json({ error: 'Selected delivery zone is not supported.' });
  }

  const allProducts = getAllProductsWithRatings();
  const productMap = new Map(allProducts.map((p) => [p.id, p]));

  let subtotal = 0;
  let requiresBatchPrep = false;
  const verifiedItems = [];

  for (const item of requestedItems) {
    const prod = productMap.get(item.productId);
    const qty = Math.max(1, Math.min(99, Number(item.quantity) || 1));
    if (!prod) {
      return res.status(400).json({ error: `Product ${item.productId} not found.` });
    }
    const variant = prod.variants.find((v) => v.id === item.variantId);
    if (!variant) {
      return res.status(400).json({ error: `Pack size ${item.variantId} not found.` });
    }
    if (prod.stockStatus === 'out_of_stock' || variant.stockCount <= 0) {
      return res.status(400).json({
        error: `${prod.nameEn} (${variant.labelEn}) is currently out of stock.`,
      });
    }
    if (prod.stockStatus === 'low_stock' || qty > variant.stockCount) {
      requiresBatchPrep = true;
    }

    subtotal += variant.price * qty;
    verifiedItems.push({
      productId: prod.id,
      nameEn: prod.nameEn,
      nameTa: prod.nameTa,
      variantId: variant.id,
      labelEn: variant.labelEn,
      labelTa: variant.labelTa,
      unitPrice: variant.price,
      quantity: qty,
      lineTotal: variant.price * qty,
    });
  }

  // Update stock counts in SQLite
  const updateProductStmt = db.prepare(
    'UPDATE products SET variantsJson = ?, stockStatus = ?, updatedAt = ? WHERE id = ?',
  );
  const now = new Date().toISOString();

  for (const item of verifiedItems) {
    const prod = productMap.get(item.productId);
    const updatedVariants = prod.variants.map((v) => {
      if (v.id !== item.variantId) return v;
      return { ...v, stockCount: Math.max(0, v.stockCount - item.quantity) };
    });
    const totalStock = updatedVariants.reduce((sum, v) => sum + v.stockCount, 0);
    const nextStatus =
      totalStock === 0 ? 'out_of_stock' : totalStock <= 8 ? 'low_stock' : prod.stockStatus;
    updateProductStmt.run(JSON.stringify(updatedVariants), nextStatus, now, prod.id);
    prod.variants = updatedVariants;
    prod.stockStatus = nextStatus;
  }

  const deliveryFee = zone.fee;
  const totalAmount = subtotal + deliveryFee;
  const stockDecision = requiresBatchPrep ? 'batch_preparation' : 'ready_dispatch';
  const estimatedDeliveryEn = requiresBatchPrep ? zone.etaLowStockEn : zone.etaInStockEn;
  const estimatedDeliveryTa = requiresBatchPrep ? zone.etaLowStockTa : zone.etaInStockTa;

  const orderCode = `ATH-${Math.floor(1000 + Math.random() * 9000)}`;
  const cleanWaNumber = settings.whatsappNumber.replace(/[^\d]/g, '');

  const lines = [
    `*NEW ORDER — ${settings.brandNameEn}*`,
    `Order ID: ${orderCode}`,
    `Customer: ${customerName}`,
    `Phone: ${customerPhone}`,
    `Delivery/Pickup: ${zone.nameEn}`,
    customerAddress ? `Address/Landmark: ${customerAddress}` : null,
    '',
    '*Items:*',
    ...verifiedItems.map(
      (i) => `• ${i.nameEn} (${i.labelEn}) x ${i.quantity} = ₹${i.lineTotal}`,
    ),
    '',
    `Subtotal: ₹${subtotal}`,
    `Delivery Fee: ${deliveryFee === 0 ? 'FREE (Home Pickup)' : `₹${deliveryFee}`}`,
    `*Total Amount: ₹${totalAmount}*`,
    `Stock ETA: ${estimatedDeliveryEn}`,
    notes ? `Note: ${notes}` : null,
  ].filter(Boolean);

  const whatsappUrl = `https://wa.me/${cleanWaNumber}?text=${encodeURIComponent(lines.join('\n'))}`;

  db.prepare(`
    INSERT INTO orders (
      id, orderCode, userId, customerName, customerPhone, deliveryZoneId, deliveryZoneLabel,
      customerAddress, notes, itemsJson, subtotal, deliveryFee, totalAmount,
      stockDecision, estimatedDeliveryEn, estimatedDeliveryTa, whatsappUrl, status, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)
  `).run(
    crypto.randomUUID(),
    orderCode,
    sessionUser ? sessionUser.id : null,
    customerName,
    customerPhone,
    zone.id,
    zone.nameEn,
    customerAddress,
    notes,
    JSON.stringify(verifiedItems),
    subtotal,
    deliveryFee,
    totalAmount,
    stockDecision,
    estimatedDeliveryEn,
    estimatedDeliveryTa,
    whatsappUrl,
    now,
  );

  res.status(201).json({
    orderCode,
    customerName,
    deliveryZone: zone,
    items: verifiedItems,
    subtotal,
    deliveryFee,
    totalAmount,
    stockDecision,
    estimatedDeliveryEn,
    estimatedDeliveryTa,
    whatsappUrl,
    createdAt: now,
  });
});

// Logged-in customer's own order history
app.get('/api/orders/mine', (req, res) => {
  const token = String(req.headers['x-session-token'] || '');
  if (!token) return res.status(401).json({ error: 'Login required' });
  const user = db
    .prepare('SELECT id, phone FROM users WHERE sessionToken = ? AND isLoggedIn = 1')
    .get(token);
  if (!user) return res.status(401).json({ error: 'Session expired' });

  const rows = db
    .prepare(
      'SELECT * FROM orders WHERE userId = ? OR customerPhone = ? ORDER BY createdAt DESC LIMIT 30',
    )
    .all(user.id, user.phone);

  res.json(
    rows.map((r) => ({
      ...r,
      items: JSON.parse(r.itemsJson),
    })),
  );
});

// ================= OWNER ADMIN ROUTES =================

app.post('/api/admin/verify', (req, res) => {
  const pin = String(req.body?.pin || '');
  const settings = getStoreSettings(true);
  if (pin !== settings.adminPin) {
    return res.status(401).json({ error: 'Incorrect PIN' });
  }
  res.json({ ok: true });
});

app.get('/api/admin/settings', requireAdmin, (_req, res) => {
  res.json(getStoreSettings(false));
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const current = getStoreSettings(true);
  const b = req.body || {};

  const nextPin = b.newPin && String(b.newPin).trim().length >= 4
    ? String(b.newPin).trim()
    : current.adminPin;

  db.prepare(`
    UPDATE store_settings SET
      brandNameEn = ?,
      brandNameTa = ?,
      whatsappNumber = ?,
      pickupAddressEn = ?,
      pickupAddressTa = ?,
      noShopNoticeEn = ?,
      noShopNoticeTa = ?,
      mapQuery = ?,
      deliveryZonesJson = ?,
      adminPin = ?
    WHERE id = 1
  `).run(
    String(b.brandNameEn ?? current.brandNameEn),
    String(b.brandNameTa ?? current.brandNameTa),
    String(b.whatsappNumber ?? current.whatsappNumber),
    String(b.pickupAddressEn ?? current.pickupAddressEn),
    String(b.pickupAddressTa ?? current.pickupAddressTa),
    String(b.noShopNoticeEn ?? current.noShopNoticeEn),
    String(b.noShopNoticeTa ?? current.noShopNoticeTa),
    String(b.mapQuery ?? current.mapQuery),
    JSON.stringify(Array.isArray(b.deliveryZones) ? b.deliveryZones : current.deliveryZones),
    nextPin,
  );

  res.json(getStoreSettings(false));
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const b = req.body || {};
  if (!b.nameEn || !Array.isArray(b.variants) || b.variants.length === 0) {
    return res.status(400).json({ error: 'Product name and at least one pack size variant are required.' });
  }

  const id = `chem-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO products (
      id, nameEn, nameTa, categoryEn, categoryTa,
      descriptionEn, descriptionTa, usageEn, usageTa, safetyNoteEn, safetyNoteTa,
      image, stockStatus, deliveryDaysInStock, deliveryDaysLowStock,
      variantsJson, isFeatured, createdAt, updatedAt
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    String(b.nameEn),
    String(b.nameTa || b.nameEn),
    String(b.categoryEn || 'Home Chemicals'),
    String(b.categoryTa || 'வீட்டு உபயோக கெமிக்கல்'),
    String(b.descriptionEn || ''),
    String(b.descriptionTa || b.descriptionEn || ''),
    String(b.usageEn || ''),
    String(b.usageTa || b.usageEn || ''),
    String(b.safetyNoteEn || 'Keep out of reach of children.'),
    String(b.safetyNoteTa || 'குழந்தைகள் கைக்கு எட்டாத இடத்தில் வைக்கவும்.'),
    String(b.image || '/images/chem-phenoil.svg'),
    ['in_stock', 'low_stock', 'out_of_stock'].includes(b.stockStatus) ? b.stockStatus : 'in_stock',
    String(b.deliveryDaysInStock || '1–2 days'),
    String(b.deliveryDaysLowStock || '3–4 days'),
    JSON.stringify(b.variants),
    b.isFeatured ? 1 : 0,
    now,
    now,
  );

  const created = getAllProductsWithRatings().find((p) => p.id === id);
  res.status(201).json(created);
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const b = req.body || {};
  const now = new Date().toISOString();

  db.prepare(`
    UPDATE products SET
      nameEn = ?,
      nameTa = ?,
      categoryEn = ?,
      categoryTa = ?,
      descriptionEn = ?,
      descriptionTa = ?,
      usageEn = ?,
      usageTa = ?,
      safetyNoteEn = ?,
      safetyNoteTa = ?,
      image = ?,
      stockStatus = ?,
      deliveryDaysInStock = ?,
      deliveryDaysLowStock = ?,
      variantsJson = ?,
      isFeatured = ?,
      updatedAt = ?
    WHERE id = ?
  `).run(
    String(b.nameEn ?? existing.nameEn),
    String(b.nameTa ?? existing.nameTa),
    String(b.categoryEn ?? existing.categoryEn),
    String(b.categoryTa ?? existing.categoryTa),
    String(b.descriptionEn ?? existing.descriptionEn),
    String(b.descriptionTa ?? existing.descriptionTa),
    String(b.usageEn ?? existing.usageEn),
    String(b.usageTa ?? existing.usageTa),
    String(b.safetyNoteEn ?? existing.safetyNoteEn),
    String(b.safetyNoteTa ?? existing.safetyNoteTa),
    String(b.image ?? existing.image),
    ['in_stock', 'low_stock', 'out_of_stock'].includes(b.stockStatus)
      ? b.stockStatus
      : existing.stockStatus,
    String(b.deliveryDaysInStock ?? existing.deliveryDaysInStock),
    String(b.deliveryDaysLowStock ?? existing.deliveryDaysLowStock),
    JSON.stringify(Array.isArray(b.variants) ? b.variants : JSON.parse(existing.variantsJson)),
    b.isFeatured !== undefined ? (b.isFeatured ? 1 : 0) : existing.isFeatured,
    now,
    id,
  );

  const updated = getAllProductsWithRatings().find((p) => p.id === id);
  res.json(updated);
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.get('/api/admin/feedback', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM feedback ORDER BY createdAt DESC').all();
  res.json(
    rows.map((r) => ({
      ...r,
      isRead: Boolean(r.isRead),
    })),
  );
});

app.patch('/api/admin/feedback/:id/read', requireAdmin, (req, res) => {
  db.prepare('UPDATE feedback SET isRead = 1 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.delete('/api/admin/feedback/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM feedback WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const rows = db.prepare('SELECT * FROM orders ORDER BY createdAt DESC LIMIT 50').all();
  res.json(
    rows.map((r) => ({
      ...r,
      items: JSON.parse(r.itemsJson),
    })),
  );
});

app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const status = String(req.body?.status || 'confirmed');
  if (!['new', 'confirmed', 'delivered'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ ok: true });
});

app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM orders WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/users', requireAdmin, (_req, res) => {
  const rows = db
    .prepare(
      'SELECT id, name, phone, isLoggedIn, lastLoginAt, createdAt FROM users ORDER BY isLoggedIn DESC, lastLoginAt DESC',
    )
    .all();
  const users = rows.map((u) => ({
    ...u,
    isLoggedIn: Boolean(u.isLoggedIn),
  }));
  const loggedInUsers = users.filter((u) => u.isLoggedIn);
  res.json({
    loggedInCount: loggedInUsers.length,
    totalCount: users.length,
    loggedInUsers,
    allUsers: users,
  });
});

app.post('/api/admin/users/:id/logout', requireAdmin, (req, res) => {
  db.prepare('UPDATE users SET isLoggedIn = 0, sessionToken = NULL WHERE id = ?').run(
    req.params.id,
  );
  res.json({ ok: true });
});

app.delete('/api/admin/users/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Serve built React app in production
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Attur Home Care API & Store running on http://localhost:${PORT}`);
});
