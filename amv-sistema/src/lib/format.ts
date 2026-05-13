export const brl = (n: number | null | undefined) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(n ?? 0));

export const dataBR = (d: string | Date | null | undefined) => {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d + (d.length === 10 ? "T00:00:00" : "")) : d;
  return date.toLocaleDateString("pt-BR");
};

export const diasAte = (d: string | null | undefined) => {
  if (!d) return null;
  const date = new Date(d + "T00:00:00");
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  return Math.ceil((date.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
};

export const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    em_andamento: "bg-blue-100 text-blue-700",
    aguardando_cliente: "bg-orange-100 text-orange-700",
    concluido: "bg-green-100 text-green-700",
    cancelado: "bg-gray-200 text-gray-700",
    suspenso: "bg-gray-200 text-gray-700",
    orcamento: "bg-amv-yellow/20 text-amv-yellow-dark",
    pendente: "bg-orange-100 text-orange-700",
    pago: "bg-green-100 text-green-700",
    vencido: "bg-red-100 text-red-700",
    em_analise: "bg-blue-100 text-blue-700",
    aprovado: "bg-green-100 text-green-700",
    exigencia: "bg-orange-100 text-orange-700",
    arquivado: "bg-gray-200 text-gray-700",
    rascunho: "bg-gray-200 text-gray-700",
    enviado: "bg-blue-100 text-blue-700",
    recusado: "bg-red-100 text-red-700",
    expirado: "bg-red-100 text-red-700",
  };
  return map[status] ?? "bg-gray-100 text-gray-700";
};

export const statusLabel = (s: string) =>
  s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
