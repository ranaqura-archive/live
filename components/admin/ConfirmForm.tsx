"use client";

import type { FormEvent, ReactNode } from "react";

type FormAction = (formData: FormData) => void | Promise<void>;

/** <form> that asks for confirmation before submitting (used for destructive actions). */
export function ConfirmForm({
  action,
  message,
  children,
  className = "",
}: {
  action: FormAction;
  message: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={(e: FormEvent<HTMLFormElement>) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </form>
  );
}
