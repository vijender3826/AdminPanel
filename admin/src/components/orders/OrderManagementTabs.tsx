"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ORDER_TABS: Array<{ label: string; href: string }> = [
  { label: "All Orders", href: "/dashboard/orders" },
  { label: "Pending / Draft", href: "/dashboard/orders/pending" },
  { label: "Advance Commitments", href: "/dashboard/orders/commitments" },
  { label: "Dispatch Records", href: "/dashboard/dispatch" },
  { label: "Order Schemes", href: "/dashboard/orders/schemes" },
];

const OrderManagementTabs: React.FC = () => {
  const pathname = usePathname();

  const getIsActive = (href: string) => {
    if (href === "/dashboard/orders") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="mb-3 overflow-x-auto">
      <nav className="flex w-full min-w-max gap-2 rounded-xl bg-whiteBg p-1">
        {ORDER_TABS.map((tab) => {
          const isActive = getIsActive(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={clsx(
                "rounded-lg px-4 py-2 text-sm font-medium transition",
                isActive
                  ? "bg-primary text-white shadow"
                  : "text-iconBlack hover:bg-infobg hover:text-gray-900"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default OrderManagementTabs;
