import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getMediaUrl(url?: string): string {
  if (!url) return "";
  if (url.includes("/posters/") && !url.includes("/api/posters/")) {
    return url.replace("/posters/", "/api/posters/");
  }
  if (url.includes("/uploads/") && !url.includes("/api/uploads/")) {
    return url.replace("/uploads/", "/api/uploads/");
  }
  return url;
}
