"use client";

import { useState } from "react";
import { Play, X } from "lucide-react";

type VideoIntroductionProps = {
  videoUrl: string;
  doctorName: string;
};

export default function VideoIntroduction({ videoUrl, doctorName }: VideoIntroductionProps) {
  const [isPlaying, setIsPlaying] = useState(false);

  if (!videoUrl) return null;

  // Extract video ID from YouTube or Vimeo URL
  const getEmbedUrl = (url: string) => {
    // YouTube
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const videoId = url.includes('youtu.be') 
        ? url.split('youtu.be/')[1]?.split('?')[0]
        : url.split('v=')[1]?.split('&')[0];
      return `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    }
    
    // Vimeo
    if (url.includes('vimeo.com')) {
      const videoId = url.split('vimeo.com/')[1]?.split('?')[0];
      return `https://player.vimeo.com/video/${videoId}?autoplay=1`;
    }
    
    // Direct video URL (Cloudinary, etc.)
    return url;
  };

  const embedUrl = getEmbedUrl(videoUrl);
  const isDirectVideo = !videoUrl.includes('youtube') && !videoUrl.includes('vimeo');

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg text-slate-900 mb-4 flex items-center gap-2" style={{ fontWeight: 800 }}>
        <Play className="h-5 w-5 text-primary" />
        Video Introduction
      </h3>
      
      <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900">
        {!isPlaying ? (
          // Thumbnail with play button
          <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
            <button
              onClick={() => setIsPlaying(true)}
              className="group relative z-10"
              aria-label="Play video introduction"
            >
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/90 backdrop-blur-sm shadow-2xl transition-all duration-300 group-hover:scale-110 group-hover:bg-white">
                <Play className="h-10 w-10 text-primary ml-1" />
              </div>
            </button>
            
            {/* Decorative elements */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4">
              <p className="text-white text-sm" style={{ fontWeight: 600 }}>
                Watch Dr. {doctorName}'s introduction
              </p>
              <p className="text-white/70 text-xs mt-1">
                Learn about their approach and experience
              </p>
            </div>
          </div>
        ) : (
          // Video player
          <div className="relative w-full h-full">
            {isDirectVideo ? (
              <video
                src={embedUrl}
                controls
                autoPlay
                className="w-full h-full"
              />
            ) : (
              <iframe
                src={embedUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
            
            {/* Close button */}
            <button
              onClick={() => setIsPlaying(false)}
              className="absolute top-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition-colors"
              aria-label="Close video"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>
      
      <p className="mt-3 text-xs text-slate-500 text-center">
        Get to know Dr. {doctorName} before booking your session
      </p>
    </div>
  );
}
