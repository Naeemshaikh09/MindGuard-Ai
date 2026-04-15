import { toast as sonnerToast } from "sonner";

export const toast = {
  success: (message: string) => sonnerToast.success(message),
  error: (message: string) => sonnerToast.error(message),
  info: (message: string) => sonnerToast.info(message),
  warning: (message: string) => sonnerToast.warning(message),
  
  // Chunk loading specific toast
  chunkError: () => {
    sonnerToast.error("Application updated. Refreshing...", {
      duration: 2000,
      action: {
        label: "Refresh Now",
        onClick: () => window.location.reload(),
      },
    });
  },
};