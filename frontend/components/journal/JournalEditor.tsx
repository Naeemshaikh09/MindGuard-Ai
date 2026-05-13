"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { ArrowRight, Sparkles, Bold, Italic, List, ListOrdered, Quote, Undo, Redo } from "lucide-react";
import { toast } from "@/lib/toast";
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

type Analysis = { dominantEmotion: string; themes: string[]; suggestion: string; emotions: { joy: number; sadness: number; anger: number; fear: number; surprise?: number; neutral: number } };

const EMOTION_COLOR: Record<string, string> = {
  joy: "bg-amber-50 text-amber-700", sadness: "bg-sky-50 text-sky-700",
  anger: "bg-red-50 text-red-700", fear: "bg-violet-50 text-violet-700",
  neutral: "bg-slate-50 text-slate-600", surprise: "bg-emerald-50 text-emerald-700",
};

export default function JournalEditor({ onSaved }: { onSaved?: () => void }) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);

  const editor = useEditor({
    immediatelyRender: false, // required for Next.js SSR — prevents hydration mismatch
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Today felt heavier than I expected. I tried to focus, but my mind kept returning to everything I still haven't handled...",
      }),
    ],
    content: '',
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[180px] p-4 text-sm leading-relaxed',
      },
    },
  });

  const handleAnalyze = async () => {
    if (!editor?.getText().trim()) return;
    setLoading(true);
    try {
      const content = editor.getHTML();
      const res = await api.post("/journal/create", { 
        title: "Reflection Entry", 
        content, 
        mood: "neutral" 
      });
      setAnalysis(res.data.data.entry.aiAnalysis);
      onSaved?.();
    } catch { 
      toast.error("Could not analyze your journal right now. Please try again."); 
    }
    finally { 
      setLoading(false); 
    }
  };

  const clearContent = () => {
    editor?.commands.clearContent();
  };

  const getWordCount = () => {
    return editor?.getText().trim().split(/\s+/).filter(Boolean).length || 0;
  };

  const getCharCount = () => {
    return editor?.getText().length || 0;
  };

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Write freely, without pressure</p>
        <p className="mb-4 text-xs text-slate-500">Write about anything that feels present today — stress, loneliness, relief, confusion, or even something difficult to name.</p>
        
        {/* Tiptap Toolbar */}
        {editor && (
          <div className="mb-3 flex items-center gap-1 p-2 border border-slate-200 rounded-lg bg-slate-50">
            <button
              onClick={() => editor.chain().focus().toggleBold().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('bold') ? 'bg-slate-300 text-slate-900' : 'text-slate-600'
              }`}
              type="button"
            >
              <Bold className="h-4 w-4" />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleItalic().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('italic') ? 'bg-slate-300 text-slate-900' : 'text-slate-600'
              }`}
              type="button"
            >
              <Italic className="h-4 w-4" />
            </button>
            <div className="w-px h-6 bg-slate-300 mx-1" />
            <button
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('bulletList') ? 'bg-slate-300 text-slate-900' : 'text-slate-600'
              }`}
              type="button"
            >
              <List className="h-4 w-4" />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('orderedList') ? 'bg-slate-300 text-slate-900' : 'text-slate-600'
              }`}
              type="button"
            >
              <ListOrdered className="h-4 w-4" />
            </button>
            <button
              onClick={() => editor.chain().focus().toggleBlockquote().run()}
              className={`p-1.5 rounded hover:bg-slate-200 transition-colors ${
                editor.isActive('blockquote') ? 'bg-slate-300 text-slate-900' : 'text-slate-600'
              }`}
              type="button"
            >
              <Quote className="h-4 w-4" />
            </button>
            <div className="w-px h-6 bg-slate-300 mx-1" />
            <button
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              className="p-1.5 rounded hover:bg-slate-200 transition-colors text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              type="button"
            >
              <Undo className="h-4 w-4" />
            </button>
            <button
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              className="p-1.5 rounded hover:bg-slate-200 transition-colors text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
              type="button"
            >
              <Redo className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Tiptap Editor */}
        <div className="mb-2 min-h-[180px] rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-primary transition-colors">
          <EditorContent editor={editor} />
        </div>

        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] text-slate-400">
            {getWordCount()} words · {getCharCount()} chars
          </p>
          {getCharCount() > 0 && (
            <button 
              onClick={clearContent} 
              className="text-[10px] text-slate-400 hover:text-red-500 transition-colors" 
              style={{ fontWeight: 500 }}
              type="button"
            >
              Clear
            </button>
          )}
        </div>
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-slate-400">Your journal helps surface emotional patterns over time.</p>
          <Button 
            onClick={handleAnalyze} 
            disabled={loading || !editor?.getText().trim()} 
            className="h-9 rounded-xl px-5 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" 
            style={{ fontWeight: 700 }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {loading ? "Analyzing..." : "Analyze"}
          </Button>
        </div>
      </div>

      {analysis && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Insight */}
            <div className="card p-5">
              <p className="mb-3 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>AI Insight</p>
              <div className="mb-3 flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs capitalize ${EMOTION_COLOR[analysis.dominantEmotion] || "bg-slate-50 text-slate-600"}`} style={{ fontWeight: 700 }}>
                  {analysis.dominantEmotion}
                </span>
                {analysis.themes.map(t => (
                  <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{t}</span>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-slate-600 italic">&ldquo;{analysis.suggestion}&rdquo;</p>
            </div>

            {/* Emotion breakdown */}
            <div className="card p-5">
              <p className="mb-3 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Emotion Breakdown</p>
              <div className="space-y-2">
                {Object.entries(analysis.emotions).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([emotion, value]) => (
                  <div key={emotion} className="flex items-center gap-2">
                    <span className="w-16 text-xs text-slate-500 capitalize" style={{ fontWeight: 500 }}>{emotion}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${Math.round(value * 100)}%` }} />
                    </div>
                    <span className="text-xs text-slate-400 w-8 text-right">{Math.round(value * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/chat">
              <Button className="h-9 rounded-xl px-5 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                Continue in Chat <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/resources">
              <Button variant="outline" className="h-9 rounded-xl px-5 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                Open Support Resources
              </Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
