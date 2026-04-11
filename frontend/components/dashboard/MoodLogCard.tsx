"use client";

import { memo, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { moodOptions } from "@/lib/dashboard-data";
import api from "@/lib/api";
import { Pencil, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { useLanguage } from "@/context/LanguageContext";

const MUSIC: Record<string, { label: string; url: string }> = {
  sad:      { label: "Healing music for sadness",  url: "https://www.youtube.com/results?search_query=healing+music+sadness+indian" },
  anxious:  { label: "Calming ragas for anxiety",  url: "https://www.youtube.com/results?search_query=calming+raga+anxiety+flute" },
  angry:    { label: "Soothing music for anger",   url: "https://www.youtube.com/results?search_query=soothing+indian+classical+calm" },
  stressed: { label: "Stress relief music",        url: "https://www.youtube.com/results?search_query=stress+relief+indian+meditation" },
  happy:    { label: "Uplifting Indian music",     url: "https://www.youtube.com/results?search_query=uplifting+happy+indian+music" },
  calm:     { label: "Peaceful ambient music",     url: "https://www.youtube.com/results?search_query=peaceful+ambient+indian+music" },
  neutral:  { label: "Focus music",               url: "https://www.youtube.com/results?search_query=focus+study+lofi+indian" },
};

type TodayLog = { _id: string; mood: string; moodScore: number; sleepHours: number; createdAt: string };

type Props = { onMoodLogged: () => void; hasLoggedToday: boolean };

const MoodLogCard = memo(function MoodLogCard({ onMoodLogged, hasLoggedToday }: Props) {
  const [mood, setMood] = useState("neutral");
  const [sleep, setSleep] = useState("7");
  const { t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [todayLog, setTodayLog] = useState<TodayLog | null>(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Optimistic: track logged state locally so UI updates instantly on save
  const [optimisticLogged, setOptimisticLogged] = useState(hasLoggedToday);

  // Sync prop → local state when parent re-fetches
  useEffect(() => { setOptimisticLogged(hasLoggedToday); }, [hasLoggedToday]);

  // Load today's log for edit/delete
  useEffect(() => {
    if (hasLoggedToday) {
      api.get("/mood/today").then(r => {
        const logs = r.data.data.moods || [];
        if (logs.length > 0) {
          setTodayLog(logs[0]);
          setMood(logs[0].mood);
          setSleep(String(logs[0].sleepHours));
        }
      }).catch(() => {});
    }
  }, [hasLoggedToday]);

  const handleSave = async () => {
    setSaving(true);
    const selected = moodOptions.find(m => m.value === mood);
    const payload = {
      mood,
      moodScore: selected?.score || 5,
      note: "",
      activities: [],
      sleepHours: Number(sleep) || 7,
      energyLevel: 5,
    };

    // Offline support
    if (!navigator.onLine) {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("mindguard_token") : null;
        const db = await openOfflineDB();
        await addToOfflineDB(db, { data: payload, token, timestamp: Date.now() });
        if ("serviceWorker" in navigator) {
          const reg = await navigator.serviceWorker.ready;
          await (reg as any).sync?.register("sync-mood-logs");
        }
        toast.success("Mood saved offline — will sync when connected.");
        // Optimistic update even offline
        setOptimisticLogged(true);
        setTodayLog({ _id: "offline", mood, moodScore: selected?.score || 5, sleepHours: Number(sleep) || 7, createdAt: new Date().toISOString() });
        onMoodLogged?.();
        setSaving(false);
        return;
      } catch { /* fall through */ }
    }

    try {
      if (editing && todayLog) {
        // Optimistic update before await
        setOptimisticLogged(true);
        setEditing(false);
        await api.put(`/mood/${todayLog._id}`, { mood, moodScore: selected?.score || 5, sleepHours: Number(sleep) || 7, energyLevel: 5 });
        toast.success("Mood updated!");
      } else {
        // Optimistic: show "logged" state immediately
        setOptimisticLogged(true);
        setTodayLog({ _id: "optimistic", mood, moodScore: selected?.score || 5, sleepHours: Number(sleep) || 7, createdAt: new Date().toISOString() });
        const res = await api.post("/mood/log", payload);
        // Patch in real _id once we have it
        const realId = res?.data?.data?.mood?._id;
        if (realId) setTodayLog(prev => prev ? { ...prev, _id: realId } : prev);
        toast.success("Mood logged! 🌟");
      }
      onMoodLogged?.();
    } catch {
      // Rollback optimistic state on failure
      setOptimisticLogged(hasLoggedToday);
      setEditing(editing);
      toast.error("Failed to save mood. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  function openOfflineDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("mindguard-offline", 1);
      req.onupgradeneeded = (e: any) => e.target.result.createObjectStore("offline-moods", { keyPath: "id", autoIncrement: true });
      req.onsuccess = (e: any) => resolve(e.target.result);
      req.onerror = reject;
    });
  }
  function addToOfflineDB(db: IDBDatabase, data: any): Promise<void> {
    return new Promise((resolve, reject) => {
      const tx = db.transaction("offline-moods", "readwrite");
      tx.objectStore("offline-moods").add(data);
      tx.oncomplete = () => resolve();
      tx.onerror = reject;
    });
  }

  const handleDelete = async () => {
    if (!todayLog || todayLog._id === "optimistic" || todayLog._id === "offline") return;
    setDeleting(true);
    try {
      await api.delete(`/mood/${todayLog._id}`);
      toast.success("Mood log deleted.");
      setTodayLog(null);
      setOptimisticLogged(false);
      setEditing(false);
      onMoodLogged?.();
    } catch { toast.error("Failed to delete."); }
    finally { setDeleting(false); }
  };

  const showForm = !optimisticLogged || editing;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{t("mood.howFeeling")}</p>
        {optimisticLogged && todayLog && !editing && (
          <div className="flex items-center gap-1.5">
            <button onClick={() => setEditing(true)} aria-label="Edit mood log"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-primary hover:border-primary/30 transition-colors">
              <Pencil className="h-3 w-3" />
            </button>
            <button onClick={handleDelete} disabled={deleting || todayLog._id === "optimistic"}
              aria-label="Delete mood log"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-200 transition-colors disabled:opacity-40">
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {showForm ? (
        <>
          <div className="mb-4 grid grid-cols-5 gap-1.5">
            {moodOptions.map(m => (
              <button key={m.value} onClick={() => setMood(m.value)}
                className={`flex flex-col items-center gap-1 rounded-xl py-2.5 text-center transition-all ${
                  mood === m.value ? "bg-primary/10 ring-1 ring-primary/30" : "bg-slate-50 hover:bg-slate-100"
                }`}>
                <span className="text-xl">{m.emoji}</span>
                <span className={`text-[10px] ${mood === m.value ? "text-primary" : "text-slate-500"}`}
                  style={{ fontWeight: mood === m.value ? 700 : 500 }}>{m.label}</span>
              </button>
            ))}
          </div>

          <div className="mb-3 flex items-center gap-2">
            <label className="text-xs text-slate-600 shrink-0" style={{ fontWeight: 600 }}>{t("mood.sleep")}</label>
            <input type="number" min="0" max="24" value={sleep} onChange={e => setSleep(e.target.value)}
              className="h-8 w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 text-center text-sm outline-none focus:border-primary focus:bg-white transition-colors" />
          </div>

          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={saving}
              className="flex-1 h-9 rounded-lg text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
              {saving ? "Saving..." : editing ? "Update Mood" : t("mood.logMood")}
            </Button>
            {editing && (
              <Button variant="outline" onClick={() => setEditing(false)}
                className="h-9 rounded-lg px-3 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                Cancel
              </Button>
            )}
          </div>
        </>
      ) : (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2.5 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
          <div>
            <p className="text-xs text-emerald-700" style={{ fontWeight: 700 }}>{t("mood.logged")}</p>
            {todayLog && (
              <p className="text-[10px] text-emerald-600 capitalize">{todayLog.mood} · {todayLog.sleepHours}h sleep</p>
            )}
          </div>
        </div>
      )}

      {MUSIC[mood] && (
        <a href={MUSIC[mood].url} target="_blank" rel="noopener noreferrer"
          className="mt-2.5 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 hover:bg-slate-100 transition-colors">
          🎵 <span style={{ fontWeight: 500 }}>{MUSIC[mood].label}</span>
          <span className="ml-auto text-slate-400">→</span>
        </a>
      )}
    </div>
  );
});

export default MoodLogCard;
