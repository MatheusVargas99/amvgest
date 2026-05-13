"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Plus, Trash2, FileDown, ArrowLeft, Save } from "lucide-react";
import { brl } from "@/lib/format";
import { gerarPdfOrcamento } from "@/lib/pdf-orcamento";
import Link from "next/link";

type ItemCat = { id: string; codigo: string | null; descricao: string; unidade: string; valor_unitario: number; categoria: string | null };
type ItemOrc = { id?: string; item_catalogo_id?: string | null; descricao: string; unidade: string; quantidade: number; valor_unitario: number; ordem: number };

const STATUS = ["rascunho", "enviado", "aprovado", "recusado", "expirado"];

function NovoOrcamentoConteudo() {
  const supabase = createClient();
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id");

  const [clientes, setClientes] = useState<{ id: string; nome: string }[]>([]);
  const [catalogo, setCatalogo] = useState<ItemCat[]>([]);
  const [filtroCat, setFiltroCat] = useState("");

  const [form, setForm] = useState({
    numero: "",
    cliente_id: "",
    titulo: "",
    data_emissao: new Date().toISOString().slice(0, 10),
    validade_dias: 15,
    prazo_entrega: "30 dias úteis",
    forma_pagamento: "50% entrada + 50% na entrega via PIX/TED",
    condicoes: "Aceite formal via assinatura desta proposta ou confirmação por e-mail.",
    observacoes: "",
    desconto: 0,
    status: "rascunho",
  });

  const [itens, setItens] = useState<ItemOrc[]>([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    supabase.from("clientes").select("id,nome").order("nome").then(({ data }) => setClientes((data as any) ?? []));
    supabase.from("itens_catalogo").select("*").eq("ativo", true).order("categoria").then(({ data }) => setCatalogo((data as any) ?? []));
    // gerar número automático
    if (!id) {
      const ano = new Date().getFullYear();
      supabase.from("orcamentos").select("numero").like("numero", `ORC-${ano}-%`).then(({ data }) => {
        const seq = (data ?? []).length + 1;
        setForm((f) => ({ ...f, numero: `ORC-${ano}-${String(seq).padStart(4, "0")}` }));
      });
    } else {
      // carregar para edição
      (async () => {
        const { data: o } = await supabase.from("orcamentos").select("*").eq("id", id).single();
        if (o) {
          setForm({
            numero: o.numero ?? "",
            cliente_id: o.cliente_id ?? "",
            titulo: o.titulo, data_emissao: o.data_emissao,
            validade_dias: o.validade_dias, prazo_entrega: o.prazo_entrega ?? "",
            forma_pagamento: o.forma_pagamento ?? "", condicoes: o.condicoes ?? "",
            observacoes: o.observacoes ?? "", desconto: o.desconto ?? 0, status: o.status,
          });
        }
        const { data: its } = await supabase.from("orcamento_itens").select("*").eq("orcamento_id", id).order("ordem");
        setItens((its as any) ?? []);
      })();
    }
  }, [id]);

  const adicionarDoCatalogo = (it: ItemCat) => {
    setItens((prev) => [...prev, {
      item_catalogo_id: it.id,
      descricao: it.descricao,
      unidade: it.unidade,
      quantidade: 1,
      valor_unitario: Number(it.valor_unitario),
      ordem: prev.length,
    }]);
  };

  const adicionarManual = () => {
    setItens((prev) => [...prev, { descricao: "", unidade: "un", quantidade: 1, valor_unitario: 0, ordem: prev.length }]);
  };

  const atualizarItem = (i: number, campo: keyof ItemOrc, valor: any) => {
    setItens((prev) => prev.map((it, idx) => idx === i ? { ...it, [campo]: valor } : it));
  };
  const removerItem = (i: number) => setItens((prev) => prev.filter((_, idx) => idx !== i));

  const subtotal = itens.reduce((s, it) => s + Number(it.quantidade) * Number(it.valor_unitario), 0);
  const total = subtotal - Number(form.desconto || 0);

  const salvar = async (): Promise<string | null> => {
    if (!form.titulo) { alert("Informe o título do orçamento."); return null; }
    if (itens.length === 0) { alert("Adicione ao menos 1 item."); return null; }
    setSalvando(true);
    const payload = { ...form, desconto: Number(form.desconto) || 0, valor_total: total, cliente_id: form.cliente_id || null };
    let orcId = id;
    if (orcId) {
      await supabase.from("orcamentos").update(payload).eq("id", orcId);
      await supabase.from("orcamento_itens").delete().eq("orcamento_id", orcId);
    } else {
      const { data, error } = await supabase.from("orcamentos").insert(payload).select("id").single();
      if (error) { alert(error.message); setSalvando(false); return null; }
      orcId = (data as any).id;
    }
    if (orcId) {
      const payloadItens = itens.map((it, idx) => ({
        orcamento_id: orcId,
        item_catalogo_id: it.item_catalogo_id ?? null,
        descricao: it.descricao,
        unidade: it.unidade,
        quantidade: Number(it.quantidade) || 0,
        valor_unitario: Number(it.valor_unitario) || 0,
        ordem: idx,
      }));
      await supabase.from("orcamento_itens").insert(payloadItens);
    }
    setSalvando(false);
    return orcId;
  };

  const salvarEVoltar = async () => {
    const ok = await salvar();
    if (ok) router.push("/orcamentos");
  };

  const salvarEgerar = async () => {
    const orcId = await salvar();
    if (!orcId) return;
    const { data: cli } = form.cliente_id
      ? await supabase.from("clientes").select("*").eq("id", form.cliente_id).single()
      : { data: null } as any;
    gerarPdfOrcamento({
      numero: form.numero,
      titulo: form.titulo,
      data_emissao: form.data_emissao,
      validade_dias: form.validade_dias,
      prazo_entrega: form.prazo_entrega,
      forma_pagamento: form.forma_pagamento,
      condicoes: form.condicoes,
      observacoes: form.observacoes,
      desconto: Number(form.desconto) || 0,
      valor_total: total,
      cliente: cli as any,
      itens: itens.map((it) => ({
        descricao: it.descricao, unidade: it.unidade,
        quantidade: Number(it.quantidade), valor_unitario: Number(it.valor_unitario),
      })),
    });
  };

  const catalogoFiltrado = catalogo.filter((c) =>
    [c.codigo, c.descricao, c.categoria].some((v) => (v ?? "").toLowerCase().includes(filtroCat.toLowerCase()))
  );

  return (
    <div>
      <PageHeader
        title={id ? `Editar Orçamento ${form.numero}` : "Novo Orçamento"}
        subtitle="Selecione os itens, ajuste valores e gere o PDF"
        action={
          <div className="flex gap-2">
            <Link href="/orcamentos" className="btn-ghost"><ArrowLeft size={16} /> Voltar</Link>
            <button onClick={salvarEVoltar} disabled={salvando} className="btn-dark"><Save size={16} /> Salvar</button>
            <button onClick={salvarEgerar} disabled={salvando} className="btn-primary"><FileDown size={16} /> Salvar e gerar PDF</button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold mb-3">Dados do Orçamento</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Número</label>
              <input className="input" value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} />
            </div>
            <div>
              <label className="label">Data emissão</label>
              <input className="input" type="date" value={form.data_emissao} onChange={(e) => setForm({ ...form, data_emissao: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Título *</label>
              <input className="input" required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} placeholder="Ex.: Projeto Arquitetônico Residencial - Rua das Flores" />
            </div>
            <div className="col-span-2">
              <label className="label">Cliente</label>
              <select className="input" value={form.cliente_id} onChange={(e) => setForm({ ...form, cliente_id: e.target.value })}>
                <option value="">Selecione...</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Validade (dias)</label>
              <input className="input" type="number" min={1} value={form.validade_dias} onChange={(e) => setForm({ ...form, validade_dias: Number(e.target.value) })} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Prazo de entrega</label>
              <input className="input" value={form.prazo_entrega} onChange={(e) => setForm({ ...form, prazo_entrega: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Forma de pagamento</label>
              <input className="input" value={form.forma_pagamento} onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Condições</label>
              <textarea className="input" rows={2} value={form.condicoes} onChange={(e) => setForm({ ...form, condicoes: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Observações</label>
              <textarea className="input" rows={2} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold mb-3">Catálogo de Itens</h3>
          <input className="input mb-3" placeholder="Filtrar item..." value={filtroCat} onChange={(e) => setFiltroCat(e.target.value)} />
          <div className="max-h-[420px] overflow-y-auto space-y-2 pr-1">
            {catalogoFiltrado.map((c) => (
              <button
                key={c.id}
                onClick={() => adicionarDoCatalogo(c)}
                className="w-full text-left p-2 border border-gray-200 rounded-lg hover:border-amv-yellow hover:bg-amv-yellow/5 transition"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1">
                    <p className="text-xs font-mono text-amv-yellow-dark">{c.codigo}</p>
                    <p className="text-sm font-medium">{c.descricao}</p>
                    <p className="text-xs text-gray-500">{c.categoria} · {c.unidade}</p>
                  </div>
                  <span className="text-sm font-semibold">{brl(c.valor_unitario)}</span>
                </div>
              </button>
            ))}
            {catalogoFiltrado.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-4">Nenhum item encontrado</p>
            )}
          </div>
          <button onClick={adicionarManual} className="btn-ghost w-full mt-3">
            <Plus size={14} /> Item manual
          </button>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold mb-3">Itens do orçamento</h3>
        <table className="w-full text-sm">
          <thead className="text-xs text-gray-600 border-b border-gray-200">
            <tr>
              <th className="text-left py-2">Descrição</th>
              <th className="w-20 text-left">Un.</th>
              <th className="w-24 text-right">Qtd</th>
              <th className="w-36 text-right">Valor unit.</th>
              <th className="w-36 text-right">Subtotal</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {itens.map((it, i) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="py-2 pr-2">
                  <input className="input" value={it.descricao} onChange={(e) => atualizarItem(i, "descricao", e.target.value)} />
                </td>
                <td className="py-2 pr-2">
                  <input className="input" value={it.unidade} onChange={(e) => atualizarItem(i, "unidade", e.target.value)} />
                </td>
                <td className="py-2 pr-2">
                  <input className="input text-right" type="number" step="0.001" min="0" value={it.quantidade} onChange={(e) => atualizarItem(i, "quantidade", Number(e.target.value))} />
                </td>
                <td className="py-2 pr-2">
                  <input className="input text-right" type="number" step="0.01" min="0" value={it.valor_unitario} onChange={(e) => atualizarItem(i, "valor_unitario", Number(e.target.value))} />
                </td>
                <td className="py-2 pr-2 text-right font-medium">{brl(Number(it.quantidade) * Number(it.valor_unitario))}</td>
                <td className="py-2 text-right">
                  <button onClick={() => removerItem(i)} className="text-red-500 hover:text-red-700 p-1"><Trash2 size={16} /></button>
                </td>
              </tr>
            ))}
            {itens.length === 0 && (
              <tr><td colSpan={6} className="py-6 text-center text-gray-400">Nenhum item adicionado ainda. Use o catálogo ao lado ou adicione manualmente.</td></tr>
            )}
          </tbody>
        </table>

        <div className="mt-5 flex justify-end">
          <div className="w-80 space-y-2">
            <div className="flex justify-between text-sm"><span className="text-gray-500">Subtotal</span><span className="font-medium">{brl(subtotal)}</span></div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500">Desconto (R$)</span>
              <input className="input w-32 text-right" type="number" step="0.01" min="0" value={form.desconto} onChange={(e) => setForm({ ...form, desconto: Number(e.target.value) })} />
            </div>
            <div className="flex justify-between text-base pt-2 border-t border-gray-200">
              <span className="font-semibold">Total</span>
              <span className="font-extrabold text-amv-yellow-dark text-lg">{brl(total)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="p-8 text-gray-400">Carregando...</div>}>
      <NovoOrcamentoConteudo />
    </Suspense>
  );
}
