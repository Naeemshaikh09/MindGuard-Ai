"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { getToken, getStoredUser } from "@/lib/storage";
import { toast } from "@/lib/toast";
import { usePathname } from "next/navigation";

// Public routes that don't need Socket.io
const PUBLIC_ROUTES = ["/", "/login", "/doctor-login", "/onboarding", "/forgot-password",
  "/pricing", "/for-doctors", "/for-institutions", "/therapist", "/resources"];

interface SocketContextType {
  socket: Socket | null;
  activeUsersCount: number;
  isTyping: boolean;
  onlineUsers: string[];
  unreadNotifCount: number;
  setUnreadNotifCount: (n: number) => void;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  activeUsersCount: 0,
  isTyping: false,
  onlineUsers: [],
  unreadNotifCount: 0,
  setUnreadNotifCount: () => {},
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [activeUsersCount, setActiveUsersCount] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const pathname = usePathname();

  useEffect(() => {
    const token = getToken();
    // Skip Socket.io on public pages — saves ~100ms connection overhead
    if (!token || PUBLIC_ROUTES.includes(pathname)) return;

    const newSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000", {
      auth: { token },
      withCredentials: true,
    });

    newSocket.on("connect", () => {
      // Join personal notification room
      const user = getStoredUser();
      if (user?.id) {
        newSocket.emit("user_online", { userId: user.id, name: user.displayName });
      }
    });

    newSocket.on("active_users_count", (count: number) => setActiveUsersCount(count));

    newSocket.on("user_typing", (data: { isTyping: boolean }) => setIsTyping(data.isTyping));

    newSocket.on("user_status_change", (data: { userId: string; status: "online" | "offline" }) => {
      setOnlineUsers(prev =>
        data.status === "online"
          ? [...new Set([...prev, data.userId])]
          : prev.filter(id => id !== data.userId)
      );
    });

    // Real-time notification push
    newSocket.on("new_notification", (notif: { title: string; message: string; type: string }) => {
      setUnreadNotifCount(c => c + 1);
      // Show toast for important notifications
      if (notif.type === "booking_confirmed") toast.success(notif.title);
      else if (notif.type === "session_summary") toast.info(notif.title);
      else if (notif.type === "ai_checkin") toast.info(notif.message);
    });

    setSocket(newSocket);
    return () => { newSocket.close(); };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, activeUsersCount, isTyping, onlineUsers, unreadNotifCount, setUnreadNotifCount }}>
      {children}
    </SocketContext.Provider>
  );
};
