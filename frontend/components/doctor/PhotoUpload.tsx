"use client";
// Item 12: Doctor photo upload UI
import { useRef, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { getToken } from "@/lib/storage";

type Props = {
  currentPhoto?: string;
  doctorName: string;
  onUploaded: (url: string) => void;
};

export default function PhotoUpload({ currentPhoto, doctorName, onUploaded }: Props) {
  const [uploading, setUploading] = useState(false);
  // Only use currentPhoto as initial preview if it's a valid HTTP(S) URL
  const safeInitialPhoto = currentPhoto && (currentPhoto.startsWith("http://") || currentPhoto.startsWith("https://")) ? currentPhoto : "";
  const [preview, setPreview] = useState(safeInitialPhoto);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPG, PNG, WEBP images are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5MB.");
      return;
    }

    // Show preview immediately
    const reader = new FileReader();
    reader.onload = e => setPreview(e.target?.result as string);
    reader.readAsDataURL(file);

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);

      const token = getToken();
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/upload/profile-photo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.message);

      onUploaded(data.data.url);
      toast.success("Photo updated successfully!");
    } catch (err: any) {
      toast.error(err.message || "Upload failed. Please try again.");
      setPreview(safeInitialPhoto);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="relative inline-block">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl gradient-brand text-2xl text-white shadow-brand overflow-hidden">
        {preview ? (
          <img src={preview} alt={doctorName} className="h-full w-full object-cover" />
        ) : (
          doctorName.charAt(0)
        )}
      </div>

      <button
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white shadow-md hover:opacity-90 transition-opacity disabled:opacity-50"
        title="Change photo"
      >
        {uploading ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Camera className="h-3 w-3" />
        )}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}
