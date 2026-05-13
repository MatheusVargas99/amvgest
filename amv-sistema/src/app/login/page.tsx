"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/Logo";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");

  const submeter = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");
    setCarregando(true);
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
        if (error) throw error;
        router.push("/dashboard");
        router.refresh();
      } else {
        const { error } = await supabase.auth.signUp({ email, password: senha });
        if (error) throw error;
        setErro("Cadastro criado. Verifique seu e-mail (se habilitado) e faça login.");
        setModo("entrar");
      }
    } catch (e: any) {
      setErro(e.message ?? "Falha na autenticação");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-amv-black">
      <div className="hidden lg:flex flex-1 items-center justify-center bg-gradient-to-br from-amv-black via-amv-dark to-amv-gray relative overflow-hidden">
        <div className="absolute inset-0 opacity-10" style={{ backgroundImage: "radial-gradient(circle at 30% 30%, #F5B82E 0%, transparent 50%)" }} />
        <div className="relative z-10 text-center">
          <Logo size={120} />
          <h2 className="text-white text-4xl font-extrabold mt-8">Sistema de Gestão</h2>
          <p className="text-amv-muted mt-2">Projetos · Protocolos · Financeiro · Orçamentos</p>
        </div>
      </div>

      <div className="w-full lg:w-[480px] flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-sm">
          <div className="lg:hidden mb-8 flex justify-center"><Logo color="#0A0A0A" /></div>
          <h1 className="text-2xl font-extrabold mb-1">
            {modo === "entrar" ? "Entrar" : "Criar conta"}
          </h1>
          <p className="text-sm text-gray-500 mb-6">Acesse o sistema AMV Engenharia</p>

          <form onSubmit={submeter} className="space-y-4">
            <div>
              <label className="label">E-mail</label>
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@amvengenharia.com" />
            </div>
            <div>
              <label className="label">Senha</label>
              <input className="input" type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••••" />
            </div>
            {erro && <div className="text-sm p-3 rounded-lg bg-red-50 text-red-700 border border-red-200">{erro}</div>}
            <button disabled={carregando} className="btn-primary w-full">
              {carregando ? "Aguarde..." : modo === "entrar" ? "Entrar" : "Cadastrar"}
            </button>
          </form>

          <button
            onClick={() => setModo(modo === "entrar" ? "cadastrar" : "entrar")}
            className="mt-4 text-sm text-gray-500 hover:text-amv-yellow-dark w-full"
          >
            {modo === "entrar" ? "Não tem conta? Criar agora" : "Já tem conta? Entrar"}
          </button>
        </div>
      </div>
    </div>
  );
}
