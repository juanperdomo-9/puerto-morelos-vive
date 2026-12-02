"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Re-checks the order every few seconds while the payment is being confirmed */
export function AutoRefresh({ every = 3000, max = 20 }: { every?: number; max?: number }) {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const id = setInterval(() => {
      if (++n > max) return clearInterval(id);
      router.refresh();
    }, every);
    return () => clearInterval(id);
  }, [router, every, max]);
  return null;
}
