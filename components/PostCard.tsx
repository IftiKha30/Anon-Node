
import React, { useRef, useState, useEffect } from 'react';
import { Post, User, MediaItem } from '../types';
import { ThumbsUp, Flame, AlertTriangle, MoreVertical, Copy, Edit, Trash2, Eye, Image as ImageIcon, Video, Play, Pause, AlertCircle, Download, RefreshCw, HelpCircle, Layers } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { MediaViewer } from './MediaViewer';

interface PostCardProps {
  post: Post;
  currentUser: User;
  onReact: (postId: string, type: 'up' | 'fire' | 'warn') => void;
  onEdit?: (post: Post) => void;
  onDelete?: (postId: string) => void;
  showActions?: boolean;
}

const VideoPlayer: React.FC<{ url: string; onClick: () => void }> = ({ url, onClick }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [errorDetail, setErrorDetail] = useState<{ message: string; isCodec: boolean } | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('video/mp4');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let currentBlobUrl: string | null = null;

    const convertToBlob = async () => {
      setIsLoading(true);
      setErrorDetail(null);

      if (url.startsWith('data:')) {
        const match = url.match(/^data:([^;]+);/);
        if (match) setMimeType(match[1]);
      }

      try {
        const response = await fetch(url);
        const blob = await response.blob();
        if (active) {
          currentBlobUrl = URL.createObjectURL(blob);
          setBlobUrl(currentBlobUrl);
          setIsLoading(false);
        }
      } catch (err: any) {
        if (active) {
          setErrorDetail({ message: "Payload corruption or storage error.", isCodec: false });
          setIsLoading(false);
        }
      }
    };

    convertToBlob();

    return () => {
      active = false;
      if (currentBlobUrl) URL.revokeObjectURL(currentBlobUrl);
    };
  }, [url]);

  const togglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play().catch(err => {
          console.warn("Playback failed:", err.message);
        });
      }
    }
  };

  const handleError = () => {
    const video = videoRef.current;
    if (!video) return;

    let message = "Initialization failed.";
    let isCodec = false;
    
    if (video.error) {
      switch (video.error.code) {
        case 3: message = "Decoding error."; isCodec = true; break;
        case 4: message = "Codec not supported."; isCodec = true; break;
      }
    }
    setErrorDetail({ message, isCodec });
  };

  const retry = (e: React.MouseEvent) => {
    e.stopPropagation();
    setErrorDetail(null);
    setBlobUrl(null);
  };

  if (isLoading) {
    return (
      <div className="w-full h-full min-h-[200px] bg-slate-200/50 dark:bg-slate-900/50 flex flex-col items-center justify-center space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-cyan-500"></div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest animate-pulse">Syncing...</span>
      </div>
    );
  }

  return (
    <div 
      className="relative w-full h-full min-h-[200px] bg-slate-100 dark:bg-black flex items-center justify-center cursor-pointer group/vid overflow-hidden"
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {!errorDetail ? (
        <video 
          ref={videoRef}
          key={blobUrl}
          preload="metadata"
          playsInline
          muted
          loop
          className="w-full h-full object-contain block max-h-full"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onError={handleError}
        >
          {blobUrl && <source src={blobUrl} type={mimeType} />}
        </video>
      ) : (
        <div className="flex flex-col items-center justify-center p-4 text-center space-y-2 w-full bg-white/90 dark:bg-slate-950/80">
          <AlertCircle size={24} className="text-red-500/60" />
          <p className="text-slate-900 dark:text-slate-200 font-bold text-[10px]">Codec Error</p>
          <button type="button" onClick={retry} className="text-[10px] text-cyan-500 font-bold underline">Retry</button>
        </div>
      )}

      {!errorDetail && !isLoading && (
        <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 pointer-events-none ${!isPlaying || isHovered ? 'opacity-100' : 'opacity-0'}`}>
          <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-md p-3 rounded-full shadow-lg">
             <Play size={20} className="text-slate-900 dark:text-white fill-current ml-0.5" />
          </div>
        </div>
      )}
    </div>
  );
};

export const PostCard: React.FC<PostCardProps> = ({ post, currentUser, onReact, onEdit, onDelete, showActions }) => {
  const [showOptions, setShowOptions] = React.useState(false);
  const [viewerState, setViewerState] = useState<{ isOpen: boolean; index: number }>({ isOpen: false, index: 0 });

  const isOwner = post.userId === currentUser.id;

  const openViewer = (index: number) => {
    setViewerState({ isOpen: true, index });
  };

  const renderMedia = (items: MediaItem[]) => {
    if (!items || items.length === 0) return null;

    const count = items.length;
    let gridLayout = "";
    if (count === 1) gridLayout = "grid-cols-1";
    else if (count === 2) gridLayout = "grid-cols-2";
    else if (count === 3) gridLayout = "grid-cols-2 grid-rows-2";
    else if (count >= 4) gridLayout = "grid-cols-2 grid-rows-2";

    return (
      <div className={`grid gap-1.5 mb-4 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm ${gridLayout}`}>
        {items.slice(0, 4).map((item, idx) => {
          const isSpan = count === 3 && idx === 0;
          const isFourthAndMore = idx === 3 && count > 4;

          return (
            <div 
              key={idx} 
              className={`relative overflow-hidden cursor-pointer group/media bg-slate-200 dark:bg-slate-800 transition-all ${
                isSpan ? 'row-span-2 col-span-1 h-full' : 'h-[160px] md:h-[220px]'
              } ${count === 1 ? 'h-auto max-h-[500px]' : ''}`}
              onClick={() => openViewer(idx)}
            >
              {item.type === 'image' ? (
                <img 
                  src={item.url} 
                  alt={`Media ${idx}`} 
                  className={`w-full h-full object-cover transition-transform duration-700 group-hover/media:scale-110 ${count === 1 ? 'max-h-[500px]' : ''}`} 
                  loading="lazy"
                />
              ) : (
                <VideoPlayer url={item.url} onClick={() => openViewer(idx)} />
              )}

              {isFourthAndMore && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center text-white z-10">
                  <span className="text-3xl font-black">+{count - 3}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">More Nodes</span>
                </div>
              )}

              <div className="absolute inset-0 bg-black/10 opacity-0 group-hover/media:opacity-100 transition-opacity pointer-events-none"></div>
              
              <div className="absolute top-2 right-2 opacity-0 group-hover/media:opacity-100 transition-opacity">
                <div className="bg-slate-900/80 backdrop-blur-md p-1.5 rounded-lg">
                  {item.type === 'image' ? <ImageIcon size={12} className="text-cyan-400" /> : <Video size={12} className="text-cyan-400" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const totalReactions = post.reactions.reduce((sum, r) => sum + r.count, 0);

  return (
    <>
      <div className="glass rounded-2xl p-5 md:p-6 mb-6 hover:border-cyan-500/30 transition-all duration-300 group relative shadow-sm border border-slate-200 dark:border-slate-800">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-slate-200 dark:bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-300 dark:border-slate-700/50">
              <span className="text-[10px] font-black text-cyan-600 dark:text-cyan-500 tracking-tighter">ANON</span>
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2 py-0.5 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 text-xs font-mono font-bold rounded-full border border-cyan-500/20">
                  {post.postNumber}
                </span>
                <span className="text-slate-300 dark:text-slate-600 text-xs">•</span>
                <span className="text-slate-500 dark:text-slate-400 text-xs font-medium">
                  {formatDistanceToNow(post.timestamp, { addSuffix: true })}
                </span>
              </div>
            </div>
          </div>
          
          <div className="relative">
            <button 
              type="button"
              onClick={(e) => { e.stopPropagation(); setShowOptions(!showOptions); }}
              className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700/50 rounded-full text-slate-400 transition-all active:scale-90"
            >
              <MoreVertical size={18} />
            </button>
            
            {showOptions && (
              <div className="absolute right-0 mt-2 w-48 glass border border-slate-200 dark:border-slate-700 rounded-xl py-2 z-20 shadow-xl overflow-hidden">
                <button 
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigator.clipboard.writeText(post.postNumber);
                    alert(`Copied ${post.postNumber}`);
                    setShowOptions(false);
                  }}
                  className="flex items-center space-x-3 px-4 py-2.5 w-full text-left hover:bg-slate-100 dark:hover:bg-slate-700/50 text-slate-600 dark:text-slate-300 text-sm"
                >
                  <Copy size={14} /> <span>Copy Link</span>
                </button>
                {isOwner && onEdit && (
                  <button 
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setShowOptions(false); onEdit(post); }}
                    className="flex items-center space-x-3 px-4 py-2.5 w-full text-left hover:bg-slate-100 dark:hover:bg-slate-700/50 text-cyan-600 dark:text-cyan-400 text-sm"
                  >
                    <Edit size={14} /> <span>Edit Post</span>
                  </button>
                )}
                {isOwner && onDelete && (
                  <button 
                    type="button"
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      setShowOptions(false); 
                      onDelete(post.id); 
                    }}
                    className="flex items-center space-x-3 px-4 py-2.5 w-full text-left hover:bg-slate-100 dark:hover:bg-slate-700/50 text-red-600 text-sm"
                  >
                    <Trash2 size={14} /> <span>Delete Post</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {post.content && (
          <p className="text-slate-800 dark:text-slate-200 leading-relaxed mb-5 whitespace-pre-wrap font-medium">
            {post.content}
          </p>
        )}

        {renderMedia(post.mediaItems || [])}

        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-4 mt-2">
          <div className="flex items-center space-x-1 sm:space-x-2">
            <button 
              type="button"
              onClick={() => onReact(post.id, 'up')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-all duration-200 ${
                post.reactions.find(r => r.type === 'up')?.userIds.includes(currentUser.id)
                ? 'bg-cyan-500/10 text-cyan-600 dark:bg-cyan-500/20 dark:text-cyan-400 ring-1 ring-cyan-500/30 shadow-[0_0_10px_rgba(34,211,238,0.15)]' 
                : 'hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-400'
              }`}
            >
              <ThumbsUp size={16} />
              <span className="text-sm font-bold">{post.reactions.find(r => r.type === 'up')?.count}</span>
            </button>

            <button 
              type="button"
              onClick={() => onReact(post.id, 'fire')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-all duration-200 ${
                post.reactions.find(r => r.type === 'fire')?.userIds.includes(currentUser.id)
                ? 'bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400 ring-1 ring-orange-500/30' 
                : 'hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-400'
              }`}
            >
              <Flame size={16} />
              <span className="text-sm font-bold">{post.reactions.find(r => r.type === 'fire')?.count}</span>
            </button>

            <button 
              type="button"
              onClick={() => onReact(post.id, 'warn')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl transition-all duration-200 ${
                post.reactions.find(r => r.type === 'warn')?.userIds.includes(currentUser.id)
                ? 'bg-red-500/10 text-red-600 dark:bg-red-500/20 dark:text-red-400 ring-1 ring-red-500/30' 
                : 'hover:bg-slate-100 dark:hover:bg-slate-800/80 text-slate-400'
              }`}
            >
              <AlertTriangle size={16} />
              <span className="text-sm font-bold">{post.reactions.find(r => r.type === 'warn')?.count}</span>
            </button>
          </div>

          <div className="flex flex-col items-end">
            <div className="flex items-center text-slate-400 text-[10px] font-bold uppercase tracking-widest space-x-1.5 px-2">
              <Eye size={12} className="text-slate-300 dark:text-slate-600" />
              <span>{post.views + (totalReactions * 2)} Reach</span>
            </div>
          </div>
        </div>
      </div>

      {post.mediaItems && post.mediaItems.length > 0 && (
        <MediaViewer 
          items={post.mediaItems}
          initialIndex={viewerState.index}
          isOpen={viewerState.isOpen}
          onClose={() => setViewerState({ ...viewerState, isOpen: false })}
        />
      )}
    </>
  );
};
