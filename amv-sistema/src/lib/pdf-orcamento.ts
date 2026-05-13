"use client";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { brl, dataBR } from "@/lib/format";

export type DadosOrcamentoPDF = {
  numero: string;
  titulo: string;
  data_emissao: string;
  validade_dias: number;
  prazo_entrega: string | null;
  forma_pagamento: string | null;
  condicoes: string | null;
  observacoes: string | null;
  desconto: number;
  valor_total: number;
  cliente: {
    nome: string;
    documento: string | null;
    email: string | null;
    telefone: string | null;
    endereco: string | null;
    cidade: string | null;
    estado: string | null;
  } | null;
  itens: {
    descricao: string;
    unidade: string;
    quantidade: number;
    valor_unitario: number;
  }[];
};

// Cores AMV
const AMARELO: [number, number, number] = [245, 184, 46];
const PRETO: [number, number, number] = [10, 10, 10];
const CINZA: [number, number, number] = [120, 120, 120];

export function gerarPdfOrcamento(d: DadosOrcamentoPDF) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const margem = 15;

  // ---- Cabeçalho preto com logo desenhado ----
  doc.setFillColor(...PRETO);
  doc.rect(0, 0, W, 32, "F");

  // Logo simulado: 6 barras estilo AMV
  doc.setFillColor(...AMARELO);
  const baseX = margem;
  const baseY = 9;
  const alturas = [12, 18, 14, 20, 16, 10];
  alturas.forEach((h, i) => {
    doc.rect(baseX + i * 3.5, baseY + (20 - h), 2.2, h, "F");
  });

  // Nome
  doc.setTextColor(...AMARELO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("AMV", baseX + 27, 18);
  doc.setFontSize(7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(220);
  doc.text("E N G E N H A R I A", baseX + 27, 23);

  // Nº orçamento à direita
  doc.setTextColor(...AMARELO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("ORÇAMENTO", W - margem, 14, { align: "right" });
  doc.setFontSize(10);
  doc.setTextColor(255);
  doc.text(d.numero || "—", W - margem, 21, { align: "right" });
  doc.setFontSize(8);
  doc.setTextColor(200);
  doc.text(`Emissão: ${dataBR(d.data_emissao)}`, W - margem, 27, { align: "right" });

  let y = 42;

  // Título do orçamento
  doc.setTextColor(...PRETO);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(d.titulo, margem, y);
  y += 7;

  // ---- Bloco do cliente ----
  doc.setDrawColor(...AMARELO);
  doc.setLineWidth(0.4);
  doc.line(margem, y, W - margem, y);
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...PRETO);
  doc.text("CLIENTE", margem, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  if (d.cliente) {
    doc.text(d.cliente.nome, margem, y);
    y += 5;
    doc.setFontSize(9);
    doc.setTextColor(...CINZA);
    const linhas: string[] = [];
    if (d.cliente.documento) linhas.push(`Doc.: ${d.cliente.documento}`);
    if (d.cliente.telefone) linhas.push(`Tel.: ${d.cliente.telefone}`);
    if (d.cliente.email) linhas.push(`E-mail: ${d.cliente.email}`);
    if (linhas.length) { doc.text(linhas.join("   |   "), margem, y); y += 5; }
    const end = [d.cliente.endereco, d.cliente.cidade, d.cliente.estado].filter(Boolean).join(" - ");
    if (end) { doc.text(end, margem, y); y += 5; }
  } else {
    doc.text("—", margem, y); y += 5;
  }

  y += 3;

  // ---- Tabela de itens ----
  const linhas = d.itens.map((it, i) => [
    String(i + 1),
    it.descricao,
    it.unidade,
    Number(it.quantidade).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 3 }),
    brl(it.valor_unitario),
    brl(Number(it.quantidade) * Number(it.valor_unitario)),
  ]);

  autoTable(doc, {
    startY: y,
    head: [["#", "Descrição do serviço", "Un.", "Qtd.", "Valor unit.", "Subtotal"]],
    body: linhas,
    theme: "grid",
    headStyles: { fillColor: PRETO, textColor: AMARELO, fontStyle: "bold", fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: 40 },
    alternateRowStyles: { fillColor: [248, 248, 248] },
    columnStyles: {
      0: { halign: "center", cellWidth: 10 },
      2: { halign: "center", cellWidth: 14 },
      3: { halign: "right", cellWidth: 18 },
      4: { halign: "right", cellWidth: 28 },
      5: { halign: "right", cellWidth: 28 },
    },
    margin: { left: margem, right: margem },
  });

  let yFinal = (doc as any).lastAutoTable.finalY + 6;

  // ---- Totais ----
  const subtotal = d.itens.reduce((s, it) => s + Number(it.quantidade) * Number(it.valor_unitario), 0);
  const desconto = Number(d.desconto) || 0;
  const total = subtotal - desconto;

  const colDir = W - margem;
  doc.setFontSize(9);
  doc.setTextColor(...PRETO);
  doc.setFont("helvetica", "normal");
  doc.text("Subtotal", colDir - 40, yFinal); doc.text(brl(subtotal), colDir, yFinal, { align: "right" });
  yFinal += 5;
  if (desconto > 0) {
    doc.setTextColor(180, 0, 0);
    doc.text("Desconto", colDir - 40, yFinal); doc.text(`- ${brl(desconto)}`, colDir, yFinal, { align: "right" });
    yFinal += 5;
  }
  doc.setFillColor(...AMARELO);
  doc.rect(colDir - 55, yFinal - 4, 55, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PRETO);
  doc.setFontSize(11);
  doc.text("TOTAL", colDir - 50, yFinal + 1.5);
  doc.text(brl(total), colDir - 2, yFinal + 1.5, { align: "right" });

  yFinal += 14;

  // ---- Condições ----
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PRETO);
  doc.text("CONDIÇÕES COMERCIAIS", margem, yFinal);
  yFinal += 5;

  doc.setFont("helvetica", "normal");
  doc.setTextColor(60);
  const condicoes = [
    `• Validade da proposta: ${d.validade_dias} dias a partir da data de emissão`,
    d.prazo_entrega ? `• Prazo de entrega: ${d.prazo_entrega}` : null,
    d.forma_pagamento ? `• Forma de pagamento: ${d.forma_pagamento}` : null,
  ].filter(Boolean) as string[];
  condicoes.forEach((c) => { doc.text(c, margem, yFinal); yFinal += 5; });

  if (d.condicoes) {
    const splitted = doc.splitTextToSize(d.condicoes, W - margem * 2);
    doc.text(splitted, margem, yFinal);
    yFinal += splitted.length * 5;
  }

  if (d.observacoes) {
    yFinal += 3;
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PRETO);
    doc.text("OBSERVAÇÕES", margem, yFinal);
    yFinal += 5;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60);
    const obs = doc.splitTextToSize(d.observacoes, W - margem * 2);
    doc.text(obs, margem, yFinal);
    yFinal += obs.length * 5;
  }

  // ---- Rodapé ----
  doc.setDrawColor(...AMARELO);
  doc.setLineWidth(0.4);
  doc.line(margem, H - 18, W - margem, H - 18);

  doc.setFontSize(8);
  doc.setTextColor(...CINZA);
  doc.text("AMV Engenharia", margem, H - 12);
  doc.text("contato@amvengenharia.com.br", margem, H - 8);
  doc.text(`Página ${doc.getNumberOfPages()}`, W - margem, H - 8, { align: "right" });

  doc.save(`Orcamento_${d.numero || "AMV"}.pdf`);
}
