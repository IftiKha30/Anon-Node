
export interface User {
  id: string;
  username: string;
  createdAt: number;
}

export interface Reaction {
  type: 'up' | 'fire' | 'warn';
  count: number;
  userIds: string[];
}

export interface MediaItem {
  url: string;
  type: 'image' | 'video';
}

export interface Post {
  id: string;
  postNumber: string;
  userId: string;
  title?: string;
  content: string;
  mediaItems?: MediaItem[];
  timestamp: number;
  views: number;
  reactions: Reaction[];
}
