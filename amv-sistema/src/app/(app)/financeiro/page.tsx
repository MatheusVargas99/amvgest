"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Modal } from "@/components/Modal";
import { Plus, Edit2, Trash2, Search, CheckCircle2 } from "lucide-react";
import { brl, dataBR, diasAte, statusBadge, statusLabel } from "@/lib/format";

const STATUS = ["pendente", "pago", "vencido", "cancelado"];
const FORMAS = ["PIX", "Boleto", "TED", "Dinheiro", "Cartão"];

type Lanc = {
  id: string;
  tipo: "receber" | "pagar";
  descricao: string;
  categoria: string | null;
  cliente_id: string | null;
  projeto_id: string | null;
  valor: number;
  data_emissao: string;
  data_vencimento: string;
  data_pagamento: string | null;
  forma_pagamento: string | null;
  status: string;
  observacoes: string | null;
  clientes?: { nome: string } | null;
  projetos?: { titulo: string } | null;
};

const vazio = {
  tipo: "receber" as "receber" | "pagar",
  descricao: "", categoria: "",
  cliente_id: "", projeto_id: "",
  valor: 0, data_emissao: new Date().toISOString().slice(0, 10),
  data_vencimento: "", data_pagamento: "",
  forma_pagamento: "PIX", status: "pendente", observacoes: ""
};

export default function FinanceiroPage() {
  const supabase = createClient();
  const [itens, setItens] = useState<Lanc[]>([]);
  const [clientes, setClientes] = useState<{ id: string; nome: string }[]>([]);
  const [projetos, setProjetos] = useState<{ id: string; titulo: string }[]>([]);
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Lanc | null>(null);
  const [form, setForm] = useState<any>(vazio);
  const [aba, setAba] = useState<"todos" | "receber" | "pagar">("todos");
  const [filtro, setFiltro] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");

  const carregar = async () => {
    const { data } = await supabase.from("financeiro")
      .select("*,clientes(nome),projetos(titulo)")
      .order("data_vencimento", { ascending: true });
    setItens((data as any) ?? []);
  };

  useEffect(() => {
    carregar();
    supabase.from("clientes").select("id,nome").order("nome").then(({ data }) => setClientes((data as any) ?? []));
    supabase.from("projetos").select("id,titulo").order("titulo").then(({ data }) => setProjetos((data as any) ?? []));
  }, []);

  const abrirNovo = (tipo: "receber" | "pagar" = "receber") => {
    setEditando(null);
    setForm({ ...vazio, tipo });
    setAberto(true);
  };
  const abrirEdicao = (l: Lanc) => {
    setEditando(l);
    setForm({
      tipo: l.tipo, descricao: l.descricao, categoria: l.categoria ?? "",
      cliente_id: l.cliente_id ?? "", projeto_id: l.projeto_id ?? "",
      valor: l.valor, data_emissao: l.data_emissao, data_vencimento: l.data_vencimento,
      data_pagamento: l.data_pagamento ?? "", forma_pagamento: l.forma_pagamento ?? "PIX",
      status: l.status, observacoes: l.observacoes ?? "",
    });
    setAberto(true);
  };

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      valor: Number(form.valor) || 0,
      cliente_id: form.cliente_id || null,
      projeto_id: form.projeto_id || null,
      data_pagamento: form.data_pagamento || null,
    };
    const { error } = editando
      ? await supabase.from("financeiro").update(payload).eq("id", editando.id)
      : await supabase.from("financeiro").insert(payload);
    if (error) return alert(error.message);
    setAberto(false);
    carregar();
  };

  const remover = async (id: string) => {
    if (!confirm("Excluir este lançamento?")) return;
    await supabase.from("financeiro").delete().eq("id", id);
    carregar();
  };

  const marcarPago = async (l: Lanc) => {
    await supabase.from("financeiro").update({
      status: "pago",
      data_pagamento: new Date().toISOString().slice(0, 10),
    }).eq("id", l.id);
    carregar();
  };

  const filtrados = itens.filter((l) => {
    const tipoOk = aba === "todos" || l.tipo === aba;
    const statusOk = filtroStatus === "todos" || l.status === filtroStatus;
    const t = filtro.toLowerCase();
    const m = [l.descricao, l.categoria, l.clientes?.nome, l.projetos?.titulo].some((v) =>
      (v ?? "").toLowerCase().includes(t)
    );
    return tipoOk && statusOk && m;
  });

  const totalReceber = itens.filter((l) => l.tipo === "receber" && l.status === "pendente").reduce((s, l) => s + Number(l.valor), 0);
  const totalPagar = itens.filter((l) => l.tipo === "pagar" && l.status === "pendente").reduce((s, l) => s + Number(l.valor), 0);
  const vencidos = itens.filter((l) => l.status === "pendente" && diasAte(l.data_vencimento)! < 0).length;

  return (
    <div>
      <PageHeader
        title="Financeiro"
        subtitle="Contas a receber e a pagar"
        action={
          <div className="flex gap-2">
            <button onClick={() => abrirNovo("receber")} className="btn-primary"><Plus size={16} /> A Receber</button>
            <button onClick={() => abrirNovo("pagar")} className="btn-dark"><Plus size={16} /> A Pagar</button>
          </div>
        }
      />

      <div className="grid grid-cols-3 gap-4 mb-4">
        <Card titulo="Total a Receber (pendente)" valor={brl(totalReceber)} cor="border-green-200" />
        <Card titulo="Total a Pagar (pendente)" valor={brl(totalPagar)} cor="border-red-200" />
        <Card titulo="Lançamentos Vencidos" valor={String(vencidos)} cor="border-orange-200" />
      </div>

      <div className="card p-4 mb-4 flex flex-col md:flex-row gap-3">
        <div className="flex bg-gray-100 p-1 rounded-lg">
          {(["todos","receber","pagar"] as const).map((k) => (
            <button key={k} onClick={() => setAba(k)} className={`px-4 py-1.5 text-sm rounded-md font-medium ${aba===k ? "bg-white shadow text-amv-black" : "text-gray-500"}`}>
              {k === "todos" ? "Todos" : k === "receber" ? "A Receber" : "A Pagar"}
            </button>
          ))}
        </div>
        <div className="flex-1 flex items-center gap-2">
          <Search size={18} className="text-gray-400" />
          <input className="input border-0 focus:ring-0 flex-1" placeholder="Buscar..." value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        </div>
        <select className="input md:w-44" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
          <option value="todos">Todos status</option>
          {STATUS.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th className="text-left px-4 py-3">Descrição</th>
              <th className="text-left px-4 py-3">Tipo</th>
              <th className="text-left px-4 py-3">Cliente / Projeto</th>
              <th className="text-left px-4 py-3">Vencimento</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Valor</th>
              <th className="px-4 py-3 w-32" />
            </tr>
          </thead>
          <tbody>
            {filtrados.map((l) => {
              const dias = diasAte(l.data_vencimento);
              return (
                <tr key={l.id} className="table-row">
                  <td className="px-4 py-3">
                    <div className="font-medium">{l.descricao}</div>
                    {l.categoria && <div className="text-xs text-gray-500">{l.categoria}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${l.tipo === "receber" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                      {l.tipo === "receber" ? "Receber" : "Pagar"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    <div>{l.clientes?.nome ?? "—"}</div>
                    {l.projetos?.titulo && <div className="text-xs text-gray-500">{l.projetos.titulo}</div>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {dataBR(l.data_vencimento)}
                    {dias !== null && l.status === "pendente" && (
                      <p className={`text-xs ${dias < 0 ? "text-red-600 font-semibold" : dias <= 7 ? "text-orange-600 font-semibold" : "text-gray-500"}`}>
                        {dias < 0 ? `${Math.abs(dias)}d em atraso` : `em ${dias}d`}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3"><span className={`badge ${statusBadge(l.status)}`}>{statusLabel(l.status)}</span></td>
                  <td className={`px-4 py-3 text-right font-semibold ${l.tipo === "receber" ? "text-green-700" : "text-red-700"}`}>
                    {l.tipo === "receber" ? "+" : "-"} {brl(l.valor)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {l.status === "pendente" && (
                      <button onClick={() => marcarPago(l)} className="text-green-600 hover:text-green-700 p-1" title="Marcar como pago">
                        <CheckCircle2 size={16} />
                      </button>
                    )}
                    <button onClick={() => abrirEdicao(l)} className="text-gray-500 hover:text-amv-black p-1 ml-1"><Edit2 size={16} /></button>
                    <button onClick={() => remover(l.id)} className="text-red-500 hover:text-red-700 p-1 ml-1"><Trash2 size={16} /></button>
                  </td>
                </tr>
              );
            })}
            {filtrados.length === 0 && (
              <tr><td colSpan={7} className="text-center py-10 text-gray-400">Nenhum lançamento encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {aberto && (
        <Modal titulo={editando ? "Editar Lançamento" : `Novo Lançamento - ${form.tipo === "receber" ? "A Receber" : "A Pagar"}`} fechar={() => setAberto(false)} wide>
          <form onSubmit={salvar} className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Tipo *</label>
              <select className="input" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                <option value="receber">A Receber</option>
                <option value="pagar">A Pagar</option>
              </select>
            </div>
            <div>
              <label className="label">Valor (R$) *</label>
              <input className="input" type="number" step="0.01" min="0" required value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Descrição *</label>
              <input className="input" required value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
            </div>
            <div>
              <label className="label">Categoria</label>
              <input className="input" placeholder="Ex.: projeto, salário, aluguel..." value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} />
            </div>
            <div>
              <label className="label">Forma de pagamento</label>
              <select className="input" value={form.forma_pagamento} onChange={(e) => setForm({ ...form, forma_pagamento: e.target.value })}>
                {FORMAS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Cliente</label>
              <select className="input" value={form.cliente_id} onChange={(e) => setForm({ ...form, cliente_id: e.target.value })}>
                <option value="">—</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Projeto</label>
              <select className="input" value={form.projeto_id} onChange={(e) => setForm({ ...form, projeto_id: e.target.value })}>
                <option value="">—</option>
                {projetos.map((p) => <option key={p.id} value={p.id}>{p.titulo}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Emissão *</label>
              <input className="input" type="date" required value={form.data_emissao} onChange={(e) => setForm({ ...form, data_emissao: e.target.value })} />
            </div>
            <div>
              <label className="label">Vencimento *</label>
              <input className="input" type="date" required value={form.data_vencimento} onChange={(e) => setForm({ ...form, data_vencimento: e.target.value })} />
            </div>
            <div>
              <label className="label">Data do pagamento</label>
              <input className="input" type="date" value={form.data_pagamento} onChange={(e) => setForm({ ...form, data_pagamento: e.target.value })} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUS.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Observações</label>
              <textarea className="input" rows={3} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
            </div>
            <div className="col-span-2 flex gap-2 justify-end">
              <button type="button" onClick={() => setAberto(false)} className="btn-ghost">Cancelar</button>
              <button type="submit" className="btn-primary">Salvar</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function Card({ titulo, valor, cor }: { titulo: string; valor: string; cor: string }) {
  return (
    <div className={`card p-5 border-l-4 ${cor}`}>
      <p className="text-xs uppercase tracking-wide text-gray-500 font-semibold">{titulo}</p>
      <p className="text-2xl font-extrabold text-amv-black mt-1">{valor}</p>
    </div>
  );
}
