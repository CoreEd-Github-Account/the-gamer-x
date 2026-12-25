"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useSession } from "../lib/authClient";

interface ProtectedForumButtonProps {
  href: string;
  className?: string;
  children?: React.ReactNode;
}

export default function ProtectedForumButton({
  href,
  className = "",
  children,
}: ProtectedForumButtonProps) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  function handleClick() {
    if (isPending) return;
    if (!session?.user) {
      router.push(`/login?callbackUrl=${encodeURIComponent(href)}`);
      return;
    }
    router.push(href);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={className}
    >
      {children}
    </button>
  );
}
