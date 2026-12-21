import { useEffect } from "react";

/**
 * Menyembunyikan loader HTML awal setelah aplikasi pertama terrender.
 * Dipisah dari main agar bisa diuji tanpa memuat seluruh aplikasi.
 */
export function BootScreen() {
  useEffect(() => {
    const loader = document.getElementById("app-loader");
    if (!loader) return;

    let hideTimer = 0;
    const frame = window.requestAnimationFrame(() => {
      loader.classList.add("is-hidden");
      hideTimer = window.setTimeout(() => loader.remove(), 360);
    });

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(hideTimer);
    };
  }, []);

  return null;
}