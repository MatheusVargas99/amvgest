"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  FileText,
  Wallet,
  Receipt,
  LogOut,
} from "lucide-react";
import { Logo } from "./Logo";
import { createClient } from "@/lib/supabase/client";

const links = [
  { href: "/dashboard",  label: "Dashboard",  icon: LayoutDashboard },
  { href: "/clientes",   label: "Clientes",   icon: Users },
  { href: "/projetos",   label: "Projetos",   icon: FolderKanban },
  { href: "/protocolos", label: "Protocolos", icon: FileText },
  { href: "/financeiro", label: "Financeiro", icon: Wallet },
  { href: "/orcamentos", label: "Orçamentos", icon: Receipt },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const sair = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <aside className="w-64 bg-amv-black text-white min-h-screen flex flex-col border-r border-amv-gray">
      <div className="px-6 py-6 border-b border-amv-gray">
        <Logo />
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-amv-yellow text-amv-black"
                  : "text-gray-300 hover:bg-amv-gray hover:text-white"
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={sair}
        className="m-3 flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:bg-amv-gray hover:text-amv-yellow border border-amv-gray"
      >
        <LogOut size={16} /> Sair
      </button>
    </aside>
  );
}
