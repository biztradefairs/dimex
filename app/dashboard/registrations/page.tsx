"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import {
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
  fetchExhibitorClientRegistrations,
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

export default function ExhibitorRegistrationsPage() {
  const [registrations, setRegistrations] = useState<VisitorRegistration[]>([]);
  const [companyName, setCompanyName] = useState("");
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
      const res = await fetchExhibitorClientRegistrations({
        page,
        limit: PAGE_SIZE,
        search,
      });
      setRegistrations(res.data || []);
      setCompanyName(res.company || "");
      setPagination(res.pagination || { total: 0, page: 1, limit: PAGE_SIZE, totalPages: 1 });
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status === 401) {
        window.location.href = "/login";
        return;
      }
      setError(
        isAxiosError<{ error?: string }>(err)
          ? err.response?.data?.error || "Failed to load visitor registrations."
          : "Failed to load visitor registrations."
      );
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Visitor Registrations</h1>
          <p className="mt-1 text-sm text-gray-600">
            Visitors who submitted the Connect form for {companyName || "your company"}.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <form onSubmit={handleSearchSubmit} className="flex gap-2 rounded-xl bg-white p-4 shadow-sm">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by visitor name, email, mobile, designation, or city..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-gray-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading visitor registrations...
          </div>
        ) : registrations.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            <Users className="mx-auto mb-3 h-10 w-10 text-gray-300" />
            <p className="font-medium text-gray-700">No visitor registrations yet</p>
            <p className="mt-1 text-sm">
              When visitors click Connect on your company directory listing, their details will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Visitor</th>
                  <th className="px-4 py-3 font-semibold">Contact</th>
                  <th className="px-4 py-3 font-semibold">Location</th>
                  <th className="px-4 py-3 font-semibold">Registered At</th>
                  <th className="px-4 py-3 text-right font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {registrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{reg.name}</p>
                      <p className="text-xs text-gray-500">{reg.designation}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      <p className="flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-gray-400" />
                        {reg.email}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-gray-400" />
                        {reg.mobile}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600">
                      <p className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-gray-400" />
                        {[reg.city, reg.state, reg.country].filter(Boolean).join(", ")}
                      </p>
                      {reg.pinCode && <p className="mt-1 text-gray-400">PIN: {reg.pinCode}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {formatDate(reg.registeredAt || reg.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(reg)}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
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

        <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-4 py-3 text-sm text-gray-600 sm:flex-row">
          <p>
            Page <span className="font-semibold">{pagination.page}</span> of{" "}
            <span className="font-semibold">{pagination.totalPages}</span> ({pagination.total} total)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-start justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{selected.name}</h2>
                <p className="text-sm text-gray-500">{selected.designation}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-gray-500">Email</dt>
                <dd className="font-medium text-gray-900">{selected.email}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Mobile</dt>
                <dd className="font-medium text-gray-900">{selected.mobile}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Country</dt>
                <dd className="font-medium text-gray-900">{selected.country}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">State</dt>
                <dd className="font-medium text-gray-900">{selected.state}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">City</dt>
                <dd className="font-medium text-gray-900">{selected.city}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Pin Code</dt>
                <dd className="font-medium text-gray-900">{selected.pinCode}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-gray-500">Address</dt>
                <dd className="font-medium text-gray-900">{selected.address}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-gray-500">Registered At</dt>
                <dd className="font-medium text-gray-900">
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
