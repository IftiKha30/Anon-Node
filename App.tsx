
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User, Post, MediaItem } from './types';
import { initializeUser, getPosts, createPost, updatePost, deletePost, toggleReaction, saveUser } from './storage';
import { Navbar } from './components/Navbar';
import { PostCard } from './components/PostCard';
import { Plus, X, Image as ImageIcon, Send, ShieldAlert, Sparkles, User as UserIcon, Edit2, Loader2, PlayCircle, Video, Camera, HelpCircle, CheckCircle2, Trash2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [view, setView] = useState<'home' | 'profile' | 'search'>('home');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('anonnode_theme') as 'light' | 'dark') || 'dark';
  });
  
  // Delete State
  const [deleteConfirmation, setDeleteConfirmation] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [postContent, setPostContent] = useState('');
  const [mediaItems, setMediaItems] = useState<MediaItem[]>([]);
  const [isProcessingMedia, setIsProcessingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isEditingUsername, setIsEditingUsername] = useState(false);
  const [tempUsername, setTempUsername] = useState('');

  const sortLatest = (allPosts: Post[]) => {
    return [...allPosts].sort((a, b) => b.timestamp - a.timestamp);
  };

  useEffect(() => {
    const activeUser = initializeUser();
    setUser(activeUser);
    const initialPosts = getPosts();
    const sorted = sortLatest(initialPosts);
    setPosts(sorted);
    setFilteredPosts(sorted);
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('anonnode_theme', theme);
  }, [theme]);

  // Toast auto-hide
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const refreshPosts = useCallback((query?: string) => {
    const updated = getPosts();
    const sorted = sortLatest(updated);
    setPosts(sorted);
    
    const activeQuery = query !== undefined ? query : searchQuery;
    
    if (activeQuery.trim()) {
      const normalized = activeQuery.toLowerCase().trim();
      const results = sorted.filter(p => 
        p.postNumber.toLowerCase().includes(normalized) || 
        p.content.toLowerCase().includes(normalized)
      );
      setFilteredPosts(results);
    } else {
      setFilteredPosts(sorted);
    }
  }, [searchQuery]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (!query.trim()) {
      setView('home');
      refreshPosts('');
      return;
    }
    
    setView('search');
    refreshPosts(query);
  };

  const handleCreatePost = () => {
    if (!user) return;
    const hasContent = postContent.trim().length > 0;
    const hasMedia = mediaItems.length > 0;
    
    if (!hasContent && !hasMedia) return;
    
    if (editingPost) {
      updatePost(editingPost.id, user.id, postContent, undefined, mediaItems);
      showToast('Broadcast updated successfully', 'success');
    } else {
      createPost(user.id, postContent, undefined, mediaItems);
      showToast('Anonymous broadcast sent', 'success');
    }
    
    setPostContent('');
    setMediaItems([]);
    setEditingPost(null);
    setIsCreateModalOpen(false);
    refreshPosts();
  };

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

  const handleReact = (postId: string, type: 'up' | 'fire' | 'warn') => {
    if (!user) return;
    const updated = toggleReaction(postId, user.id, type);
    if (updated) {
      const sorted = sortLatest(updated);
      setPosts(sorted);
      
      if (searchQuery.trim()) {
        const normalized = searchQuery.toLowerCase().trim();
        setFilteredPosts(sorted.filter(p => 
          p.postNumber.toLowerCase().includes(normalized) || 
          p.content.toLowerCase().includes(normalized)
        ));
      } else {
        setFilteredPosts(sorted);
      }
    }
  };

  const confirmDelete = (postId: string) => {
    setDeleteConfirmation(postId);
  };

  const executeDelete = () => {
    if (!user || !deleteConfirmation) return;
    
    const success = deletePost(deleteConfirmation, user.id);
    if (success) {
      setPosts(prev => prev.filter(p => p.id !== deleteConfirmation));
      setFilteredPosts(prev => prev.filter(p => p.id !== deleteConfirmation));
      showToast('Broadcast deleted successfully', 'success');
    } else {
      showToast('Failed to delete broadcast', 'error');
    }
    setDeleteConfirmation(null);
  };

  const handleEdit = (post: Post) => {
    setEditingPost(post);
    setPostContent(post.content);
    setMediaItems(post.mediaItems || []);
    setIsCreateModalOpen(true);
  };

  const handleUsernameUpdate = () => {
    if (!user || !tempUsername.trim()) return;
    const updatedUser = { ...user, username: tempUsername };
    setUser(updatedUser);
    saveUser(updatedUser);
    setIsEditingUsername(false);
    showToast('Ghost Identity updated', 'success');
  };

  const compressImage = (base64Str: string): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1000;
        const MAX_HEIGHT = 1000;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      };
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsProcessingMedia(true);
    const newMediaItems: MediaItem[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');

      if (!isImage && !isVideo) continue;

      if (isVideo) {
        if (file.size > 2 * 1024 * 1024) {
          showToast("Video exceeds 2MB limit", 'error');
          continue;
        }
      }

      const reader = new FileReader();
      const result: string = await new Promise((resolve) => {
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      if (isImage) {
        const compressed = await compressImage(result);
        newMediaItems.push({ url: compressed, type: 'image' });
      } else {
        newMediaItems.push({ url: result, type: 'video' });
      }
    }

    setMediaItems(prev => [...prev, ...newMediaItems]);
    setIsProcessingMedia(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeMedia = (index: number) => {
    setMediaItems(prev => prev.filter((_, i) => i !== index));
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const canPost = (postContent.trim().length > 0 || mediaItems.length > 0) && !isProcessingMedia;

  if (!user) return <div className="flex h-screen items-center justify-center text-cyan-500 font-black tracking-widest animate-pulse uppercase">Booting Anonymous Node...</div>;

  return (
    <div className="min-h-screen pb-24 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-300">
      <Navbar 
        user={user} 
        theme={theme}
        onToggleTheme={toggleTheme}
        onSearch={handleSearch} 
        onProfileClick={() => setView('profile')}
        onHomeClick={() => { setView('home'); setSearchQuery(''); refreshPosts(''); }}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 20 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-full shadow-2xl flex items-center space-x-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="text-emerald-500" size={20} />
            ) : (
              <AlertCircle className="text-red-500" size={20} />
            )}
            <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-2xl mx-auto px-4 mt-8">
        {view === 'profile' && (
          <>
          <div className="glass rounded-3xl p-8 mb-10 border border-slate-200 dark:border-slate-700/50 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
            <div className="flex flex-col sm:flex-row items-center sm:items-start space-y-4 sm:space-y-0 sm:space-x-6 relative z-10">
              <div className="w-24 h-24 rounded-3xl bg-slate-100 dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-400 p-1 shadow-xl">
                <div className="w-full h-full rounded-2xl bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-900 flex items-center justify-center">
                  <UserIcon size={40} className="text-cyan-500/50" />
                </div>
              </div>
              
              <div className="flex-1 text-center sm:text-left">
                <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 mb-2">
                  {isEditingUsername ? (
                    <div className="flex items-center space-x-2">
                      <input 
                        className="bg-white dark:bg-slate-800 border border-cyan-500/50 rounded-lg px-3 py-1 text-slate-900 dark:text-slate-200 text-xl font-bold focus:outline-none focus:ring-1 focus:ring-cyan-500"
                        value={tempUsername}
                        onChange={(e) => setTempUsername(e.target.value)}
                        placeholder="Ghost Name..."
                        autoFocus
                      />
                      <button onClick={handleUsernameUpdate} className="p-1.5 bg-cyan-500 text-white rounded-lg">
                        <Send size={16} />
                      </button>
                      <button onClick={() => setIsEditingUsername(false)} className="p-1.5 bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400 rounded-lg">
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <>
                      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{user.username}</h2>
                      <button 
                        onClick={() => { setTempUsername(user.username); setIsEditingUsername(true); }}
                        className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-cyan-500 transition-colors"
                      >
                        <Edit2 size={16} />
                      </button>
                    </>
                  )}
                </div>
                <div className="flex items-center justify-center sm:justify-start space-x-4">
                  <div className="text-xs text-slate-500 flex items-center space-x-1">
                    <ShieldAlert size={12} className="text-cyan-500" />
                    <span>Ghost ID: {user.id}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-slate-200 dark:border-slate-800/50">
              <div className="text-center">
                <div className="text-xl font-bold text-slate-900 dark:text-white">
                  {posts.filter(p => p.userId === user.id).length}
                </div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">My Posts</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-slate-900 dark:text-white">
                  {posts.filter(p => p.userId === user.id).reduce((sum, p) => sum + p.views, 0)}
                </div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total Reach</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-slate-900 dark:text-white">
                  {posts.filter(p => p.userId === user.id).reduce((sum, p) => sum + p.reactions.reduce((s, r) => s + r.count, 0), 0)}
                </div>
                <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Vibe Checks</div>
              </div>
            </div>
          </div>
          </>
        )}

        {view === 'search' && (
          <div className="mb-8">
            <h2 className="text-lg text-slate-500 flex items-center space-x-2">
              <span>Results for:</span>
              <span className="text-cyan-600 dark:text-cyan-400 font-mono font-bold">"{searchQuery}"</span>
            </h2>
          </div>
        )}

        <div className="space-y-6">
          {(view === 'profile' ? posts.filter(p => p.userId === user.id) : filteredPosts).map(post => (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              key={post.id}
            >
              <PostCard 
                post={post} 
                currentUser={user} 
                onReact={handleReact}
                onEdit={handleEdit}
                onDelete={confirmDelete}
              />
            </motion.div>
          ))}

          {((view === 'home' || view === 'search') && filteredPosts.length === 0) && (
            <div className="py-20 text-center glass rounded-3xl">
              <Sparkles size={48} className="mx-auto text-cyan-500/20 mb-4" />
              <h3 className="text-xl font-semibold text-slate-400">Void Detected</h3>
              <p className="text-slate-500 mt-2">No broadcasts found. Break the silence.</p>
            </div>
          )}
        </div>
      </main>

      {/* Floating Action Button */}
      <button 
        onClick={() => { setEditingPost(null); setPostContent(''); setMediaItems([]); setIsCreateModalOpen(true); }}
        className="fixed bottom-8 right-8 w-14 h-14 bg-cyan-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-cyan-400 transition-all duration-300 hover:scale-110 z-40 neon-glow"
      >
        <Plus size={28} />
      </button>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirmation && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirmation(null)}
              className="absolute inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="glass max-w-sm w-full rounded-3xl overflow-hidden shadow-2xl relative z-10 border border-slate-200 dark:border-slate-800 p-8 text-center"
            >
              <div className="w-16 h-16 bg-red-100 dark:bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Trash2 className="text-red-500" size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-3">Delete Broadcast?</h3>
              <p className="text-slate-500 dark:text-slate-400 text-sm mb-8">
                Are you sure you want to permanently delete this post? This action is irreversible and the broadcast will be purged from the system.
              </p>
              <div className="flex items-center space-x-3">
                <button 
                  onClick={() => setDeleteConfirmation(null)}
                  className="flex-1 px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-sm transition-all hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button 
                  onClick={executeDelete}
                  className="flex-1 px-4 py-3 rounded-xl bg-red-500 text-white font-bold text-sm transition-all hover:bg-red-600 shadow-lg shadow-red-500/20"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create/Edit Post Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 dark:bg-slate-950/80 backdrop-blur-sm"
            ></motion.div>
            
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="glass max-w-xl w-full rounded-3xl overflow-hidden shadow-2xl relative z-10 border border-slate-200 dark:border-slate-700"
            >
              <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 dark:border-slate-800/80">
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
                  <Sparkles size={18} className="text-cyan-500 dark:text-cyan-400" />
                  <span>{editingPost ? 'Refine Broadcast' : 'New Broadcast'}</span>
                </h2>
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500 dark:text-slate-400 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="p-6">
                <textarea
                  placeholder="Tell the world something they need to know anonymously..."
                  className="w-full bg-white dark:bg-slate-900/40 border border-slate-200 dark:border-slate-700 rounded-2xl px-5 py-4 min-h-[160px] focus:outline-none focus:ring-2 focus:ring-cyan-500/30 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-600 resize-none transition-all font-medium text-lg"
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                ></textarea>

                {mediaItems.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {mediaItems.map((item, idx) => (
                      <div key={idx} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 shadow-md">
                        {item.type === 'image' ? (
                          <img src={item.url} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-slate-900 text-slate-400">
                            <PlayCircle size={32} className="text-cyan-500/50" />
                          </div>
                        )}
                        <button 
                          onClick={() => removeMedia(idx)}
                          className="absolute top-1.5 right-1.5 p-1.5 bg-slate-900 text-white rounded-full hover:bg-red-500 shadow-lg"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                
                {isProcessingMedia && (
                  <div className="mt-4 flex items-center space-x-2 text-cyan-500 text-xs font-bold uppercase tracking-widest animate-pulse">
                    <Loader2 size={14} className="animate-spin" />
                    <span>Processing Media Nodes...</span>
                  </div>
                )}

                <div className="flex items-center justify-between mt-8">
                  <div className="flex items-center space-x-2">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileChange} 
                      accept="image/*,video/*" 
                      multiple
                      className="hidden" 
                    />
                    <button 
                      onClick={triggerFileInput}
                      disabled={isProcessingMedia}
                      className="flex items-center space-x-2 text-slate-500 hover:text-cyan-500 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all font-bold text-sm"
                    >
                      <Camera size={20} />
                      <span>Media</span>
                    </button>
                  </div>
                  
                  <button 
                    onClick={handleCreatePost}
                    disabled={!canPost}
                    className={`flex items-center space-x-3 px-10 py-3 rounded-xl font-black uppercase tracking-widest text-xs transition-all ${
                      canPost
                      ? 'bg-cyan-500 text-white hover:bg-cyan-400 shadow-xl' 
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed border border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <span>{editingPost ? 'Update' : 'Broadcast'}</span>
                    <Send size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
