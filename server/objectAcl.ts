// Access Control List for object storage
export interface ObjectAcl {
  isPublic(path: string): boolean;
  canAccess(userId: string, path: string): Promise<boolean>;
  getAccessiblePaths(userId: string): Promise<string[]>;
}

export const objectAcl: ObjectAcl = {
  isPublic(path: string): boolean {
    // Check if path is in public search paths
    const publicPaths = process.env.PUBLIC_OBJECT_SEARCH_PATHS?.split(',') || [];
    return publicPaths.some(publicPath => path.startsWith(publicPath));
  },

  async canAccess(userId: string, path: string): Promise<boolean> {
    // Check if user can access this path
    if (this.isPublic(path)) {
      return true;
    }

    // Check if path belongs to user (starts with user's private directory)
    const privateDir = process.env.PRIVATE_OBJECT_DIR || 'private';
    return path.startsWith(`${privateDir}/${userId}/`);
  },

  async getAccessiblePaths(userId: string): Promise<string[]> {
    // Return all paths accessible by user
    const privateDir = process.env.PRIVATE_OBJECT_DIR || 'private';
    return [`${privateDir}/${userId}/`];
  }
};