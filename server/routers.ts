import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, like, or, sql, sum } from "drizzle-orm";
import { z } from "zod";
import { orderItems, orderStatusHistory, orders, products, customers } from "../drizzle/schema";
import { getDb } from "./db";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";

const statusSchema = z.enum(["pending", "processing", "shipped", "cancelled"]);
const money = (value: string | number) => Number(value).toFixed(2);
const databaseRequired = async () => {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database is unavailable" });
  return db;
};

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  products: router({
    list: adminProcedure.input(z.object({ search: z.string().optional() }).optional()).query(async ({ input }) => {
      const db = await databaseRequired();
      const search = input?.search?.trim();
      return db.select().from(products).where(search ? or(like(products.name, `%${search}%`), like(products.sku, `%${search}%`), like(products.category, `%${search}%`)) : undefined).orderBy(desc(products.updatedAt));
    }),
    create: adminProcedure.input(z.object({ name: z.string().min(2).max(180), sku: z.string().min(2).max(80), category: z.string().min(2).max(80), price: z.coerce.number().nonnegative(), inventory: z.coerce.number().int().nonnegative() })).mutation(async ({ input }) => {
      const db = await databaseRequired();
      try {
        const result = await db.insert(products).values({ ...input, price: money(input.price) });
        return { id: result[0].insertId, ...input, price: money(input.price) };
      } catch (error: any) {
        if (error?.code === "ER_DUP_ENTRY") throw new TRPCError({ code: "CONFLICT", message: "That SKU already exists" });
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Product could not be created" });
      }
    }),
    updateInventory: adminProcedure.input(z.object({ id: z.number().int().positive(), inventory: z.number().int().nonnegative() })).mutation(async ({ input }) => {
      const db = await databaseRequired();
      const result = await db.update(products).set({ inventory: input.inventory }).where(eq(products.id, input.id));
      if (result[0].affectedRows === 0) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
      return { success: true };
    }),
    update: adminProcedure.input(z.object({ id: z.number().int().positive(), name: z.string().min(2).max(180), sku: z.string().min(2).max(80), category: z.string().min(2).max(80), price: z.coerce.number().nonnegative(), inventory: z.coerce.number().int().nonnegative() })).mutation(async ({ input }) => {
      const db = await databaseRequired();
      try {
        const result = await db.update(products).set({ name: input.name, sku: input.sku, category: input.category, price: money(input.price), inventory: input.inventory }).where(eq(products.id, input.id));
        if (result[0].affectedRows === 0) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
        return { success: true };
      } catch (error: any) {
        if (error?.code === "ER_DUP_ENTRY") throw new TRPCError({ code: "CONFLICT", message: "That SKU already exists" });
        throw error;
      }
    }),
    remove: adminProcedure.input(z.object({ id: z.number().int().positive() })).mutation(async ({ input }) => {
      const db = await databaseRequired();
      const used = await db.select({ id: orderItems.id }).from(orderItems).where(eq(orderItems.productId, input.id)).limit(1);
      if (used[0]) throw new TRPCError({ code: "CONFLICT", message: "Products used in an order cannot be deleted" });
      const result = await db.delete(products).where(eq(products.id, input.id));
      if (result[0].affectedRows === 0) throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
      return { success: true };
    }),
  }),

  customers: router({
    list: adminProcedure.input(z.object({ search: z.string().optional() }).optional()).query(async ({ input }) => {
      const db = await databaseRequired();
      const search = input?.search?.trim();
      return db.select().from(customers).where(search ? or(like(customers.name, `%${search}%`), like(customers.email, `%${search}%`)) : undefined).orderBy(desc(customers.updatedAt));
    }),
    create: adminProcedure.input(z.object({ name: z.string().min(2).max(160), email: z.string().email(), phone: z.string().max(40).optional() })).mutation(async ({ input }) => {
      const db = await databaseRequired();
      const result = await db.insert(customers).values(input);
      return { id: result[0].insertId, ...input };
    }),
    detail: adminProcedure.input(z.object({ id: z.number().int().positive() })).query(async ({ input }) => {
      const db = await databaseRequired();
      const customer = await db.select().from(customers).where(eq(customers.id, input.id)).limit(1);
      if (!customer[0]) throw new TRPCError({ code: "NOT_FOUND", message: "Customer not found" });
      const history = await db.select().from(orders).where(eq(orders.customerId, input.id)).orderBy(desc(orders.createdAt));
      return { customer: customer[0], orders: history };
    }),
  }),

  orders: router({
    list: adminProcedure.input(z.object({ status: statusSchema.optional(), search: z.string().optional() }).optional()).query(async ({ input }) => {
      const db = await databaseRequired();
      const filters = [];
      if (input?.status) filters.push(eq(orders.status, input.status));
      if (input?.search) filters.push(or(like(orders.orderNumber, `%${input.search}%`), like(orders.idempotencyKey, `%${input.search}%`)));
      const rows = await db.select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        customerId: orders.customerId,
        customerName: customers.name,
        status: orders.status,
        subtotal: orders.subtotal,
        total: orders.total,
        createdAt: orders.createdAt,
      }).from(orders).leftJoin(customers, eq(orders.customerId, customers.id))
        .where(filters.length ? and(...filters) : undefined)
        .orderBy(desc(orders.createdAt));
      return Promise.all(rows.map(async order => {
        const items = await db.select({ productName: products.name, quantity: orderItems.quantity })
          .from(orderItems).innerJoin(products, eq(orderItems.productId, products.id))
          .where(eq(orderItems.orderId, order.id));
        return { ...order, items };
      }));
    }),
    create: adminProcedure.input(z.object({ customerId: z.number().int().positive(), idempotencyKey: z.string().min(8).max(120), items: z.array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().positive().max(100) })).min(1) })).mutation(async ({ input }) => {
      const db = await databaseRequired();
      return db.transaction(async tx => {
        const existing = await tx.select().from(orders).where(eq(orders.idempotencyKey, input.idempotencyKey)).limit(1);
        if (existing[0]) return existing[0];
        const customer = await tx.select({ id: customers.id }).from(customers).where(eq(customers.id, input.customerId)).limit(1);
        if (!customer[0]) throw new TRPCError({ code: "BAD_REQUEST", message: "Customer not found" });
        const lineItems: { productId: number; quantity: number; unitPrice: string; lineTotal: string }[] = [];
        let subtotal = 0;
        for (const item of input.items) {
          const rows = await tx.select().from(products).where(eq(products.id, item.productId)).limit(1);
          const product = rows[0];
          if (!product) throw new TRPCError({ code: "BAD_REQUEST", message: "Product not found" });
          const locked = await tx.execute(sql`SELECT inventory, price FROM products WHERE id = ${item.productId} FOR UPDATE`);
          const row = (locked as any)[0]?.[0] ?? (locked as any)[0];
          if (!row || Number(row.inventory) < item.quantity) throw new TRPCError({ code: "CONFLICT", message: `Insufficient inventory for ${product.name}` });
          const unitPrice = Number(row.price);
          const lineTotal = unitPrice * item.quantity;
          subtotal += lineTotal;
          lineItems.push({ productId: item.productId, quantity: item.quantity, unitPrice: money(unitPrice), lineTotal: money(lineTotal) });
        }
        const orderNumber = `TF-${Date.now().toString().slice(-7)}`;
        const inserted = await tx.insert(orders).values({ orderNumber, customerId: input.customerId, subtotal: money(subtotal), total: money(subtotal), idempotencyKey: input.idempotencyKey });
        const orderId = inserted[0].insertId;
        await tx.insert(orderItems).values(lineItems.map(item => ({ ...item, orderId })));
        for (const item of lineItems) await tx.update(products).set({ inventory: sql`${products.inventory} - ${item.quantity}` }).where(eq(products.id, item.productId));
        await tx.insert(orderStatusHistory).values({ orderId, status: "pending", note: "Order created" });
        const created = await tx.select().from(orders).where(eq(orders.id, orderId)).limit(1);
        return created[0];
      });
    }),
    updateStatus: adminProcedure.input(z.object({ id: z.number().int().positive(), status: statusSchema, note: z.string().max(255).optional() })).mutation(async ({ input }) => {
      const db = await databaseRequired();
      return db.transaction(async tx => {
        const current = await tx.select().from(orders).where(eq(orders.id, input.id)).limit(1);
        if (!current[0]) throw new TRPCError({ code: "NOT_FOUND", message: "Order not found" });
        if (current[0].status === "cancelled" && input.status !== "cancelled") throw new TRPCError({ code: "BAD_REQUEST", message: "Cancelled orders cannot be reopened" });
        if (current[0].status === input.status) return current[0];
        await tx.update(orders).set({ status: input.status }).where(eq(orders.id, input.id));
        await tx.insert(orderStatusHistory).values({ orderId: input.id, status: input.status, note: input.note });
        if (input.status === "cancelled" && current[0].status !== "cancelled") {
          const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, input.id));
          for (const item of items) await tx.update(products).set({ inventory: sql`${products.inventory} + ${item.quantity}` }).where(eq(products.id, item.productId));
        }
        const updated = await tx.select().from(orders).where(eq(orders.id, input.id)).limit(1);
        return updated[0];
      });
    }),
  }),
  dashboard: router({
    summary: adminProcedure.query(async () => {
      const db = await databaseRequired();
      const [orderCount] = await db.select({ value: count() }).from(orders);
      const [sales] = await db.select({ value: sum(orders.total) }).from(orders).where(sql`${orders.status} <> 'cancelled'`);
      const [pending] = await db.select({ value: count() }).from(orders).where(eq(orders.status, "pending"));
      const [lowStock] = await db.select({ value: count() }).from(products).where(sql`${products.inventory} <= 5`);
      const statusRows = await db.select({ status: orders.status, value: count() }).from(orders).groupBy(orders.status);
      const statusCounts = { pending: 0, processing: 0, shipped: 0, cancelled: 0 };
      for (const row of statusRows) statusCounts[row.status] = Number(row.value);
      return { totalOrders: Number(orderCount?.value ?? 0), totalSales: Number(sales?.value ?? 0), pendingOrders: Number(pending?.value ?? 0), lowStockProducts: Number(lowStock?.value ?? 0), statusCounts };
    }),
  }),
});

export type AppRouter = typeof appRouter;
