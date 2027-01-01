"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Building,
  CheckCircle,
  Clock,
  Eye,
  Loader2,
  Mail,
  Package,
  Search,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  fetchAllExtraRequirements,
  type ExtraRequirementItem,
  type ExtraRequirementRequest,
} from "@/lib/api/extraRequirements";

type ServiceConfig = {
  slug: string;
  label: string;
  keywords: string[];
};

const SERVICE_CONFIGS: Record<string, ServiceConfig> = {
  electric: {
    slug: "electric",
    label: "Electric",
    keywords: ["electric", "electrical", "power", "kwh", "kw"],
  },
  furniture: {
    slug: "furniture",
    label: "Furniture",
    keywords: ["furniture", "chair", "table", "sofa", "desk", "rack", "counter", "stool"],
  },
  hostess: {
    slug: "hostess",
    label: "Hostess",
    keywords: ["hostess", "host", "promoter", "staff"],
  },
  air: {
    slug: "air",
    label: "Air",
    keywords: ["air", "compressed", "compressor", "pneumatic"],
  },
  water: {
    slug: "water",
    label: "Water",
    keywords: ["water", "plumbing", "sink", "drain"],
  },
  security: {
    slug: "security",
    label: "Security",
    keywords: ["security", "guard", "bouncer"],
  },
  "av-rentals": {
    slug: "av-rentals",
    label: "AV Rentals",
    keywords: ["av", "rental", "tv", "led", "screen", "monitor", "projector", "mic", "audio", "video", "it"],
  },
  housekeeping: {
    slug: "housekeeping",
    label: "Housekeeping",
    keywords: ["housekeeping", "cleaning", "cleaner", "sweeper", "janitor"],
  },
};

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);

function itemMatchesService(item: ExtraRequirementItem, config: ServiceConfig): boolean {
  const haystack = `${item.type || ""} ${item.description || ""} ${item.specifications || ""}`
    .toLowerCase()
    .trim();
  if (!haystack) return false;
  return config.keywords.some((kw) => haystack.includes(kw));
}

type CompanyServiceRow = {
  exhibitorId: string;
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  stallNumber: string;
  items: ExtraRequirementItem[];
  totalQuantity: number;
  totalAmount: number;
  paidCount: number;
  pendingCount: number;
};

export default function ServiceRequirementsPage() {
  const params = useParams<{ service: string }>();
  const router = useRouter();
  const slug = String(params?.service || "").toLowerCase();
  const config = SERVICE_CONFIGS[slug];

  const [requests, setRequests] = useState<ExtraRequirementRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [paymentFilter, setPaymentFilter] = useState<"all" | "paid" | "pending">("all");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await fetchAllExtraRequirements();
        setRequests(data);
      } catch (error: any) {
        if (error.message === "unauthorized") {
          router.push("/admin/login");
          return;
        }
        toast.error(error.message || "Failed to load service requirements");
      } finally {
        setLoading(false);
      }
    };

    if (config) {
      void load();
    } else {
      setLoading(false);
    }
  }, [config, router]);

  const rows = useMemo<CompanyServiceRow[]>(() => {
    if (!config) return [];
    const byExhibitor = new Map<string, CompanyServiceRow>();

    for (const req of requests) {
      const matchedItems = (req.items || []).filter((item) => itemMatchesService(item, config));
      if (matchedItems.length === 0) continue;

      const key = req.exhibitorId || req.email || req.companyName || req.id;
      const existing = byExhibitor.get(key) ?? {
        exhibitorId: req.exhibitorId,
        companyName: req.companyName || "Unknown",
        contactPerson: req.contactPerson || "",
        email: req.email || "",
        phone: req.phone || "",
        stallNumber: req.stallNumber || "",
        items: [],
        totalQuantity: 0,
        totalAmount: 0,
        paidCount: 0,
        pendingCount: 0,
      };

      for (const item of matchedItems) {
        const qty = Number(item.quantity || 0);
        const amount = Number(item.totalPrice ?? (item.unitPrice ? item.unitPrice * qty : 0));
        existing.items.push(item);
        existing.totalQuantity += qty;
        existing.totalAmount += amount;
      }

      const isPaid = String(req.payment?.status || req.status || "").toLowerCase() === "paid";
      if (isPaid) existing.paidCount += 1;
      else existing.pendingCount += 1;

      byExhibitor.set(key, existing);
    }

    return Array.from(byExhibitor.values()).sort((a, b) =>
      a.companyName.localeCompare(b.companyName),
    );
  }, [requests, config]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (paymentFilter === "paid" && row.paidCount === 0) return false;
      if (paymentFilter === "pending" && row.pendingCount === 0) return false;
      if (!q) return true;
      return (
        row.companyName.toLowerCase().includes(q) ||
        row.contactPerson.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.stallNumber.toLowerCase().includes(q) ||
        row.items.some((item) => item.description?.toLowerCase().includes(q))
      );
    });
  }, [rows, search, paymentFilter]);

  if (!config) {
    return (
      <div className="p-6">
        <h1 className="text-2xl font-bold text-gray-900">Service Not Found</h1>
        <p className="mt-2 text-gray-600">Select a valid service from the sidebar.</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">{config.label} Requirements</h1>
        <p className="mt-2 text-gray-600">
          Exhibitors and companies that requested {config.label.toLowerCase()} services.
        </p>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search company, contact, email, or stall..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as "all" | "paid" | "pending")}
            aria-label="Filter by payment status"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 sm:w-44"
          >
            <option value="all">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
          </select>
        </div>
        <div className="text-sm text-gray-600">
          {filtered.length} exhibitor{filtered.length === 1 ? "" : "s"}
        </div>
      </div>

      {loading ? (
        <div className="flex min-h-[240px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center">
          <Package className="mx-auto mb-3 h-10 w-10 text-gray-400" />
          <h3 className="text-lg font-semibold text-gray-900">
            No {config.label} Requests Found
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            No exhibitor or company has requested {config.label.toLowerCase()} yet.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
              <tr>
                <th className="px-4 py-3">Company / Exhibitor</th>
                <th className="px-4 py-3">Stall</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filtered.map((row) => (
                <tr key={`${row.exhibitorId}-${row.email}`} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-start gap-2">
                      <Building className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                      <div>
                        <p className="font-medium text-gray-900">{row.companyName}</p>
                        {row.contactPerson ? (
                          <p className="text-xs text-gray-500">{row.contactPerson}</p>
                        ) : null}
                        {row.email ? (
                          <p className="flex items-center gap-1 text-xs text-gray-500">
                            <Mail className="h-3 w-3" />
                            {row.email}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{row.stallNumber || "—"}</td>
                  <td className="px-4 py-3">
                    <div className="space-y-1">
                      {row.items.map((item, idx) => (
                        <div key={`${item.id}-${idx}`} className="text-xs text-gray-700">
                          <span className="font-medium">{item.description || item.type}</span>
                          {item.specifications ? (
                            <span className="text-gray-500"> ({item.specifications})</span>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{row.totalQuantity}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {formatCurrency(row.totalAmount)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {row.paidCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                          <CheckCircle className="h-3 w-3" />
                          {row.paidCount} Paid
                        </span>
                      ) : null}
                      {row.pendingCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          <Clock className="h-3 w-3" />
                          {row.pendingCount} Pending
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {row.exhibitorId ? (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(`/admin/exhibition/exhibitors/${row.exhibitorId}/requirements`)
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
