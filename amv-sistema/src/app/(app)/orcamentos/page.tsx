"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Plus, Search, Edit2, Trash2, FileDown } from "lucide-react";
import { brl, dataBR, statusBadge, statusLabel } from "@/lib/format";
import { gerarPdfOrcamento } from "@/lib/pdf-orcamento";

type Orc = {
  id: string;
  numero: string | null;
  titulo: string;
  data_emissao: string;
  validade_dias: number;
  prazo_entrega: string | null;
  forma_pagamento: string | null;
  condicoes: string | null;
  observacoes: string | null;
  desconto: number;
  valor_total: number;
  status: string;
  cliente_id: string | null;
  clientes?: any;
};

export default function OrcamentosPage() {
  const supabase = createClient();
  const [itens, setItens] = useState<Orc[]>([]);
  const [filtro, setFiltro] = useState("");

  const carregar = async () => {
    const { data } = await supabase.from("orcamentos")
      .select("*,clientes(*)")
      .order("data_emissao", { ascending: false });
    setItens((data as any) ?? []);
  };
  useEffect(() => { carregar(); }, []);

  const remover = async (id: string) => {
    if (!confirm("Excluir este orçamento?")) return;
    await supabase.from("orcamentos").delete().eq("id", id);
    carregar();
  };

  const baixarPdf = async (o: Orc) => {
    const { data: itensOrc } = await supabase
      .from("orcamento_itens")
      .select("*")
      .eq("orcamento_id", o.id)
      .order("ordem");
    gerarPdfOrcamento({
      numero: o.numero ?? "",
      titulo: o.titulo,
      data_emissao: o.data_emissao,
      validade_dias: o.validade_dias,
      prazo_entrega: o.prazo_entrega,
      forma_pagamento: o.forma_pagamento,
      condicoes: o.condicoes,
      observacoes: o.observacoes,
      desconto: o.desconto,
      valor_total: o.valor_total,
      cliente: o.clientes ? {
        nome: o.clientes.nome,
        documento: o.clientes.documento,
        email: o.clientes.email,
        telefone: o.clientes.telefone,
        endereco: o.clientes.endereco,
        cidade: o.clientes.cidade,
        estado: o.clientes.estado,
      } : null,
      itens: (itensOrc as any) ?? [],
    });
  };

  const filtrados = itens.filter((o) =>
    [o.numero, o.titulo, o.clientes?.nome].some((v) => (v ?? "").toLowerCase().includes(filtro.toLowerCase()))
  );

  return (
    <div>
      <PageHeader
        title="Orçamentos"
        subtitle="Gere orçamentos profissionais em PDF com a identidade AMV"
        action={
          <Link href="/orcamentos/novo" className="btn-primary">
            <Plus size={16} /> Novo Orçamento
          </Link>
        }
      />

      <div className="card p-4 mb-4 flex items-center gap-3">
        <Search size={18} className="text-gray-400" />
        <input className="input border-0 focus:ring-0 flex-1" placeholder="Buscar por número, título ou cliente..." value={filtro} onChange={(e) => setFiltro(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th className="text-left px-4 py-3">Número</th>
              <th className="text-left px-4 py-3">Título</th>
              <th className="text-left px-4 py-3">Cliente</th>
              <th className="text-left px-4 py-3">Emissão</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Valor</th>
              <th className="px-4 py-3 w-32" />
            </tr>
          </thead>
          <tbody>
            {filtrados.map((o) => (
              <tr key={o.id} className="table-row">
                <td className="px-4 py-3 font-mono text-xs font-semibold">{o.numero || "—"}</td>
                <td className="px-4 py-3 font-medium">{o.titulo}</td>
                <td className="px-4 py-3 text-gray-600">{o.clientes?.nome ?? "—"}</td>
                <td className="px-4 py-3 text-gray-600">{dataBR(o.data_emissao)}</td>
                <td className="px-4 py-3"><span className={`badge ${statusBadge(o.status)}`}>{statusLabel(o.status)}</span></td>
                <td className="px-4 py-3 text-right font-semibold">{brl(o.valor_total)}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => baixarPdf(o)} className="text-amv-yellow-dark hover:text-amv-yellow p-1" title="Baixar PDF"><FileDown size={16} /></button>
                  <Link href={`/orcamentos/novo?id=${o.id}`} className="text-gray-500 hover:text-amv-black p-1 ml-1 inline-flex"><Edit2 size={16} /></Link>
                  <button onClick={() => remover(o.id)} className="text-red-500 hover:text-red-700 p-1 ml-1"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
            {filtrados.length === 0 && (
              <tr><td colSpan={7} className="text-center py-10 text-gray-400">Nenhum orçamento criado ainda.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
