
import { User, Post, MediaItem } from './types';
import { APP_STORAGE_KEY, POSTS_STORAGE_KEY } from './constants';

const generateId = (length: number = 8) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const safeGetItem = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    console.warn('LocalStorage access denied:', e);
    return null;
  }
};

const safeSetItem = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch (e: any) {
    if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') {
      console.warn('LocalStorage quota exceeded. Pruning old data...');
      if (key === POSTS_STORAGE_KEY) {
        pruneAndRetry(value);
      }
    } else {
      console.error('LocalStorage write error:', e);
    }
  }
};

const pruneAndRetry = (newValue: string) => {
  try {
    const currentPostsStr = safeGetItem(POSTS_STORAGE_KEY);
    if (!currentPostsStr) return;
    
    const currentPosts: Post[] = JSON.parse(currentPostsStr);
    if (currentPosts.length > 1) {
      const prunedPosts = currentPosts.slice(0, -1);
      const prunedValue = JSON.stringify(prunedPosts);
      localStorage.setItem(POSTS_STORAGE_KEY, prunedValue);
      safeSetItem(POSTS_STORAGE_KEY, newValue);
    }
  } catch (e) {
    console.error('Critical error during storage pruning:', e);
  }
};

export const getStoredUser = (): User | null => {
  const data = safeGetItem(APP_STORAGE_KEY);
  return data ? JSON.parse(data) : null;
};

export const saveUser = (user: User) => {
  safeSetItem(APP_STORAGE_KEY, JSON.stringify(user));
};

export const initializeUser = (): User => {
  const existing = getStoredUser();
  if (existing) return existing;

  const newUser: User = {
    id: generateId(6),
    username: `Ghost_${generateId(4)}`,
    createdAt: Date.now()
  };
  saveUser(newUser);
  return newUser;
};

export const getPosts = (): Post[] => {
  const data = safeGetItem(POSTS_STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

export const savePosts = (posts: Post[]) => {
  safeSetItem(POSTS_STORAGE_KEY, JSON.stringify(posts));
};

export const createPost = (userId: string, content: string, title?: string, mediaItems?: MediaItem[]): Post => {
  const posts = getPosts();
  const nextNumber = posts.length + 10001;
  const newPost: Post = {
    id: generateId(12),
    postNumber: `#P${nextNumber}`,
    userId,
    title,
    content,
    mediaItems,
    timestamp: Date.now(),
    views: 0,
    reactions: [
      { type: 'up', count: 0, userIds: [] },
      { type: 'fire', count: 0, userIds: [] },
      { type: 'warn', count: 0, userIds: [] }
    ]
  };
  
  const updatedPosts = [newPost, ...posts];
  savePosts(updatedPosts);
  return newPost;
};

export const updatePost = (postId: string, userId: string, content: string, title?: string, mediaItems?: MediaItem[]): boolean => {
  const posts = getPosts();
  const index = posts.findIndex(p => p.id === postId && p.userId === userId);
  if (index === -1) return false;

  posts[index] = { 
    ...posts[index], 
    content, 
    title, 
    mediaItems: mediaItems || posts[index].mediaItems,
    timestamp: Date.now() 
  };
  savePosts(posts);
  return true;
};

export const deletePost = (postId: string, userId: string): boolean => {
  const posts = getPosts();
  const filtered = posts.filter(p => !(p.id === postId && p.userId === userId));
  if (filtered.length === posts.length) return false;
  savePosts(filtered);
  return true;
};

export const toggleReaction = (postId: string, userId: string, type: 'up' | 'fire' | 'warn') => {
  const posts = getPosts();
  const post = posts.find(p => p.id === postId);
  if (!post) return;

  // Track if we found a pre-existing reaction of any type to remove it
  let wasAlreadySelected = false;

  post.reactions.forEach(r => {
    const userIndex = r.userIds.indexOf(userId);
    if (userIndex !== -1) {
      // If found the user in this specific reaction type
      if (r.type === type) {
        wasAlreadySelected = true;
      }
      // Remove user from any reaction type they had
      r.userIds.splice(userIndex, 1);
      r.count = r.userIds.length;
    }
  });

  // If the user didn't have this specific reaction before, add it now 
  // (We cleared all other types above to ensure mutual exclusivity)
  if (!wasAlreadySelected) {
    const targetReaction = post.reactions.find(r => r.type === type);
    if (targetReaction) {
      targetReaction.userIds.push(userId);
      targetReaction.count = targetReaction.userIds.length;
    }
  }

  savePosts(posts);
  return posts;
};
