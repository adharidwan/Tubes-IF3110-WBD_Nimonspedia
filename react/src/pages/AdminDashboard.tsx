import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../api/adminApi";
import type { AdminProfile, AdminUser, FeatureFlag, FeatureKey, FlagBundle } from "../types/admin";
import { reviewApi } from "../api/reviewApi";
import type { Review } from "../types/review";

const TOKEN_KEY = "admin_token";
const FEATURE_KEYS: FeatureKey[] = ["checkout_enabled", "chat_enabled", "auction_enabled"];
const FEATURE_LABELS: Record<FeatureKey, string> = {
  checkout_enabled: "Checkout",
  chat_enabled: "Chat",
  auction_enabled: "Auction",
};

function buildEmptyFlags(): Record<FeatureKey, FeatureFlag> {
  return {
    checkout_enabled: { is_enabled: true, reason: null, source: "default" },
    chat_enabled: { is_enabled: true, reason: null, source: "default" },
    auction_enabled: { is_enabled: true, reason: null, source: "default" },
  };
}

function computeEffective(userFlags: Record<FeatureKey, FeatureFlag>, globalFlags: Record<FeatureKey, FeatureFlag>) {
  const result: Record<FeatureKey, FeatureFlag> = {} as Record<FeatureKey, FeatureFlag>;

  FEATURE_KEYS.forEach((key) => {
    const userFlag = userFlags[key] || { is_enabled: true, reason: null };
    const globalFlag = globalFlags[key] || { is_enabled: true, reason: null };

    // Global flag is the highest priority - if disabled, feature is disabled regardless of user flag
    if (!globalFlag.is_enabled) {
      result[key] = {
        is_enabled: false,
        reason: globalFlag.reason || null,
        source: "global",
      };
      return;
    }

    // Only check user flag if global flag is enabled
    if (!userFlag.is_enabled) {
      result[key] = {
        is_enabled: false,
        reason: userFlag.reason || null,
        source: "user",
      };
      return;
    }

    // Both global and user flags are enabled
    result[key] = {
      is_enabled: true,
      reason: null,
      source: "default",
    };
  });

  return result;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [token] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [connectionError, setConnectionError] = useState("");

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [listLoading, setListLoading] = useState(false);

  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const [globalFlags, setGlobalFlags] = useState<Record<FeatureKey, FeatureFlag>>(buildEmptyFlags);
  const [globalLoading, setGlobalLoading] = useState(false);
  const [confirmGlobal, setConfirmGlobal] = useState(false);

  const [flagModalOpen, setFlagModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [userFlags, setUserFlags] = useState<FlagBundle | null>(null);
  const [flagLoading, setFlagLoading] = useState(false);
  const [flagError, setFlagError] = useState("");

  // Reviews moderation (embedded)
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsTotalPages, setReviewsTotalPages] = useState(1);
  const [reviewsSearch, setReviewsSearch] = useState("");
  const [replyText, setReplyText] = useState("");
  const [replyingId, setReplyingId] = useState<number | null>(null);
  const [hideModal, setHideModal] = useState<{ open: boolean; reviewId: number | null; reason: string }>({
    open: false,
    reviewId: null,
    reason: "",
  });

  const isAuthError = (err: any) => {
    const msg = (err?.message || "").toLowerCase();
    return msg.includes("token") || msg.includes("admin access");
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!token) {
      navigate("/admin/login");
      return;
    }

    adminApi
      .me(token)
      .then((res) => {
        setAdmin(res.data);
        localStorage.setItem("admin_profile", JSON.stringify(res.data));
        setProfileLoading(false);
        fetchGlobalFlags(token);
      })
      .catch((err) => {
        console.error("Admin auth error:", err);
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem("admin_profile");
        navigate("/admin/login");
      });
  }, [token, navigate]);

  useEffect(() => {
    if (!token) return;
    fetchUsers(token);
  }, [token, debouncedSearch, roleFilter, page, pageSize]);

  // Fetch reviews for moderation
  useEffect(() => {
    if (!token) return;
    loadReviews();
  }, [token, reviewsPage, reviewsSearch]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchUsers = async (jwt: string) => {
    try {
      setListLoading(true);
      setConnectionError("");
      const res = await adminApi.listUsers({
        token: jwt,
        search: debouncedSearch,
        role: roleFilter,
        page,
        pageSize,
      });
      setUsers(res.users || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err: any) {
      if (isAuthError(err)) {
        handleLogout();
        return;
      }
      setConnectionError(err.message || "Gagal memuat data");
    } finally {
      setListLoading(false);
    }
  };

  const fetchGlobalFlags = async (jwt: string) => {
    try {
      setGlobalLoading(true);
      const res = await adminApi.getGlobalFlags(jwt);
      setGlobalFlags(res.data.global_flags || buildEmptyFlags());
    } catch (err: any) {
      console.error("Load global flags error:", err);
      if (isAuthError(err)) {
        handleLogout();
        return;
      }
      setToast({ message: err.message || "Gagal memuat global flags", type: "error" });
    } finally {
      setGlobalLoading(false);
    }
  };

  const loadReviews = async () => {
    setReviewsLoading(true);
    try {
      const res = await reviewApi.getReviews(reviewsPage, 10, reviewsSearch);
      if (res.success) {
        setReviews(res.data);
        setReviewsTotalPages(res.pagination.totalPages);
      }
    } catch (err) {
      console.error("Failed to load reviews", err);
    } finally {
      setReviewsLoading(false);
    }
  };

  const handleReply = async (id: number) => {
    if (!replyText.trim()) return;
    await reviewApi.replyReview(id, replyText);
    setReplyingId(null);
    setReplyText("");
    loadReviews();
  };

  const toggleHide = async (id: number, currentStatus: boolean) => {
    if (!currentStatus) {
      setHideModal({ open: true, reviewId: id, reason: "" });
      return;
    }
    await reviewApi.toggleHide(id, !currentStatus);
    loadReviews();
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem("admin_profile");
    navigate("/admin/login");
  };

  const openFlagModal = async (user: AdminUser) => {
    if (!token) return;
    setSelectedUser(user);
    setFlagModalOpen(true);
    setFlagLoading(true);
    setFlagError("");
    try {
      const res = await adminApi.getUserFlags(user.user_id, token);
      setUserFlags(res.data);
    } catch (err: any) {
      if (isAuthError(err)) {
        handleLogout();
        return;
      }
      setFlagError(err.message || "Gagal memuat flags user");
    } finally {
      setFlagLoading(false);
    }
  };

  const updateUserFlagState = (key: FeatureKey, isEnabled: boolean, reason?: string) => {
    setUserFlags((prev) => {
      if (!prev) return prev;
      const updatedUserFlags = {
        ...prev.user_flags,
        [key]: {
          ...prev.user_flags[key],
          is_enabled: isEnabled,
          reason: isEnabled ? "" : reason ?? prev.user_flags[key]?.reason ?? "",
        },
      };
      const effective = computeEffective(updatedUserFlags, prev.global_flags);
      return { ...prev, user_flags: updatedUserFlags, effective_flags: effective };
    });
  };

  const updateGlobalFlagState = (key: FeatureKey, isEnabled: boolean, reason?: string) => {
    setGlobalFlags((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        is_enabled: isEnabled,
        // Clear reason when enabling, keep or set reason when disabling
        reason: isEnabled ? null : (reason ?? prev[key]?.reason ?? ""),
      },
    }));

    if (userFlags) {
      const newGlobal = {
        ...userFlags.global_flags,
        [key]: {
          ...userFlags.global_flags[key],
          is_enabled: isEnabled,
          reason: isEnabled ? null : (reason ?? userFlags.global_flags[key]?.reason ?? ""),
        },
      };
      const effective = computeEffective(userFlags.user_flags, newGlobal);
      setUserFlags({ ...userFlags, global_flags: newGlobal, effective_flags: effective });
    }
  };

  const handleSaveUserFlags = async () => {
    if (!token || !selectedUser || !userFlags) return;

    const payload: Record<FeatureKey, { is_enabled: boolean; reason: string | null }> = {} as any;
    for (const key of FEATURE_KEYS) {
      const flag = userFlags.user_flags[key];
      if (!flag.is_enabled) {
        const r = (flag.reason || "").trim();
        if (r.length < 10) {
          setFlagError(`Alasan untuk mematikan ${FEATURE_LABELS[key]} minimal 10 karakter`);
          return;
        }
        payload[key] = { is_enabled: false, reason: r };
      } else {
        payload[key] = { is_enabled: true, reason: null };
      }
    }

    try {
      setFlagLoading(true);
      const res = await adminApi.updateUserFlags(selectedUser.user_id, payload, token);
      setUserFlags(res.data);
      setToast({ message: "Feature flags tersimpan", type: "success" });
    } catch (err: any) {
      if (isAuthError(err)) {
        handleLogout();
        return;
      }
      setFlagError(err.message || "Gagal menyimpan flags");
    } finally {
      setFlagLoading(false);
    }
  };

  const handleSaveGlobalFlags = async () => {
    setConfirmGlobal(true);
  };

  const confirmSaveGlobal = async () => {
    if (!token) return;
    const payload: Record<FeatureKey, { is_enabled: boolean; reason: string | null }> = {} as any;
    for (const key of FEATURE_KEYS) {
      const flag = globalFlags[key];
      if (!flag.is_enabled) {
        const r = (flag.reason || "").trim();
        if (r.length < 20) {
          setToast({ message: `Alasan untuk mematikan ${FEATURE_LABELS[key]} minimal 20 karakter`, type: "error" });
          setConfirmGlobal(false);
          return;
        }
        payload[key] = { is_enabled: false, reason: r };
      } else {
        payload[key] = { is_enabled: true, reason: null };
      }
    }

    try {
      setGlobalLoading(true);
      const res = await adminApi.updateGlobalFlags(payload, token);
      setGlobalFlags(res.data.global_flags);
      if (userFlags) {
        const effective = computeEffective(userFlags.user_flags, res.data.global_flags);
        setUserFlags({ ...userFlags, global_flags: res.data.global_flags, effective_flags: effective });
      }
      setToast({ message: "Global flags diperbarui", type: "success" });
    } catch (err: any) {
      if (isAuthError(err)) {
        handleLogout();
        return;
      }
      setToast({ message: err.message || "Gagal menyimpan global flags", type: "error" });
    } finally {
      setConfirmGlobal(false);
      setGlobalLoading(false);
    }
  };

  const effectiveStatuses = useMemo(() => {
    return FEATURE_KEYS.map((key) => ({
      key,
      label: FEATURE_LABELS[key],
      is_enabled: globalFlags[key]?.is_enabled ?? true,
      reason: globalFlags[key]?.reason,
    }));
  }, [globalFlags]);

  const globalDisabledKeys = useMemo(() => {
    return FEATURE_KEYS.filter((key) => (globalFlags[key]?.is_enabled ?? true) === false);
  }, [globalFlags]);

  const globalDisabledLabels = useMemo(() => globalDisabledKeys.map((k) => FEATURE_LABELS[k]), [globalDisabledKeys]);

  const renderStatusBadge = (flag: FeatureFlag | undefined) => {
    if (!flag) return null;
    const enabled = flag.is_enabled ?? true;
    return (
      <span
        className={`px-2 py-1 text-xs rounded-full font-medium ${
          enabled ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
        }`}>
        {enabled ? "Aktif" : "Nonaktif"}
      </span>
    );
  };

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <p className="text-gray-500">Memuat admin dashboard...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500">Admin Dashboard</p>
            <h1 className="text-xl font-semibold text-gray-800">{admin?.email}</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium text-gray-700">{admin?.name || "Administrator"}</span>
              <span className="text-xs text-blue-600 font-semibold">JWT Active</span>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors text-sm font-medium">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1 space-y-2">
              <h2 className="text-lg font-semibold text-gray-800">Global Feature Flags</h2>
              <p className="text-sm text-gray-500">
                Perubahan berlaku ke seluruh pengguna. Matikan dengan hati-hati dan berikan alasan minimal 20 karakter.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleSaveGlobalFlags}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60"
                disabled={globalLoading}>
                {globalLoading ? "Menyimpan..." : "Simpan Global Flags"}
              </button>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <strong>Warning:</strong> Mematikan flag global akan memblokir fitur untuk semua user. Pastikan alasan jelas.
          </div>

          <div className="mt-4 grid md:grid-cols-3 gap-4">
            {FEATURE_KEYS.map((key) => {
              const flag = globalFlags[key];
              return (
                <div key={key} className="border rounded-lg p-4 bg-gray-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-gray-800">{FEATURE_LABELS[key]}</p>
                      <p className="text-xs text-gray-500">Global {FEATURE_LABELS[key]}</p>
                    </div>
                    <label className="inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={flag?.is_enabled ?? true}
                        onChange={(e) => updateGlobalFlagState(key, e.target.checked)}
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:bg-blue-600 relative">
                        <div className="absolute top-[2px] left-[2px] w-5 h-5 bg-white rounded-full transition-all peer-checked:translate-x-5 shadow" />
                      </div>
                    </label>
                  </div>
                  {!flag?.is_enabled && (
                    <div className="space-y-1">
                      <label className="text-xs text-gray-600 font-medium">Alasan (min 20 karakter) *</label>
                      <textarea
                        value={flag.reason || ""}
                        onChange={(e) => updateGlobalFlagState(key, false, e.target.value)}
                        className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        rows={2}
                        placeholder="Tuliskan alasan penonaktifan (minimal 20 karakter)"
                        required
                      />
                      {(flag.reason || "").trim().length > 0 && (flag.reason || "").trim().length < 20 && (
                        <p className="text-xs text-red-600">Alasan minimal 20 karakter</p>
                      )}
                    </div>
                  )}
                  {flag?.is_enabled && flag.reason && (
                    <div className="p-2 bg-gray-100 border border-gray-200 rounded text-xs text-gray-600">
                      <strong>Alasan sebelumnya:</strong> {flag.reason}
                    </div>
                  )}
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Status</span>
                    {renderStatusBadge(flag)}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">User Management</h2>
              <p className="text-sm text-gray-500">Search, filter role, dan kelola feature flags per user.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Cari nama atau email..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 pr-3 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <span className="absolute left-3 top-2.5 text-gray-400">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="18"
                    height="18"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24">
                    <circle cx="11" cy="11" r="8"></circle>
                    <path d="m21 21-4.35-4.35"></path>
                  </svg>
                </span>
              </div>
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setPage(1);
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Semua Role</option>
                <option value="BUYER">Buyer</option>
                <option value="SELLER">Seller</option>
              </select>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value={10}>10 / halaman</option>
                <option value={20}>20 / halaman</option>
                <option value={30}>30 / halaman</option>
              </select>
            </div>
          </div>

          {connectionError && (
            <div className="rounded-lg border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-sm mb-3">
              {connectionError}
            </div>
          )}

          {listLoading ? (
            <div className="py-10 text-center text-gray-500">Memuat pengguna...</div>
          ) : users.length === 0 ? (
            <div className="py-10 text-center text-gray-500">Belum ada pengguna yang cocok.</div>
          ) : (
            <div className="overflow-x-auto">
              {globalDisabledKeys.length > 0 && (
                <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                  <strong>Global override aktif:</strong> {globalDisabledLabels.join(", ")} dinonaktifkan untuk{" "}
                  <strong>SEMUA</strong> user (termasuk yang user-flag-nya aktif).
                </div>
              )}
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-left text-gray-600">
                    <th className="px-4 py-3 font-semibold">ID</th>
                    <th className="px-4 py-3 font-semibold">Nama</th>
                    <th className="px-4 py-3 font-semibold">Email</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Balance</th>
                    <th className="px-4 py-3 font-semibold">Tanggal Daftar</th>
                    <th className="px-4 py-3 font-semibold">Flags</th>
                    <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {users.map((user) => (
                    <tr key={user.user_id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-gray-700 font-medium">#{user.user_id}</td>
                      <td className="px-4 py-3 text-gray-800">{user.name}</td>
                      <td className="px-4 py-3 text-gray-600">{user.email}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 text-xs rounded-full bg-blue-50 text-blue-700 font-semibold">{user.role}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-700">Rp {user.balance?.toLocaleString("id-ID")}</td>
                      <td className="px-4 py-3 text-gray-500">{new Date(user.created_at).toLocaleDateString("id-ID")}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1 items-center">
                          {globalDisabledKeys.length > 0 && (
                            <span
                              className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-700 font-semibold"
                              title={`Global dinonaktifkan: ${globalDisabledLabels.join(", ")}`}>
                              Global: {globalDisabledKeys.length} off
                            </span>
                          )}
                          {user.disabled_flags && user.disabled_flags > 0 && (
                            <span
                              className="px-2 py-1 text-xs rounded-full bg-amber-100 text-amber-700 font-semibold"
                              title="User-specific flags yang dimatikan">
                              User: {user.disabled_flags} off
                            </span>
                          )}
                          {globalDisabledKeys.length === 0 && (!user.disabled_flags || user.disabled_flags === 0) && (
                            <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-700 font-semibold">Semua aktif</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => openFlagModal(user)}
                          className="text-sm bg-white border border-gray-300 px-3 py-2 rounded-lg hover:border-blue-500 hover:text-blue-600 transition-colors font-medium">
                          Kelola Flags
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 mt-4 text-sm text-gray-600">
            <div>
              Menampilkan {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, total)} dari {total} user
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1 border rounded-md bg-white disabled:opacity-50 disabled:cursor-not-allowed">
                Prev
              </button>
              <span className="px-3">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 border rounded-md bg-white disabled:opacity-50 disabled:cursor-not-allowed">
                Next
              </button>
            </div>
          </div>
        </section>

        {/* Moderasi Ulasan (embedded) */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">Moderasi Ulasan</h2>
              <p className="text-sm text-gray-500">Kelola hide/unhide dan balasan admin di satu tempat.</p>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Cari ulasan..."
                value={reviewsSearch}
                onChange={(e) => {
                  setReviewsSearch(e.target.value);
                  setReviewsPage(1);
                }}
                className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
              />
            </div>
          </div>

          {reviewsLoading ? (
            <div className="text-center text-gray-500 py-6">Memuat ulasan...</div>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div
                  key={r.review_id}
                  className={`border border-gray-200 rounded-xl bg-white shadow-sm hover:shadow-md transition-shadow p-5 ${
                    r.is_hidden ? "bg-red-50 border-red-200" : ""
                  }`}>
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-2">
                    <div>
                      <p className="text-xs text-gray-500">Produk</p>
                      <h3 className="font-semibold text-gray-900 leading-snug">{r.product_name}</h3>
                      <p className="text-[12px] text-gray-500">{r.store_name}</p>
                      <p className="text-[13px] text-gray-500 mt-1">
                        Oleh {r.buyer_name || "Pembeli"} • {new Date(r.created_at).toLocaleDateString("id-ID")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-sm font-semibold">{r.rating} ★</span>
                      {r.is_hidden && <span className="px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-semibold">Hidden</span>}
                    </div>
                  </div>

                  <p className="text-gray-700 leading-relaxed mb-3">{r.content}</p>

                  {r.photos && r.photos.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {r.photos.map((p, idx) => (
                        <img key={idx} src={p} alt="Review" className="w-16 h-16 object-cover rounded border" />
                      ))}
                    </div>
                  )}

                  {r.seller_reply && (
                    <div className="bg-gray-50 border border-gray-200 p-3 rounded-lg text-sm mb-3">
                      <strong className="text-gray-700 block mb-1">Balasan Toko ({r.store_name || "Toko"}):</strong>
                      <p className="text-gray-700">{r.seller_reply}</p>
                    </div>
                  )}

                  {r.admin_reply && (
                    <div className="bg-blue-50 border border-blue-100 p-3 rounded-lg text-sm mb-3">
                      <strong className="text-blue-700 block mb-1">Balasan Admin untuk {r.store_name || "Toko"}:</strong>
                      <p className="text-gray-700">{r.admin_reply}</p>
                    </div>
                  )}

                  {replyingId === r.review_id && (
                    <div className="mt-2 space-y-2">
                      <textarea
                        className="w-full border border-gray-300 p-2 rounded-md text-sm"
                        rows={2}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Tulis balasan admin untuk ${r.store_name || "toko"}...`}
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleReply(r.review_id)}
                          className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 shadow-sm">
                          Kirim balasan
                        </button>
                        <button
                          onClick={() => setReplyingId(null)}
                          className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50">
                          Batal
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    <button
                      onClick={() => toggleHide(r.review_id, r.is_hidden)}
                      className={`text-xs px-3 py-1 rounded border ${
                        r.is_hidden
                          ? "border-green-500 text-green-600 hover:bg-green-50"
                          : "border-red-500 text-red-600 hover:bg-red-50"
                      }`}>
                      {r.is_hidden ? "Tampilkan" : "Sembunyikan"}
                    </button>
                    {!r.admin_reply && (
                      <button
                        onClick={() => setReplyingId(r.review_id)}
                        className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 shadow-sm">
                        Reply Admin
                      </button>
                    )}
                    <span className="text-[11px] px-2 py-1 rounded-full bg-gray-100 text-gray-600">
                      {r.store_name || "Toko"}
                    </span>
                  </div>
                </div>
              ))}

              {reviews.length === 0 && (
                <div className="bg-white border border-gray-200 rounded-xl p-6 text-center text-gray-500">Tidak ada data.</div>
              )}
            </div>
          )}

          <div className="mt-2 flex justify-center gap-2 items-center">
            <button
              disabled={reviewsPage === 1}
              onClick={() => setReviewsPage((p) => p - 1)}
              className="px-3 py-1 border rounded disabled:opacity-50 bg-white hover:bg-gray-50">
              Prev
            </button>
            <span className="px-2 py-1 text-sm text-gray-700">
              Page {reviewsPage} of {reviewsTotalPages}
            </span>
            <button
              disabled={reviewsPage === reviewsTotalPages}
              onClick={() => setReviewsPage((p) => p + 1)}
              className="px-3 py-1 border rounded disabled:opacity-50 bg-white hover:bg-gray-50">
              Next
            </button>
          </div>
        </section>
      </main>

      {hideModal.open && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-7 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Moderasi Ulasan</p>
                <h3 className="text-lg font-semibold text-gray-800">Sembunyikan Review</h3>
              </div>
              <button className="text-gray-400 hover:text-gray-600" onClick={() => setHideModal({ open: false, reviewId: null, reason: "" })}>
                ✕
              </button>
            </div>
            <div className="space-y-3">
              <label className="text-sm font-medium text-gray-700">Alasan (wajib)</label>
              <textarea
                value={hideModal.reason}
                onChange={(e) => setHideModal((prev) => ({ ...prev, reason: e.target.value }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows={4}
                placeholder="Tuliskan alasan kenapa review disembunyikan"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button
                onClick={() => setHideModal({ open: false, reviewId: null, reason: "" })}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">
                Batal
              </button>
              <button
                onClick={async () => {
                  if (!hideModal.reviewId || !hideModal.reason.trim()) return;
                  await reviewApi.toggleHide(hideModal.reviewId, true, hideModal.reason.trim());
                  setHideModal({ open: false, reviewId: null, reason: "" });
                  loadReviews();
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 disabled:opacity-60"
                disabled={!hideModal.reason.trim()}>
                Sembunyikan
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 right-4">
          <div
            className={`px-4 py-3 rounded-lg shadow-lg text-sm text-white ${
              toast.type === "success" ? "bg-green-600" : "bg-red-600"
            }`}>
            {toast.message}
          </div>
        </div>
      )}

      {flagModalOpen && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div>
                <p className="text-sm text-gray-500">Kelola Flags</p>
                <h3 className="text-lg font-semibold text-gray-800">{selectedUser?.name}</h3>
                <p className="text-xs text-gray-500">{selectedUser?.email}</p>
              </div>
              <button onClick={() => setFlagModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              {flagError && (
                <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{flagError}</div>
              )}

              {flagLoading || !userFlags ? (
                <div className="text-center text-gray-500 py-6">Memuat flags...</div>
              ) : (
                <>
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800 font-medium mb-1">Prioritas Feature Flags</p>
                    <p className="text-xs text-blue-700">
                      <strong>Global flag</strong> memiliki prioritas tertinggi. Jika global flag dinonaktifkan, fitur akan dinonaktifkan untuk semua user, 
                      terlepas dari pengaturan user flag. User flag hanya berlaku jika global flag aktif.
                    </p>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    {FEATURE_KEYS.map((key) => {
                      const userFlag = userFlags.user_flags[key];
                      const globalFlag = userFlags.global_flags[key];
                      const effective = userFlags.effective_flags[key];
                      const isGlobalDisabled = !globalFlag.is_enabled;
                      const isUserDisabled = !userFlag.is_enabled;
                      
                      return (
                        <div key={key} className={`border rounded-lg p-4 space-y-3 ${isGlobalDisabled ? 'bg-red-50 border-red-200' : 'bg-gray-50'}`}>
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <p className="font-semibold text-gray-800">{FEATURE_LABELS[key]}</p>
                              <div className="mt-1 space-y-0.5">
                                <p className="text-xs text-gray-500">
                                  Global: <span className={isGlobalDisabled ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                                    {isGlobalDisabled ? 'Nonaktif' : 'Aktif'}
                                  </span>
                                </p>
                                <p className="text-xs text-gray-500">
                                  User: <span className={isUserDisabled ? 'text-red-600 font-semibold' : 'text-green-600 font-semibold'}>
                                    {isUserDisabled ? 'Nonaktif' : 'Aktif'}
                                  </span>
                                </p>
                                <p className="text-xs font-medium text-gray-700">
                                  Effective: <span className={effective.is_enabled ? 'text-green-600' : 'text-red-600'}>
                                    {effective.is_enabled ? 'Aktif' : 'Nonaktif'}
                                  </span>
                                  {effective.source === 'global' && (
                                    <span className="ml-1 text-red-600">(Global)</span>
                                  )}
                                  {effective.source === 'user' && (
                                    <span className="ml-1 text-orange-600">(User)</span>
                                  )}
                                </p>
                              </div>
                            </div>
                            <label className={`inline-flex items-center cursor-pointer ${isGlobalDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                              <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={userFlag.is_enabled}
                                onChange={(e) => updateUserFlagState(key, e.target.checked)}
                                disabled={isGlobalDisabled}
                                title={isGlobalDisabled ? 'Global flag dinonaktifkan, user flag tidak dapat diubah' : ''}
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:bg-blue-600 relative">
                                <div className="absolute top-[2px] left-[2px] w-5 h-5 bg-white rounded-full transition-all peer-checked:translate-x-5 shadow" />
                              </div>
                            </label>
                          </div>
                          {isGlobalDisabled && (
                            <div className="p-2 bg-red-100 border border-red-200 rounded text-xs text-red-700">
                              <strong>Global flag dinonaktifkan:</strong> {globalFlag.reason || 'Tidak ada alasan'}
                            </div>
                          )}
                          {!userFlag.is_enabled && !isGlobalDisabled && (
                            <div className="space-y-1">
                              <label className="text-xs text-gray-600">Alasan (min 10 karakter)</label>
                              <textarea
                                value={userFlag.reason || ""}
                                onChange={(e) => updateUserFlagState(key, false, e.target.value)}
                                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                rows={2}
                                placeholder="Tuliskan alasan penonaktifan"
                              />
                            </div>
                          )}
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-gray-500">Status</span>
                            <span
                              className={`px-2 py-1 rounded-full font-medium ${
                                effective.is_enabled ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                              }`}>
                              {effective.is_enabled ? "Aktif" : "Nonaktif"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      onClick={() => setFlagModalOpen(false)}
                      className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">
                      Tutup
                    </button>
                    <button
                      onClick={handleSaveUserFlags}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60"
                      disabled={flagLoading}>
                      {flagLoading ? "Menyimpan..." : "Simpan Perubahan"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {confirmGlobal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-800">Konfirmasi perubahan global</h3>
            <p className="text-sm text-gray-600">
              Perubahan akan mempengaruhi seluruh pengguna. Pastikan alasan sudah diisi untuk flag yang dimatikan.
            </p>
            <div className="space-y-2">
              {effectiveStatuses.map((item) => (
                <div key={item.key} className="flex items-center justify-between text-sm">
                  <span>{item.label}</span>
                  {renderStatusBadge(globalFlags[item.key])}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmGlobal(false)}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50">
                Batal
              </button>
              <button
                onClick={confirmSaveGlobal}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 disabled:opacity-60"
                disabled={globalLoading}>
                {globalLoading ? "Menyimpan..." : "Konfirmasi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
