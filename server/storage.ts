import { db } from './db';
import { users, subscriptions, generatedImages, celebrities } from '@shared/schema';
import { eq, and, gte, count } from 'drizzle-orm';
import type { User, InsertUser, InsertSubscription, InsertGeneratedImage } from '@shared/schema';

export const storage = {
  // User operations
  async createUser(userData: InsertUser) {
    const [user] = await db.insert(users).values(userData).returning();
    return user;
  },

  async getUser(id: string) {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  },

  async getUserByEmail(email: string) {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  },

  async updateUser(id: string, updates: Partial<User>) {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  },

  // Subscription operations
  async createSubscription(subscriptionData: InsertSubscription) {
    const [subscription] = await db.insert(subscriptions).values(subscriptionData).returning();
    return subscription;
  },

  async getSubscriptionByUserId(userId: string) {
    const [subscription] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    return subscription;
  },

  async updateSubscription(id: string, updates: Partial<InsertSubscription>) {
    const [subscription] = await db.update(subscriptions).set(updates).where(eq(subscriptions.id, id)).returning();
    return subscription;
  },

  async updateSubscriptionByUserId(userId: string, updates: Partial<InsertSubscription>) {
    const [subscription] = await db.update(subscriptions).set(updates).where(eq(subscriptions.userId, userId)).returning();
    return subscription;
  },

  // Generated images operations
  async createGeneratedImage(imageData: InsertGeneratedImage) {
    const [image] = await db.insert(generatedImages).values(imageData).returning();
    return image;
  },

  async getGeneratedImagesByUserId(userId: string, limit = 50) {
    return await db
      .select()
      .from(generatedImages)
      .where(eq(generatedImages.userId, userId))
      .orderBy(generatedImages.createdAt)
      .limit(limit);
  },

  async deleteGeneratedImage(id: string, userId: string) {
    const [image] = await db
      .delete(generatedImages)
      .where(and(eq(generatedImages.id, id), eq(generatedImages.userId, userId)))
      .returning();
    return image;
  },

  async getGeneratedImagesCountThisMonth(userId: string) {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [result] = await db
      .select({ count: count() })
      .from(generatedImages)
      .where(
        and(
          eq(generatedImages.userId, userId),
          gte(generatedImages.createdAt, startOfMonth)
        )
      );
    
    return result?.count || 0;
  },

  // Celebrity operations
  async createCelebrity(name: string, category?: string) {
    const [celebrity] = await db.insert(celebrities).values({ name, category }).returning();
    return celebrity;
  },

  async getCelebrityByName(name: string) {
    const [celebrity] = await db.select().from(celebrities).where(eq(celebrities.name, name));
    return celebrity;
  },
};