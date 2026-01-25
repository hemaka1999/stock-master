"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import ThemeToggle from "./common/ThemeToggle";

export default function Navbar() {
  const pathname = usePathname();
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems = [
    { name: "Home", href: "/" },
    { name: "Product Management", href: "/products" },
    { name: "Inventory", href: "/inventory" },
    { name: "Bills", href: "/bills" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/70 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800 transition-colors duration-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex-shrink-0 flex items-center">
            <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              StockMaster
            </span>
          </div>
          <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
                  pathname === item.href
                    ? "border-blue-500 text-zinc-900 dark:text-white"
                    : "border-transparent text-zinc-500 hover:border-zinc-300 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                {item.name}
              </Link>
            ))}
          </div>
          <div className="hidden sm:flex items-center space-x-4">
            <ThemeToggle />
          </div>
          <div className="sm:hidden flex items-center space-x-4">
            {/* Mobile menu button could go here */}
            <div className="flex space-x-4">
               {navItems.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`text-xs font-medium ${
                    pathname === item.href ? "text-blue-500" : "text-zinc-500"
                  }`}
                >
                  {item.name}
                </Link>
              ))}
            </div>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </nav>
  );
}
