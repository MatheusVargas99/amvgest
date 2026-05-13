"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Modal } from "@/components/Modal";
import { Plus, Edit2, Trash2, Search, Calendar } from "lucide-react";
import { brl, dataBR, diasAte, statusBadge, statusLabel } from "@/lib/format";

type Projeto = {
  id: string;
  cliente_id: string;
  titulo: string;
  tipo: string | null;
  endereco_obra: string | null;
  responsavel_tecnico: string | null;
  data_inicio: string | null;
  data_entrega_prevista: string | null;
  data_entrega_real: string | null;
  status: string;
  valor_total: number;
  observacoes: string | null;
  clientes?: { nome: string } | null;
};

const TIPOS = ["Arquitetônico", "Estrutural", "Hidrossanitário", "Elétrico", "SPDA", "Aprovação", "Regularização", "AVCB", "Habite-se", "Outro"];
const STATUS = ["orcamento", "em_andamento", "aguardando_cliente", "concluido", "cancelado", "suspenso"];

const vazio = {
  cliente_id: "", titulo: "", tipo: "", endereco_obra: "",
  responsavel_tecnico: "", data_inicio: "", data_entrega_prevista: "",
  data_entrega_real: "", status: "em_andamento", valor_total: 0, observacoes: ""
};

export default function ProjetosPage() {
  const supabase = createClient();
  const [projetos, setProjetos] = useState<Projeto[]>([]);
  const [clientes, setClientes] = useState<{ id: string; nome: string }[]>([]);
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Projeto | null>(null);
  const [form, setForm] = useState<any>(vazio);
  const [filtro, setFiltro] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("todos");

  const carregar = async () => {
    const { data } = await supabase.from("projetos")
      .select("*,clientes(nome)")
      .order("data_entrega_prevista", { ascending: true });
    setProjetos((data as any) ?? []);
  };

  useEffect(() => {
    carregar();
    supabase.from("clientes").select("id,nome").order("nome").then(({ data }) => setClientes((data as any) ?? []));
  }, []);

  const abrirNovo = () => { setEditando(null); setForm(vazio); setAberto(true); };
  const abrirEdicao = (p: Projeto) => {
    setEditando(p);
    setForm({
      cliente_id: p.cliente_id,
      titulo: p.titulo,
      tipo: p.tipo ?? "",
      endereco_obra: p.endereco_obra ?? "",
      responsavel_tecnico: p.responsavel_tecnico ?? "",
      data_inicio: p.data_inicio ?? "",
      data_entrega_prevista: p.data_entrega_prevista ?? "",
      data_entrega_real: p.data_entrega_real ?? "",
      status: p.status,
      valor_total: p.valor_total ?? 0,
      observacoes: p.observacoes ?? "",
    });
    setAberto(true);
  };

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      valor_total: Number(form.valor_total) || 0,
      data_inicio: form.data_inicio || null,
      data_entrega_prevista: form.data_entrega_prevista || null,
      data_entrega_real: form.data_entrega_real || null,
    };
    const { error } = editando
      ? await supabase.from("projetos").update(payload).eq("id", editando.id)
      : await supabase.from("projetos").insert(payload);
    if (error) return alert(error.message);
    setAberto(false);
    carregar();
  };

  const remover = async (id: string) => {
    if (!confirm("Excluir este projeto?")) return;
    await supabase.from("projetos").delete().eq("id", id);
    carregar();
  };

  const filtrados = projetos.filter((p) => {
    const ok = filtroStatus === "todos" || p.status === filtroStatus;
    const t = filtro.toLowerCase();
    const m = [p.titulo, p.tipo, p.endereco_obra, p.clientes?.nome].some((v) => (v ?? "").toLowerCase().includes(t));
    return ok && m;
  });

  return (
    <div>
      <PageHeader
        title="Projetos"
        subtitle="Controle de prazos e status dos projetos"
        action={<button onClick={abrirNovo} className="btn-primary"><Plus size={16} /> Novo Projeto</button>}
      />

      <div className="card p-4 mb-4 flex flex-col md:flex-row gap-3">
        <div className="flex-1 flex items-center gap-2">
          <Search size={18} className="text-gray-400" />
          <input className="input border-0 focus:ring-0 flex-1" placeholder="Buscar por título, cliente, endereço..." value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        </div>
        <select className="input md:w-56" value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
          <option value="todos">Todos os status</option>
          {STATUS.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th className="text-left px-4 py-3">Projeto</th>
              <th className="text-left px-4 py-3">Cliente</th>
              <th className="text-left px-4 py-3">Tipo</th>
              <th className="text-left px-4 py-3">Entrega prevista</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Valor</th>
              <th className="px-4 py-3 w-24" />
            </tr>
          </thead>
          <tbody>
            {filtrados.map((p) => {
              const dias = diasAte(p.data_entrega_prevista);
              return (
                <tr key={p.id} className="table-row">
                  <td className="px-4 py-3">
                    <div className="font-medium">{p.titulo}</div>
                    <div className="text-xs text-gray-500">{p.endereco_obra || "—"}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{p.clientes?.nome ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{p.tipo ?? "—"}</td>
                  <td className="px-4 py-3 text-gray-600">
                    <div className="flex items-center gap-1">
                      <Calendar size={14} /> {dataBR(p.data_entrega_prevista)}
                    </div>
                    {dias !== null && p.status !== "concluido" && p.status !== "cancelado" && (
                      <p className={`text-xs ${dias < 0 ? "text-red-600 font-semibold" : dias <= 7 ? "text-orange-600 font-semibold" : "text-gray-500"}`}>
                        {dias < 0 ? `${Math.abs(dias)}d em atraso` : `em ${dias}d`}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3"><span className={`badge ${statusBadge(p.status)}`}>{statusLabel(p.status)}</span></td>
                  <td className="px-4 py-3 text-right font-medium">{brl(p.valor_total)}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => abrirEdicao(p)} className="text-gray-500 hover:text-amv-black p-1"><Edit2 size={16} /></button>
                    <button onClick={() => remover(p.id)} className="text-red-500 hover:text-red-700 p-1 ml-1"><Trash2 size={16} /></button>
                  </td>
                </tr>
              );
            })}
            {filtrados.length === 0 && (
              <tr><td colSpan={7} className="text-center py-10 text-gray-400">Nenhum projeto encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {aberto && (
        <Modal titulo={editando ? "Editar Projeto" : "Novo Projeto"} fechar={() => setAberto(false)} wide>
          <form onSubmit={salvar} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Título *</label>
              <input className="input" required value={form.titulo} onChange={(e) => setForm({ ...form, titulo: e.target.value })} />
            </div>
            <div>
              <label className="label">Cliente *</label>
              <select className="input" required value={form.cliente_id} onChange={(e) => setForm({ ...form, cliente_id: e.target.value })}>
                <option value="">Selecione...</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Tipo</label>
              <select className="input" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                <option value="">Selecione...</option>
                {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Endereço da obra</label>
              <input className="input" value={form.endereco_obra} onChange={(e) => setForm({ ...form, endereco_obra: e.target.value })} />
            </div>
            <div>
              <label className="label">Responsável Técnico</label>
              <input className="input" value={form.responsavel_tecnico} onChange={(e) => setForm({ ...form, responsavel_tecnico: e.target.value })} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUS.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Data de início</label>
              <input className="input" type="date" value={form.data_inicio} onChange={(e) => setForm({ ...form, data_inicio: e.target.value })} />
            </div>
            <div>
              <label className="label">Entrega prevista</label>
              <input className="input" type="date" value={form.data_entrega_prevista} onChange={(e) => setForm({ ...form, data_entrega_prevista: e.target.value })} />
            </div>
            <div>
              <label className="label">Entrega real</label>
              <input className="input" type="date" value={form.data_entrega_real} onChange={(e) => setForm({ ...form, data_entrega_real: e.target.value })} />
            </div>
            <div>
              <label className="label">Valor total (R$)</label>
              <input className="input" type="number" step="0.01" min="0" value={form.valor_total} onChange={(e) => setForm({ ...form, valor_total: e.target.value })} />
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
