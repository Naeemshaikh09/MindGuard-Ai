"use client";
// Settings now lives inside /profile — redirect there
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
  const router = useRouter();
  useEffect(() => { router.replace("/profile"); }, [router]);
  return null;
}
