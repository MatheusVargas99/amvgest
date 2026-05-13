"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Plus, Search, Edit2, Trash2, FolderKanban, X } from "lucide-react";
import { dataBR, brl, statusBadge, statusLabel } from "@/lib/format";

type Cliente = {
  id: string;
  nome: string;
  tipo: "PF" | "PJ";
  documento: string | null;
  email: string | null;
  telefone: string | null;
  cidade: string | null;
  estado: string | null;
  endereco: string | null;
  observacoes: string | null;
};

const vazio: Omit<Cliente, "id"> = {
  nome: "", tipo: "PF", documento: "", email: "",
  telefone: "", cidade: "", estado: "", endereco: "", observacoes: ""
};

export default function ClientesPage() {
  const supabase = createClient();
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [filtro, setFiltro] = useState("");
  const [editando, setEditando] = useState<Cliente | null>(null);
  const [form, setForm] = useState<any>(vazio);
  const [aberto, setAberto] = useState(false);
  const [detalhes, setDetalhes] = useState<Cliente | null>(null);
  const [projetosCliente, setProjetosCliente] = useState<any[]>([]);

  const carregar = async () => {
    const { data } = await supabase.from("clientes").select("*").order("nome");
    setClientes((data as Cliente[]) ?? []);
  };

  useEffect(() => { carregar(); }, []);

  const abrirNovo = () => { setEditando(null); setForm(vazio); setAberto(true); };
  const abrirEdicao = (c: Cliente) => { setEditando(c); setForm(c); setAberto(true); };

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editando) {
      await supabase.from("clientes").update(form).eq("id", editando.id);
    } else {
      await supabase.from("clientes").insert(form);
    }
    setAberto(false);
    carregar();
  };

  const remover = async (id: string) => {
    if (!confirm("Excluir este cliente? Projetos vinculados impedirão a exclusão.")) return;
    const { error } = await supabase.from("clientes").delete().eq("id", id);
    if (error) alert(error.message);
    carregar();
  };

  const abrirDetalhes = async (c: Cliente) => {
    setDetalhes(c);
    const { data } = await supabase
      .from("projetos")
      .select("id,titulo,status,data_entrega_prevista,valor_total,tipo")
      .eq("cliente_id", c.id)
      .order("criado_em", { ascending: false });
    setProjetosCliente((data as any) ?? []);
  };

  const filtrados = clientes.filter((c) =>
    [c.nome, c.documento, c.email, c.cidade].some((v) =>
      (v ?? "").toLowerCase().includes(filtro.toLowerCase())
    )
  );

  return (
    <div>
      <PageHeader
        title="Clientes"
        subtitle="Cadastro e histórico de projetos por cliente"
        action={
          <button onClick={abrirNovo} className="btn-primary">
            <Plus size={16} /> Novo Cliente
          </button>
        }
      />

      <div className="card p-4 mb-4 flex items-center gap-3">
        <Search size={18} className="text-gray-400" />
        <input
          className="input border-0 focus:ring-0 flex-1"
          placeholder="Filtrar por nome, CPF/CNPJ, e-mail ou cidade..."
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
        />
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-600">
            <tr>
              <th className="text-left px-4 py-3">Nome</th>
              <th className="text-left px-4 py-3">Tipo</th>
              <th className="text-left px-4 py-3">Documento</th>
              <th className="text-left px-4 py-3">Cidade/UF</th>
              <th className="text-left px-4 py-3">Contato</th>
              <th className="px-4 py-3 w-32" />
            </tr>
          </thead>
          <tbody>
            {filtrados.map((c) => (
              <tr key={c.id} className="table-row">
                <td className="px-4 py-3">
                  <button onClick={() => abrirDetalhes(c)} className="font-medium hover:text-amv-yellow-dark text-left">
                    {c.nome}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <span className="badge bg-gray-100 text-gray-700">{c.tipo}</span>
                </td>
                <td className="px-4 py-3 text-gray-600">{c.documento || "—"}</td>
                <td className="px-4 py-3 text-gray-600">{[c.cidade, c.estado].filter(Boolean).join("/") || "—"}</td>
                <td className="px-4 py-3 text-gray-600">{c.email || c.telefone || "—"}</td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => abrirDetalhes(c)} className="text-amv-yellow-dark hover:text-amv-yellow p-1" title="Ver projetos">
                    <FolderKanban size={16} />
                  </button>
                  <button onClick={() => abrirEdicao(c)} className="text-gray-500 hover:text-amv-black p-1 ml-1" title="Editar">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => remover(c.id)} className="text-red-500 hover:text-red-700 p-1 ml-1" title="Excluir">
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {filtrados.length === 0 && (
              <tr><td colSpan={6} className="text-center py-10 text-gray-400">Nenhum cliente encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal de cadastro/edição */}
      {aberto && (
        <Modal titulo={editando ? "Editar Cliente" : "Novo Cliente"} fechar={() => setAberto(false)}>
          <form onSubmit={salvar} className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="label">Nome / Razão social *</label>
              <input className="input" required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
            </div>
            <div>
              <label className="label">Tipo</label>
              <select className="input" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                <option value="PF">Pessoa Física</option>
                <option value="PJ">Pessoa Jurídica</option>
              </select>
            </div>
            <div>
              <label className="label">CPF / CNPJ</label>
              <input className="input" value={form.documento ?? ""} onChange={(e) => setForm({ ...form, documento: e.target.value })} />
            </div>
            <div>
              <label className="label">E-mail</label>
              <input className="input" type="email" value={form.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label">Telefone</label>
              <input className="input" value={form.telefone ?? ""} onChange={(e) => setForm({ ...form, telefone: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="label">Endereço</label>
              <input className="input" value={form.endereco ?? ""} onChange={(e) => setForm({ ...form, endereco: e.target.value })} />
            </div>
            <div>
              <label className="label">Cidade</label>
              <input className="input" value={form.cidade ?? ""} onChange={(e) => setForm({ ...form, cidade: e.target.value })} />
            </div>
            <div>
              <label className="label">UF</label>
              <input className="input" maxLength={2} value={form.estado ?? ""} onChange={(e) => setForm({ ...form, estado: e.target.value.toUpperCase() })} />
            </div>
            <div className="col-span-2">
              <label className="label">Observações</label>
              <textarea className="input" rows={3} value={form.observacoes ?? ""} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />
            </div>
            <div className="col-span-2 flex gap-2 justify-end">
              <button type="button" onClick={() => setAberto(false)} className="btn-ghost">Cancelar</button>
              <button type="submit" className="btn-primary">Salvar</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal de detalhes / histórico */}
      {detalhes && (
        <Modal titulo={detalhes.nome} fechar={() => setDetalhes(null)} wide>
          <div className="grid grid-cols-3 gap-3 text-sm mb-5">
            <Info k="Tipo" v={detalhes.tipo === "PF" ? "Pessoa Física" : "Pessoa Jurídica"} />
            <Info k="Documento" v={detalhes.documento ?? "—"} />
            <Info k="Telefone" v={detalhes.telefone ?? "—"} />
            <Info k="E-mail" v={detalhes.email ?? "—"} />
            <Info k="Cidade/UF" v={[detalhes.cidade, detalhes.estado].filter(Boolean).join("/") || "—"} />
            <Info k="Endereço" v={detalhes.endereco ?? "—"} />
          </div>

          <h3 className="font-semibold text-amv-black mb-3">Projetos deste cliente</h3>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                <tr>
                  <th className="text-left px-4 py-2">Título</th>
                  <th className="text-left px-4 py-2">Tipo</th>
                  <th className="text-left px-4 py-2">Status</th>
                  <th className="text-left px-4 py-2">Entrega</th>
                  <th className="text-right px-4 py-2">Valor</th>
                </tr>
              </thead>
              <tbody>
                {projetosCliente.map((p) => (
                  <tr key={p.id} className="table-row">
                    <td className="px-4 py-2 font-medium">{p.titulo}</td>
                    <td className="px-4 py-2 text-gray-600">{p.tipo ?? "—"}</td>
                    <td className="px-4 py-2"><span className={`badge ${statusBadge(p.status)}`}>{statusLabel(p.status)}</span></td>
                    <td className="px-4 py-2 text-gray-600">{dataBR(p.data_entrega_prevista)}</td>
                    <td className="px-4 py-2 text-right">{brl(p.valor_total)}</td>
                  </tr>
                ))}
                {projetosCliente.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-6 text-gray-400">Nenhum projeto cadastrado.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Info({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase font-semibold text-gray-400">{k}</p>
      <p className="text-gray-800">{v}</p>
    </div>
  );
}

function Modal({ titulo, fechar, children, wide }: { titulo: string; fechar: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className={`bg-white rounded-xl shadow-card max-h-[90vh] overflow-y-auto w-full ${wide ? "max-w-3xl" : "max-w-xl"}`}>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-bold text-amv-black">{titulo}</h2>
          <button onClick={fechar} className="text-gray-400 hover:text-amv-black"><X size={20} /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
