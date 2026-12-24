import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import { tables, menuItems, orders, orderItems, users } from './src/db/schema.ts';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import { eq, and, desc, sql } from 'drizzle-orm';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // ==========================================
  // API ROUTES - SECURED WITH requireAuth
  // ==========================================

  // Get current user profile
  app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.dbUser });
  });

  // Table management endpoints
  app.get('/api/tables', requireAuth, async (req: AuthRequest, res) => {
    try {
      const allTables = await db.select().from(tables).orderBy(tables.number);
      res.json(allTables);
    } catch (error: any) {
      console.error('Error fetching tables:', error);
      res.status(500).json({ error: 'Failed to fetch tables' });
    }
  });

  app.post('/api/tables', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.dbUser?.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden: Admin access required' });
      }
      const { number, capacity } = req.body;
      if (!number || !capacity) {
        return res.status(400).json({ error: 'Number and capacity are required' });
      }
      const newTable = await db.insert(tables)
        .values({ number, capacity })
        .returning();
      res.status(201).json(newTable[0]);
    } catch (error: any) {
      console.error('Error creating table:', error);
      res.status(500).json({ error: 'Failed to create table. The table number might already exist.' });
    }
  });

  app.put('/api/tables/:id/status', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }
      const updated = await db.update(tables)
        .set({ status })
        .where(eq(tables.id, parseInt(id)))
        .returning();
      if (updated.length === 0) {
        return res.status(404).json({ error: 'Table not found' });
      }
      res.json(updated[0]);
    } catch (error: any) {
      console.error('Error updating table status:', error);
      res.status(500).json({ error: 'Failed to update table status' });
    }
  });

  // Menu management endpoints
  app.get('/api/menu', requireAuth, async (req: AuthRequest, res) => {
    try {
      const menu = await db.select().from(menuItems).orderBy(menuItems.category, menuItems.name);
      res.json(menu);
    } catch (error: any) {
      console.error('Error fetching menu items:', error);
      res.status(500).json({ error: 'Failed to fetch menu items' });
    }
  });

  app.post('/api/menu', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.dbUser?.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden: Admin access required' });
      }
      const { name, description, price, category, image, inStock } = req.body;
      if (!name || price === undefined || !category) {
        return res.status(400).json({ error: 'Name, price, and category are required' });
      }
      const newItem = await db.insert(menuItems)
        .values({ name, description, price, category, image, inStock })
        .returning();
      res.status(201).json(newItem[0]);
    } catch (error: any) {
      console.error('Error creating menu item:', error);
      res.status(500).json({ error: 'Failed to create menu item' });
    }
  });

  app.put('/api/menu/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.dbUser?.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden: Admin access required' });
      }
      const { id } = req.params;
      const { name, description, price, category, image, inStock } = req.body;
      const updated = await db.update(menuItems)
        .set({ name, description, price, category, image, inStock })
        .where(eq(menuItems.id, parseInt(id)))
        .returning();
      if (updated.length === 0) {
        return res.status(404).json({ error: 'Menu item not found' });
      }
      res.json(updated[0]);
    } catch (error: any) {
      console.error('Error updating menu item:', error);
      res.status(500).json({ error: 'Failed to update menu item' });
    }
  });

  app.delete('/api/menu/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.dbUser?.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden: Admin access required' });
      }
      const { id } = req.params;
      const deleted = await db.delete(menuItems)
        .where(eq(menuItems.id, parseInt(id)))
        .returning();
      if (deleted.length === 0) {
        return res.status(404).json({ error: 'Menu item not found' });
      }
      res.json({ message: 'Menu item deleted successfully', deleted: deleted[0] });
    } catch (error: any) {
      console.error('Error deleting menu item:', error);
      res.status(500).json({ error: 'Failed to delete menu item. It might be linked to existing orders.' });
    }
  });

  // Orders management endpoints
  app.get('/api/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      // Fetch orders. We fetch orders joined with table details
      const activeOrders = await db.select({
        id: orders.id,
        tableId: orders.tableId,
        tableNumber: tables.number,
        status: orders.status,
        totalAmount: orders.totalAmount,
        createdAt: orders.createdAt,
        waiterName: users.name,
      })
      .from(orders)
      .leftJoin(tables, eq(orders.tableId, tables.id))
      .leftJoin(users, eq(orders.userId, users.id))
      .orderBy(desc(orders.createdAt));

      // For each order, fetch its order items
      const ordersWithItems = await Promise.all(activeOrders.map(async (order) => {
        const items = await db.select({
          id: orderItems.id,
          quantity: orderItems.quantity,
          notes: orderItems.notes,
          menuItemId: orderItems.menuItemId,
          name: menuItems.name,
          price: menuItems.price,
          category: menuItems.category,
        })
        .from(orderItems)
        .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
        .where(eq(orderItems.orderId, order.id));

        return { ...order, items };
      }));

      res.json(ordersWithItems);
    } catch (error: any) {
      console.error('Error fetching orders:', error);
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });

  app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { tableId, items } = req.body; // items: Array<{ menuItemId: number, quantity: number, notes?: string }>
      if (!tableId || !items || !items.length) {
        return res.status(400).json({ error: 'Table selection and items are required' });
      }

      // Calculate total price based on DB menu items to prevent client tampering
      let calculatedTotal = 0;
      const orderItemsToInsert: Array<{ menuItemId: number; quantity: number; notes: string | null }> = [];

      for (const item of items) {
        const menuItem = await db.select().from(menuItems).where(eq(menuItems.id, item.menuItemId));
        if (menuItem.length === 0) {
          return res.status(400).json({ error: `Menu item with id ${item.menuItemId} not found` });
        }
        calculatedTotal += menuItem[0].price * item.quantity;
        orderItemsToInsert.push({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          notes: item.notes || null,
        });
      }

      // Create order
      const newOrder = await db.insert(orders)
        .values({
          tableId,
          userId: req.dbUser?.id,
          status: 'pending',
          totalAmount: calculatedTotal,
        })
        .returning();

      const createdOrderId = newOrder[0].id;

      // Create order items
      const itemsWithOrderId = orderItemsToInsert.map(item => ({
        ...item,
        orderId: createdOrderId,
      }));
      await db.insert(orderItems).values(itemsWithOrderId);

      // Update table status to occupied
      await db.update(tables)
        .set({ status: 'occupied' })
        .where(eq(tables.id, tableId));

      res.status(201).json({ orderId: createdOrderId, totalAmount: calculatedTotal });
    } catch (error: any) {
      console.error('Error placing order:', error);
      res.status(500).json({ error: 'Failed to place order' });
    }
  });

  app.put('/api/orders/:id/status', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ error: 'Status is required' });
      }

      // Update order status
      const updated = await db.update(orders)
        .set({ status })
        .where(eq(orders.id, parseInt(id)))
        .returning();

      if (updated.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // If status is paid, update the table status back to available or needs_cleaning
      if (status === 'paid' && updated[0].tableId) {
        await db.update(tables)
          .set({ status: 'needs_cleaning' }) // standard workflow: clear the table and mark for cleaning
          .where(eq(tables.id, updated[0].tableId));
      }

      res.json(updated[0]);
    } catch (error: any) {
      console.error('Error updating order status:', error);
      res.status(500).json({ error: 'Failed to update order status' });
    }
  });

  // Statistics and Analytics endpoint for Admin Dashboard
  app.get('/api/stats', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (req.dbUser?.role !== 'admin') {
        return res.status(403).json({ error: 'Forbidden: Admin access required' });
      }

      // 1. Total revenue (sum of all paid orders)
      const paidOrders = await db.select().from(orders).where(eq(orders.status, 'paid'));
      const totalRevenue = paidOrders.reduce((sum, order) => sum + order.totalAmount, 0);

      // 2. Table occupancy statistics
      const allTables = await db.select().from(tables);
      const totalTables = allTables.length;
      const occupiedTables = allTables.filter(t => t.status === 'occupied' || t.status === 'billing').length;

      // 3. Orders by category
      const orderItemsWithCategory = await db.select({
        category: menuItems.category,
        quantity: orderItems.quantity,
        price: menuItems.price,
      })
      .from(orderItems)
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(eq(orders.status, 'paid'));

      const revenueByCategory: Record<string, number> = {};
      orderItemsWithCategory.forEach(item => {
        const itemRev = item.price * item.quantity;
        revenueByCategory[item.category] = (revenueByCategory[item.category] || 0) + itemRev;
      });

      const categoryData = Object.entries(revenueByCategory).map(([category, amount]) => ({
        name: category.charAt(0).toUpperCase() + category.slice(1),
        value: Math.round(amount / 100), // convert to dollars
      }));

      // 4. Daily revenue (paid orders grouped by date)
      const dailyRevenueMap: Record<string, number> = {};
      paidOrders.forEach(order => {
        if (order.createdAt) {
          const dateStr = order.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          dailyRevenueMap[dateStr] = (dailyRevenueMap[dateStr] || 0) + order.totalAmount;
        }
      });

      const dailyRevenueData = Object.entries(dailyRevenueMap).map(([date, amount]) => ({
        date,
        revenue: Math.round(amount / 100),
      })).slice(-7); // take last 7 days

      // 5. Popular items
      const itemsCount = await db.select({
        name: menuItems.name,
        count: sql<number>`SUM(${orderItems.quantity})`,
      })
      .from(orderItems)
      .innerJoin(menuItems, eq(orderItems.menuItemId, menuItems.id))
      .groupBy(menuItems.name)
      .orderBy(desc(sql`SUM(${orderItems.quantity})`))
      .limit(5);

      res.json({
        totalRevenue: Math.round(totalRevenue / 100), // in dollars
        totalTables,
        occupiedTables,
        occupancyRate: totalTables > 0 ? Math.round((occupiedTables / totalTables) * 100) : 0,
        categoryData: categoryData.length ? categoryData : [
          { name: 'Starters', value: 0 },
          { name: 'Mains', value: 0 },
          { name: 'Desserts', value: 0 },
          { name: 'Drinks', value: 0 },
        ],
        dailyRevenueData: dailyRevenueData.length ? dailyRevenueData : [
          { date: 'Today', revenue: 0 },
        ],
        popularItems: itemsCount.map(item => ({
          name: item.name,
          orders: Number(item.count),
        })),
      });
    } catch (error: any) {
      console.error('Error generating statistics:', error);
      res.status(500).json({ error: 'Failed to generate statistics' });
    }
  });

  // ==========================================
  // VITE DEVELOPMENT MIDDLEWARE & STATIC SERVING
  // ==========================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
