import React, { useState, useEffect } from "react";
import { supabase } from "../supabase/client";
import { useNavigate } from "react-router-dom";

export default function CadastrarAlvo() {
  const [form, setForm] = useState({
    operacao_id: "",
    numero_alvo: "",
    nome: "",
    cpf: "",
    observacao_alvo: "",
    endereco: "",
    bairro: "",
    cidade: "",
    latitude: "",
    longitude: "",
    observacao_residencia: "",
  });

  const [fotoAlvo, setFotoAlvo] = useState(null);
  const [fotoResidencia, setFotoResidencia] = useState(null);
  const [operacoes, setOperacoes] = useState([]);
  const [alvos, setAlvos] = useState([]);

  const [editandoId, setEditandoId] = useState(null);

  const navigate = useNavigate();

  // Carrega operações e alvos
  useEffect(() => {
    async function carregarDados() {

      const { data: ops } = await supabase
        .from("operacoes")
        .select("id, nome_operacao");

      if (ops) setOperacoes(ops);

      const { data: alvosData } = await supabase
        .from("alvos")
        .select("*");

      if (alvosData) setAlvos(alvosData);
    }
    carregarDados();
  }, []);

  // Atualiza campos
  const handleChange = (e) => {
    const { name, value } = e.target;
    let newValue = value;

    // Máscara CPF
    if (name === "cpf") {
      const apenasNumeros = value.replace(/\D/g, "").slice(0, 11);
      let masked = "";
      for (let i = 0; i < apenasNumeros.length; i++) {
        masked += apenasNumeros[i];
        if (i === 2 || i === 5) masked += ".";
        if (i === 8) masked += "-";
      }
      newValue = masked;
    }

    setForm({ ...form, [name]: newValue });
  };

  const validarCPF = (cpf) =>
    /^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(cpf);

  // Upload de imagem
  const uploadImagem = async (bucket, file) => {
    if (!file) return null;

    const fileName = `${Date.now()}-${file.name}`;
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file);

    if (error) {
      alert("Erro ao enviar imagem");
      return null;
    }

    const { data: publicUrl } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicUrl.publicUrl;
  };

  // Carregar informações no formulário para editar
  const handleEdit = (alvo) => {
    setEditandoId(alvo.id);

    setForm({
      operacao_id: alvo.operacao_id || "",
      numero_alvo: alvo.numero_alvo || "",
      nome: alvo.nome || "",
      cpf: alvo.cpf || "",
      observacao_alvo: alvo.observacao_alvo || "",
      endereco: alvo.endereco || "",
      bairro: alvo.bairro || "",
      cidade: alvo.cidade || "",
      latitude: alvo.latitude || "",
      longitude: alvo.longitude || "",
      observacao_residencia: alvo.observacao_residencia || "",
    });

    setFotoAlvo(null);
    setFotoResidencia(null);

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Cadastrar ou Atualizar
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.operacao_id || !form.numero_alvo || !form.nome) {
      return alert("Preencha os campos obrigatórios!");
    }

    if (form.cpf && !validarCPF(form.cpf)) {
      return alert("CPF inválido");
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return alert("Usuário não autenticado");

    const qrUrl = `https://chart.googleapis.com/chart?cht=qr&chs=300x300&chl=${form.latitude},${form.longitude}`;

    const fotoAlvoUrl = await uploadImagem("imagens-alvo", fotoAlvo);
    const fotoResidenciaUrl = await uploadImagem("imagens-residencia", fotoResidencia);

    // EDITAR
    if (editandoId) {
      const updateData = {
        ...form,
        qrcode_url: qrUrl,
      };

      if (fotoAlvoUrl) updateData.foto_alvo_url = fotoAlvoUrl;
      if (fotoResidenciaUrl) updateData.foto_residencia_url = fotoResidenciaUrl;

      const { error } = await supabase
        .from("alvos")
        .update(updateData)
        .eq("id", editandoId);

      if (error) return alert("Erro ao atualizar alvo");

      alert("Alvo atualizado!");
      setEditandoId(null);
    }

    // CADASTRAR NOVO
    else {
      const { data, error } = await supabase.from("alvos").insert([
        {
          ...form,
          qrcode_url: qrUrl,
          foto_alvo_url: fotoAlvoUrl,
          foto_residencia_url: fotoResidenciaUrl,
          user_id: user.id,
        },
      ]);

      if (error) return alert("Erro ao cadastrar alvo");

      alert("Alvo cadastrado!");
      setAlvos([...alvos, data[0]]);
    }

    // Reset
    setForm({
      operacao_id: "",
      numero_alvo: "",
      nome: "",
      cpf: "",
      observacao_alvo: "",
      endereco: "",
      bairro: "",
      cidade: "",
      latitude: "",
      longitude: "",
      observacao_residencia: "",
    });

    setFotoAlvo(null);
    setFotoResidencia(null);
  };

  // Excluir alvo
  const handleDelete = async (id) => {
    if (!confirm("Excluir este alvo?")) return;

    const { error } = await supabase.from("alvos").delete().eq("id", id);

    if (error) return alert("Erro ao excluir!");

    setAlvos(alvos.filter(a => a.id !== id));
  };

  return (
    <div className="p-6 max-w-3xl mx-auto bg-white rounded-xl shadow-md mt-10">
      <button
        onClick={() => navigate("/home")}
        className="mb-4 bg-gray-300 hover:bg-gray-400 text-gray-800 font-semibold py-2 px-4 rounded"
      >
        ← Voltar
      </button>

      <h2 className="text-2xl font-bold mb-6">
        {editandoId ? "Editar Alvo" : "Cadastrar Alvo"}
      </h2>

      {/* FORMULÁRIO */}
      <form onSubmit={handleSubmit} className="space-y-4">

        <div>
          <label className="block font-medium">Operação</label>
          <select
            name="operacao_id"
            value={form.operacao_id}
            onChange={handleChange}
            className="border p-2 w-full rounded"
            required
          >
            <option value="">Selecione</option>
            {operacoes.map((op) => (
              <option key={op.id} value={op.id}>{op.nome_operacao}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-medium">Número do Alvo</label>
          <input
            name="numero_alvo"
            value={form.numero_alvo}
            onChange={handleChange}
            className="border p-2 w-full rounded"
            required
          />
        </div>

        <div>
          <label className="block font-medium">Nome</label>
          <input
            name="nome"
            value={form.nome}
            onChange={handleChange}
            className="border p-2 w-full rounded"
            required
          />
        </div>

        <div>
          <label className="block font-medium">CPF</label>
          <input
            name="cpf"
            value={form.cpf}
            onChange={handleChange}
            className="border p-2 w-full rounded"
            maxLength={14}
          />
        </div>

        <div>
          <label className="block font-medium">Observação do Alvo</label>
          <textarea
            name="observacao_alvo"
            value={form.observacao_alvo}
            onChange={handleChange}
            className="border p-2 w-full rounded"
          />
        </div>

        <div>
          <label className="block font-medium">Foto do Alvo</label>
          <input type="file" onChange={(e) => setFotoAlvo(e.target.files[0])} />
        </div>

        <div>
          <label className="block font-medium">Endereço</label>
          <input
            name="endereco"
            value={form.endereco}
            onChange={handleChange}
            className="border p-2 w-full rounded"
          />
        </div>

        <div>
          <label className="block font-medium">Bairro</label>
          <input
            name="bairro"
            value={form.bairro}
            onChange={handleChange}
            className="border p-2 w-full rounded"
          />
        </div>

        <div>
          <label className="block font-medium">Cidade</label>
          <input
            name="cidade"
            value={form.cidade}
            onChange={handleChange}
            className="border p-2 w-full rounded"
          />
        </div>

        <div>
          <label className="block font-medium">Latitude</label>
          <input
            name="latitude"
            value={form.latitude}
            onChange={handleChange}
            className="border p-2 w-full rounded"
          />
        </div>

        <div>
          <label className="block font-medium">Longitude</label>
          <input
            name="longitude"
            value={form.longitude}
            onChange={handleChange}
            className="border p-2 w-full rounded"
          />
        </div>

        <div>
          <label className="block font-medium">Observação da Residência</label>
          <textarea
            name="observacao_residencia"
            value={form.observacao_residencia}
            onChange={handleChange}
            className="border p-2 w-full rounded"
          />
        </div>

        <div>
          <label className="block font-medium">Foto da Residência</label>
          <input type="file" onChange={(e) => setFotoResidencia(e.target.files[0])} />
        </div>

        <button
          type="submit"
          className={`${
            editandoId ? "bg-blue-600 hover:bg-blue-700" : "bg-green-600 hover:bg-green-700"
          } text-white px-4 py-2 rounded`}
        >
          {editandoId ? "Salvar Alterações" : "Cadastrar"}
        </button>
      </form>

      {/* LISTA DE ALVOS */}
      <h3 className="text-xl font-bold mt-8">Alvos Cadastrados</h3>

      <ul className="space-y-2 mt-2">
        {alvos.map((a) => (
          <li key={a.id} className="border p-3 rounded flex justify-between items-center">
            <span>{a.nome} — {a.cpf}</span>

            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(a)}
                className="bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
              >
                Editar
              </button>

              <button
                onClick={() => handleDelete(a.id)}
                className="bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700"
              >
                Excluir
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
