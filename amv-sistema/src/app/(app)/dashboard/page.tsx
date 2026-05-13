"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { brl, dataBR, diasAte, statusBadge, statusLabel } from "@/lib/format";
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Wallet,
  AlertTriangle,
  TrendingUp,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

type Lancamento = {
  id: string;
  tipo: "receber" | "pagar";
  descricao: string;
  valor: number;
  status: string;
  data_vencimento: string;
  data_pagamento: string | null;
};

export default function DashboardPage() {
  const supabase = createClient();
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [alertas, setAlertas] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    (async () => {
      const { data: fin } = await supabase
        .from("financeiro")
        .select("id,tipo,descricao,valor,status,data_vencimento,data_pagamento")
        .order("data_vencimento", { ascending: true });
      setLancamentos((fin as any) ?? []);

      const { data: al } = await supabase.from("v_alertas_vencimento").select("*").limit(15);
      setAlertas((al as any) ?? []);
      setCarregando(false);
    })();
  }, []);

  const aReceber = lancamentos.filter((l) => l.tipo === "receber" && l.status !== "pago" && l.status !== "cancelado")
    .reduce((s, l) => s + Number(l.valor), 0);
  const aPagar = lancamentos.filter((l) => l.tipo === "pagar" && l.status !== "pago" && l.status !== "cancelado")
    .reduce((s, l) => s + Number(l.valor), 0);
  const recebidoMes = lancamentos
    .filter((l) => l.tipo === "receber" && l.status === "pago" && l.data_pagamento && new Date(l.data_pagamento).getMonth() === new Date().getMonth())
    .reduce((s, l) => s + Number(l.valor), 0);
  const saldoProjetado = aReceber - aPagar;

  // agrupa por mês
  const porMes: Record<string, { mes: string; receber: number; pagar: number }> = {};
  lancamentos.forEach((l) => {
    const d = new Date(l.data_vencimento);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    porMes[k] ??= { mes: k, receber: 0, pagar: 0 };
    if (l.tipo === "receber") porMes[k].receber += Number(l.valor);
    else porMes[k].pagar += Number(l.valor);
  });
  const dadosGrafico = Object.values(porMes).sort((a, b) => a.mes.localeCompare(b.mes)).slice(-6);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Visão geral financeira e alertas" />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card titulo="A Receber" valor={brl(aReceber)} icon={<ArrowDownCircle className="text-green-500" />} cor="border-green-200" />
        <Card titulo="A Pagar" valor={brl(aPagar)} icon={<ArrowUpCircle className="text-red-500" />} cor="border-red-200" />
        <Card titulo="Saldo Projetado" valor={brl(saldoProjetado)} icon={<Wallet className="text-amv-yellow-dark" />} cor="border-amv-yellow/40" />
        <Card titulo="Recebido no Mês" valor={brl(recebidoMes)} icon={<TrendingUp className="text-blue-500" />} cor="border-blue-200" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-amv-black mb-4">Fluxo mensal (últimos 6 meses)</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={dadosGrafico}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="mes" stroke="#888" fontSize={12} />
                <YAxis stroke="#888" fontSize={12} tickFormatter={(v) => `R$${(v/1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: any) => brl(Number(v))} />
                <Legend />
                <Bar dataKey="receber" name="A Receber" fill="#F5B82E" radius={[6,6,0,0]} />
                <Bar dataKey="pagar" name="A Pagar" fill="#0A0A0A" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold text-amv-black mb-4 flex items-center gap-2">
            <AlertTriangle size={18} className="text-orange-500" /> Próximos vencimentos
          </h3>
          {carregando && <p className="text-sm text-gray-400">Carregando...</p>}
          {!carregando && alertas.length === 0 && (
            <p className="text-sm text-gray-400">Nenhum vencimento próximo 🎉</p>
          )}
          <ul className="space-y-3 max-h-72 overflow-y-auto">
            {alertas.map((a, i) => {
              const dias = diasAte(a.data_vencimento);
              return (
                <li key={i} className="flex items-start gap-3 text-sm">
                  <span className={`badge ${statusBadge(a.status)}`}>{a.origem}</span>
                  <div className="flex-1">
                    <p className="font-medium text-amv-black truncate">{a.titulo ?? "—"}</p>
                    <p className="text-xs text-gray-500">
                      {dataBR(a.data_vencimento)}{" "}
                      {dias !== null && (
                        <span className={dias < 0 ? "text-red-600 font-semibold" : dias <= 7 ? "text-orange-600 font-semibold" : "text-gray-500"}>
                          ({dias < 0 ? `${Math.abs(dias)}d atrás` : `em ${dias}d`})
                        </span>
                      )}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Card({ titulo, valor, icon, cor }: { titulo: string; valor: string; icon: React.ReactNode; cor: string }) {
  return (
    <div className={`card p-5 border-l-4 ${cor}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs uppercase tracking-wide text-gray-500 font-semibold">{titulo}</span>
        {icon}
      </div>
      <div className="text-2xl font-extrabold text-amv-black">{valor}</div>
    </div>
  );
}
