import { useRef } from "react";
import type { PlaceOrderInput } from "@/lib/api";

export function useOrderAttempt() {
  const attempt = useRef<{ details: string; key: string } | null>(null);

  function getRetryKey(input: PlaceOrderInput) {
    const details = JSON.stringify({
      ...input,
      customerName: input.customerName.trim(),
      phone: input.phone.trim(),
      address: input.address.trim(),
      notes: input.notes?.trim() || null,
      transactionId: input.transactionId?.trim() || null,
      promoCode: input.promoCode?.trim().toUpperCase() || null,
      lines: input.lines.map((line) => ({
        ...line,
        addOnIds: [...line.addOnIds].sort(),
      })),
    });
    if (attempt.current?.details !== details) {
      attempt.current = { details, key: crypto.randomUUID() };
    }
    return attempt.current.key;
  }

  function resetAttempt() {
    attempt.current = null;
  }

  return { getRetryKey, resetAttempt };
}
