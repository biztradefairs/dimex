"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Users,
  X,
} from "lucide-react";
import {
  fetchAdminCompanyRegistrations,
  type CompanyRegistrationSummary,
  type VisitorRegistration,
} from "@/lib/api/visitorRegistrations";

const PAGE_SIZE = 15;

function formatDate(value?: string) {
  if (!value) return "Not recorded";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not recorded";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(parsed);
}

export default function AdminCompanyRegistrationsPage() {
  const [registrations, setRegistrations] = useState<VisitorRegistration[]>([]);
  const [companies, setCompanies] = useState<CompanyRegistrationSummary[]>([]);
  const [selectedCompany, setSelectedCompany] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<VisitorRegistration | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchAdminCompanyRegistrations({
        page,
        limit: PAGE_SIZE,
        company: selectedCompany,
        search,
      });
      setRegistrations(res.data || []);
      setCompanies(res.companies || []);
      setPagination(res.pagination || { total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 });
    } catch (err: unknown) {
      setError(
        isAxiosError<{ error?: string }>(err)
          ? err.response?.data?.error || "Failed to load company registrations."
          : "Failed to load company registrations."
      );
    } finally {
      setLoading(false);
    }
  }, [page, selectedCompany, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const handleCompanySelect = (company: string) => {
    setSelectedCompany(company);
    setPage(1);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Company-wise Registrations</h1>
          <p className="mt-1 text-sm text-slate-600">
            Visitor enquiries submitted through the exhibition directory Connect form ({PAGE_SIZE} per page).
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Company-wise filter pills */}
      {companies.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Building2 className="h-4 w-4" />
            Filter by Company ({companies.length})
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleCompanySelect("all")}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                selectedCompany === "all"
                  ? "bg-[#004A96] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              All Companies ({companies.reduce((sum, c) => sum + c.count, 0)})
            </button>
            {companies.map((item) => (
              <button
                key={item.company}
                type="button"
                onClick={() => handleCompanySelect(item.company)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCompany === item.company
                    ? "bg-[#004A96] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {item.company} ({item.count})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search & Company Select */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 md:flex-row md:items-center">
        <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by visitor name, email, mobile, designation, city, or company..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-[#004A96] focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#004A96] px-4 py-2 text-sm font-medium text-white hover:bg-[#003875]"
          >
            Search
          </button>
        </form>

        <select
          value={selectedCompany}
          onChange={(e) => handleCompanySelect(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#004A96] focus:outline-none"
        >
          <option value="all">All Companies</option>
          {companies.map((c) => (
            <option key={c.company} value={c.company}>
              {c.company} ({c.count})
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading registrations...
          </div>
        ) : registrations.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <Users className="mx-auto mb-3 h-10 w-10 text-slate-300" />
            <p className="font-medium text-slate-700">No registrations found</p>
            <p className="mt-1 text-sm">
              Visitor registrations submitted from the exhibition directory will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Visitor</th>
                  <th className="px-4 py-3 font-semibold">Registered For (Company)</th>
                  <th className="px-4 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Registered At</th>
                  <th className="px-4 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{reg.name}</p>
                      <p className="text-xs text-slate-500">{reg.designation}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#004A96]">
                        {reg.company}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        {reg.email}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        {reg.mobile}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {[reg.city, reg.state, reg.country].filter(Boolean).join(", ")}
                      </p>
                      {reg.pinCode && <p className="mt-1 text-slate-400">PIN: {reg.pinCode}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDate(reg.registeredAt || reg.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(reg)}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination (15 per page) */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-600 sm:flex-row">
          <p>
            Showing page <span className="font-semibold">{pagination.page}</span> of{" "}
            <span className="font-semibold">{pagination.totalPages}</span> ({pagination.total} total)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selected.name}</h2>
                <p className="text-sm text-slate-500">
                  {selected.designation} · Registered for {selected.company}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Email</dt>
                <dd className="font-medium text-slate-900">{selected.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Mobile</dt>
                <dd className="font-medium text-slate-900">{selected.mobile}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Country</dt>
                <dd className="font-medium text-slate-900">{selected.country}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">State</dt>
                <dd className="font-medium text-slate-900">{selected.state}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">City</dt>
                <dd className="font-medium text-slate-900">{selected.city}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Pin Code</dt>
                <dd className="font-medium text-slate-900">{selected.pinCode}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Address</dt>
                <dd className="font-medium text-slate-900">{selected.address}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Registered At</dt>
                <dd className="font-medium text-slate-900">
                  {formatDate(selected.registeredAt || selected.createdAt)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
