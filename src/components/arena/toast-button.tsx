"use client";

import type { ComponentProps } from "react";
import { toast } from "sonner";

export function ToastButton({
  message,
  description,
  onClick,
  ...props
}: ComponentProps<"button"> & { message: string; description?: string }) {
  return (
    <button
      type="button"
      {...props}
      onClick={(event) => {
        onClick?.(event);
        toast(message, { description, id: message });
      }}
    />
  );
}
