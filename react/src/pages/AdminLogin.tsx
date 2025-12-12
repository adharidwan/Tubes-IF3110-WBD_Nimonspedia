import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../api/adminApi";

const TOKEN_KEY = "admin_token";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("admin@nimonspedia.com");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const existing = localStorage.getItem(TOKEN_KEY);
    if (!existing) return;

    adminApi
      .me(existing)
      .then(() => navigate("/admin", { replace: true }))
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("admin_profile");
      });
  }, [navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await adminApi.login(email.trim(), password);
      if (res.success && res.token) {
        localStorage.setItem(TOKEN_KEY, res.token);
        if (res.user) {
          localStorage.setItem("admin_profile", JSON.stringify(res.user));
        }
        navigate("/admin");
        return;
      }
      setError(res.message || "Login gagal. Periksa kembali kredensial Anda.");
    } catch (err: any) {
      const msg = err?.message || "";
      if (msg.toLowerCase().includes("fetch") || msg.includes("502")) {
        setError("Server admin tidak dapat dijangkau (502). Pastikan Node service berjalan dan proxy ke /api/admin aktif.");
      } else {
        setError(msg || "Login gagal. Coba lagi.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2">
            <img src="/image/logo.png" alt="Nimonspedia" className="h-12" />
            <div>
              <p className="text-sm text-gray-500 uppercase tracking-[0.2em]">Admin</p>
              <h1 className="text-2xl font-bold text-gray-800">Nimonspedia Dashboard</h1>
            </div>
          </div>
          <p className="text-sm text-gray-500">Silakan login menggunakan akun admin</p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="admin@nimonspedia.com"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg py-2.5 transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <p className="text-xs text-center text-gray-400">
          Token akan kedaluwarsa otomatis setelah 1 jam. Simpan kredensial Anda dengan aman.
        </p>
      </div>
    </div>
  );
}

