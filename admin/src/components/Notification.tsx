"use client";

import { useRouter } from "next/navigation";
import { FiBell } from "react-icons/fi";

const Notification = () => {
  const router = useRouter();
  return (
    <button
      type="button"
      title="Notifications"
      onClick={() => router.push("/dashboard/notifications")}
      className="flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface-2 text-muted transition hover:text-accent"
    >
      <FiBell size={17} />
    </button>
  );
};

export default Notification;
