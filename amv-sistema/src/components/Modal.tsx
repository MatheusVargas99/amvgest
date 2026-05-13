"use client";
import { X } from "lucide-react";

export function Modal({
  titulo,
  fechar,
  children,
  wide,
}: {
  titulo: string;
  fechar: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className={`bg-white rounded-xl shadow-card max-h-[90vh] overflow-y-auto w-full ${wide ? "max-w-4xl" : "max-w-xl"}`}>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between sticky top-0 bg-white z-10">
          <h2 className="font-bold text-amv-black">{titulo}</h2>
          <button onClick={fechar} className="text-gray-400 hover:text-amv-black"><X size={20} /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
