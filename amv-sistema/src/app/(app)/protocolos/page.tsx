"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Modal } from "@/components/Modal";
import { Plus, Edit2, Trash2, Search } from "lucide-react";
import { dataBR, diasAte, statusBadge, statusLabel } from "@/lib/format";

const TIPOS = [
  { v: "prefeitura",     l: "Prefeitura (Alvará / Habite-se)" },
  { v: "bombeiros",      l: "Corpo de Bombeiros (AVCB/CLCB)" },
  { v: "crea_art",       l: "CREA / ART" },
  { v: "concessionaria", l: "Concessionária (Sabesp, Enel...)" },
  { v: "ambiental",      l: "Ambiental (CETESB, IBAMA...)" },
  { v: "outro",          l: "Outro" },
];
const STATUS = ["em_analise", "aprovado", "exigencia", "vencido", "arquivado"];

type Protocolo = {
  id: string;
  projeto_id: string | null;
  cliente_id: string | null;
  tipo: string;
  orgao: string | null;
  numero_protocolo: string | null;
  descricao: string | null;
  data_entrada: string | null;
  data_vencimento: string | null;
  status: string;
  observacoes: string | null;
  projetos?: { titulo: string } | null;
  clientes?: { nome: string } | null;
};

const vazio = {
  projeto_id: "", cliente_id: "", tipo: "prefeitura",
  orgao: "", numero_protocolo: "", descricao: "",
  data_entrada: "", data_vencimento: "", status: "em_analise", observacoes: ""
};

export default function ProtocolosPage() {
  const supabase = createClient();
  const [itens, setItens] = useState<Protocolo[]>([]);
  const [projetos, setProjetos] = useState<{ id: string; titulo: string; cliente_id: string }[]>([]);
  const [clientes, setClientes] = useState<{ id: string; nome: string }[]>([]);
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Protocolo | null>(null);
  const [form, setForm] = useState<any>(vazio);
  const [filtro, setFiltro] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("todos");

  const carregar = async () => {
    const { data } = await supabase.from("protocolos")
      .select("*,projetos(titulo),clientes(nome)")
      .order("data_vencimento", { ascending: true });
    setItens((data as any) ?? []);
  };

  useEffect(() => {
    carregar();
    supabase.from("projetos").select("id,titulo,cliente_id").order("titulo").then(({ data }) => setProjetos((data as any) ?? []));
    supabase.from("clientes").select("id,nome").order("nome").then(({ data }) => setClientes((data as any) ?? []));
  }, []);

  const abrirNovo = () => { setEditando(null); setForm(vazio); setAberto(true); };
  const abrirEdicao = (p: Protocolo) => {
    setEditando(p);
    setForm({
      projeto_id: p.projeto_id ?? "",
      cliente_id: p.cliente_id ?? "",
      tipo: p.tipo, orgao: p.orgao ?? "",
      numero_protocolo: p.numero_protocolo ?? "",
      descricao: p.descricao ?? "",
      data_entrada: p.data_entrada ?? "",
      data_vencimento: p.data_vencimento ?? "",
      status: p.status, observacoes: p.observacoes ?? "",
    });
    setAberto(true);
  };

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      projeto_id: form.projeto_id || null,
      cliente_id: form.cliente_id || null,
      data_entrada: form.data_entrada || null,
      data_vencimento: form.data_vencimento || null,
    };
    const { error } = editando
      ? await supabase.from("protocolos").update(payload).eq("id", editando.id)
      : await supabase.from("protocolos").insert(payload);
    if (error) return alert(error.message);
    setAberto(false);
    carregar();
  };

  const remover = async (id: string) => {
    if (!confirm("Excluir este protocolo?")) return;
    await supabase.from("protocolos").delete().eq("id", id);
    carregar();
  };

  const filtrados = itens.filter((p) => {
    const t = filtro.toLowerCase();
    const ok = filtroTipo === "todos" || p.tipo === filtroTipo;
    const m = [p.orgao, p.numero_protocolo, p.descricao, p.projetos?.titulo, p.clientes?.nome].some((v) =>
      (v ?? "").toLowerCase().includes(t)
    );
    return ok && m;
  });

  return (
    <div>
      <PageHeader
        title="Protocolos"
        subtitle="Controle de protocolos e vencimentos junto aos órgãos públicos"
        action={<button onClick={abrirNovo} className="btn-primary"><Plus size={16} /> Novo Protocolo</button>}
      />

      <div className="card p-4 mb-4 flex flex-col md:flex-row gap-3">
        <div className="flex-1 flex items-center gap-2">
          <Search size={18} className="text-gray-400" />
          <input className="input border-0 focus:ring-0 flex-1" placeholder="Buscar..." value={filtro} onChange={(e) => setFiltro(e.target.value)} />
        </div>
        <select className="input md:w-72" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
          <option value="todos">Todos os tipos</option>
          {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th className="text-left px-4 py-3">Tipo / Órgão</th>
              <th className="text-left px-4 py-3">Projeto</th>
              <th className="text-left px-4 py-3">Nº Protocolo</th>
              <th className="text-left px-4 py-3">Entrada</th>
              <th className="text-left px-4 py-3">Vencimento</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="px-4 py-3 w-24" />
            </tr>
          </thead>
          <tbody>
            {filtrados.map((p) => {
              const dias = diasAte(p.data_vencimento);
              return (
                <tr key={p.id} className="table-row">
                  <td className="px-4 py-3">
                    <div className="font-medium">{TIPOS.find((t) => t.v === p.tipo)?.l ?? p.tipo}</div>
                    <div className="text-xs text-gray-500">{p.orgao || "—"}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{p.projetos?.titulo || p.clientes?.nome || "—"}</td>
                  <td className="px-4 py-3 font-mono text-xs">{p.numero_protocolo || "—"}</td>
                  <td className="px-4 py-3 text-gray-600">{dataBR(p.data_entrada)}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {dataBR(p.data_vencimento)}
                    {dias !== null && !["aprovado","arquivado"].includes(p.status) && (
                      <p className={`text-xs ${dias < 0 ? "text-red-600 font-semibold" : dias <= 7 ? "text-orange-600 font-semibold" : "text-gray-500"}`}>
                        {dias < 0 ? `${Math.abs(dias)}d em atraso` : `em ${dias}d`}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3"><span className={`badge ${statusBadge(p.status)}`}>{statusLabel(p.status)}</span></td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => abrirEdicao(p)} className="text-gray-500 hover:text-amv-black p-1"><Edit2 size={16} /></button>
                    <button onClick={() => remover(p.id)} className="text-red-500 hover:text-red-700 p-1 ml-1"><Trash2 size={16} /></button>
                  </td>
                </tr>
              );
            })}
            {filtrados.length === 0 && (
              <tr><td colSpan={7} className="text-center py-10 text-gray-400">Nenhum protocolo encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {aberto && (
        <Modal titulo={editando ? "Editar Protocolo" : "Novo Protocolo"} fechar={() => setAberto(false)} wide>
          <form onSubmit={salvar} className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Tipo *</label>
              <select className="input" required value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                {TIPOS.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Órgão</label>
              <input className="input" placeholder="Ex.: Prefeitura SP, CB-SP, CREA-SP, Sabesp..." value={form.orgao} onChange={(e) => setForm({ ...form, orgao: e.target.value })} />
            </div>
            <div>
              <label className="label">Projeto</label>
              <select className="input" value={form.projeto_id} onChange={(e) => {
                const proj = projetos.find((p) => p.id === e.target.value);
                setForm({ ...form, projeto_id: e.target.value, cliente_id: proj?.cliente_id ?? form.cliente_id });
              }}>
                <option value="">— Sem projeto —</option>
                {projetos.map((p) => <option key={p.id} value={p.id}>{p.titulo}</option>)}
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
              <label className="label">Nº do Protocolo</label>
              <input className="input" value={form.numero_protocolo} onChange={(e) => setForm({ ...form, numero_protocolo: e.target.value })} />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {STATUS.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Data de entrada</label>
              <input className="input" type="date" value={form.data_entrada} onChange={(e) => setForm({ ...form, data_entrada: e.target.value })} />
            </div>
            <div>
              <label className="label">Vencimento</label>
              <input className="input" type="date" value={form.data_vencimento} onChange={(e) => setForm({ ...form, data_vencimento: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Descrição</label>
              <input className="input" value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />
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
