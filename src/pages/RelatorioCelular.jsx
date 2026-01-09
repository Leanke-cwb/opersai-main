import { useEffect, useState } from "react";
import { supabase } from "../supabase/client";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function RelatorioCelular() {
  const [celulares, setCelulares] = useState([]);
  const [loading, setLoading] = useState(true);

  const cumprimentoId = new URLSearchParams(window.location.search).get("cumprimentoId");

  useEffect(() => {
    if (!cumprimentoId) return;

    async function carregarDados() {
      const { data, error } = await supabase
        .from("celulares")
        .select("*")
        .eq("cumprimento_id", cumprimentoId)
        .order("numero_item", { ascending: true });

      if (!error) setCelulares(data || []);
      setLoading(false);
    }

    carregarDados();
  }, [cumprimentoId]);

  function gerarPDF() {
    const doc = new jsPDF("p", "mm", "a4");

    celulares.forEach((c, index) => {
      if (index > 0) doc.addPage();

      doc.setFontSize(14);
      doc.text("RELATÓRIO DE APREENSÃO DE APARELHO CELULAR", 105, 15, {
        align: "center",
      });

      doc.setFontSize(11);
      doc.text(`Operação: ${c.nome_operacao}`, 14, 30);
      doc.text(`Alvo: ${c.nome_alvo}`, 14, 36);
      doc.text(`Número do Alvo: ${c.numero_alvo}`, 14, 42);
      doc.text(`Item nº: ${c.numero_item}`, 14, 48);

      autoTable(doc, {
        startY: 55,
        theme: "grid",
        styles: { fontSize: 10 },
        head: [["Campo", "Informação"]],
        body: [
          ["Marca", c.marca],
          ["Modelo", c.modelo],
          ["IMEI 1", c.imei1],
          ["IMEI 2", c.imei2],
          ["Linha 1", c.linha1],
          ["Linha 2", c.linha2],
          ["Operadora 1", c.operadora1],
          ["Operadora 2", c.operadora2],
          ["Número SIM 1", c.numero_sim1],
          ["Número SIM 2", c.numero_sim2],
          ["Cartão de Memória", c.cartao_memoria],
          ["Marca do Cartão", c.marca_memoria],
          ["Capacidade do Cartão", c.capacidade_memoria],
          ["Estado do Aparelho", c.estado_aparelho],
          ["Senha Numérica", c.senha_numerica],
          ["Senha Gestual", c.senha_gestual],
          ["Observações", c.observacoes],
        ],
      });
    });

    doc.save("relatorio_celulares.pdf");
  }

  if (loading) return <p>Carregando relatório...</p>;

  return (
    <div style={{ padding: 20 }}>
      <h2>Relatório de Celulares</h2>

      {celulares.map((c) => (
        <div
          key={c.id}
          style={{
            border: "1px solid #ccc",
            borderRadius: 6,
            padding: 12,
            marginBottom: 10,
          }}
        >
          <strong>Item {c.numero_item}</strong>
          <p>{c.marca} - {c.modelo}</p>
          <p>IMEI: {c.imei1}</p>
        </div>
      ))}

      <button onClick={gerarPDF} style={{ marginTop: 20 }}>
        Gerar PDF
      </button>
    </div>
  );
}
