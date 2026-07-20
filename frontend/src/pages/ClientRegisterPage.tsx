import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { registerClient } from "../api/publicApi";
import { useClientAuthStore } from "../store/clientAuthStore";

export default function ClientRegisterPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const setTokens = useClientAuthStore((s) => s.setTokens);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    setError("");
    setLoading(true);
    try {
      const { accessToken, refreshToken } = await registerClient(slug, {
        name,
        phone,
        email,
        password,
      });
      setTokens(accessToken, refreshToken);
      navigate(`/tienda/${slug}/catalogo`);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "No se pudo crear la cuenta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-white px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <h1 className="text-[13px] font-medium uppercase tracking-[0.15em] text-neutral-900">
          Crear cuenta
        </h1>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 px-3 py-2">{error}</p>
        )}

        <input
          required
          placeholder="Nombre o negocio"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
        />
        <input
          required
          placeholder="Teléfono"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
        />
        <input
          required
          type="email"
          placeholder="Correo"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
        />
        <input
          required
          type="password"
          placeholder="Contraseña"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-neutral-300 px-3 py-2.5 text-sm"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-neutral-900 text-white py-3 text-[13px] uppercase tracking-[0.1em] font-medium disabled:opacity-50"
        >
          {loading ? "Creando..." : "Crear cuenta"}
        </button>

        <p className="text-xs text-neutral-500 text-center">
          ¿Ya tienes cuenta?{" "}
          <Link
            to={`/tienda/${slug}/cuenta/login`}
            className="underline text-neutral-900"
          >
            Inicia sesión
          </Link>
        </p>
      </form>
    </div>
  );
}
