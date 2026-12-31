import axios from "axios";

function getApiBaseUrl() {
  const raw = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://diemex-backend.onrender.com/api"
  ).replace(/\/$/, "");
  return raw.endsWith("/api") ? raw : `${raw}/api`;
}

export interface VisitorRegistration {
  id: string;
  name: string;
  email: string;
  mobile: string;
  company: string;
  designation: string;
  address: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  status: string;
  registeredAt: string;
  createdAt: string;
}

export interface CompanyRegistrationSummary {
  company: string;
  count: number;
}

export interface VisitorRegistrationListResponse {
  success: boolean;
  data: VisitorRegistration[];
  companies?: CompanyRegistrationSummary[];
  company?: string;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

function getToken(isAdmin: boolean) {
  if (typeof window === "undefined") return "";
  return isAdmin
    ? localStorage.getItem("admin_token") || localStorage.getItem("token") || ""
    : localStorage.getItem("exhibitor_token") || localStorage.getItem("token") || "";
}

export async function fetchAdminCompanyRegistrations(params: {
  page?: number;
  limit?: number;
  company?: string;
  search?: string;
}): Promise<VisitorRegistrationListResponse> {
  const token = getToken(true);
  const response = await axios.get<VisitorRegistrationListResponse>(
    `${getApiBaseUrl()}/visitors/admin/registrations`,
    {
      params: {
        page: params.page || 1,
        limit: params.limit || 15,
        ...(params.company && params.company !== "all" ? { company: params.company } : {}),
        ...(params.search ? { search: params.search } : {}),
      },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      timeout: 30000,
    }
  );
  return response.data;
}

export async function fetchExhibitorClientRegistrations(params: {
  page?: number;
  limit?: number;
  search?: string;
}): Promise<VisitorRegistrationListResponse> {
  const token = getToken(false);
  const response = await axios.get<VisitorRegistrationListResponse>(
    `${getApiBaseUrl()}/exhibitor-dashboard/registrations`,
    {
      params: {
        page: params.page || 1,
        limit: params.limit || 15,
        ...(params.search ? { search: params.search } : {}),
      },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      timeout: 30000,
    }
  );
  return response.data;
}
