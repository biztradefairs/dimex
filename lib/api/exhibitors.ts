import axios from "axios";
import { getExhibitorLogoUrl, validateExhibitorLogo, type UploadedExhibitorLogo } from "@/lib/exhibitorLogo";

function getApiBaseUrl() {
  const raw = (
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://diemex-backend.onrender.com/api"
  ).replace(/\/$/, "");

  return raw.endsWith("/api") ? raw : `${raw}/api`;
}

/* =========================================================
   AXIOS INSTANCE
========================================================= */

const api = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  timeout: 60000, // ⬅️ Render-safe timeout
});

/* =========================================================
   REQUEST INTERCEPTOR
========================================================= */

api.interceptors.request.use(
  (config) => {
    console.log(`🌐 ${config.method?.toUpperCase()} ${config.url}`);

    if (typeof window !== "undefined") {
      const onAdmin = window.location.pathname.startsWith("/admin");
      const token = onAdmin
        ? localStorage.getItem("admin_token") || localStorage.getItem("token")
        : localStorage.getItem("exhibitor_token") || localStorage.getItem("token") || localStorage.getItem("admin_token");

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    if (typeof FormData !== "undefined" && config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => {
    console.error("❌ Request error:", error);
    return Promise.reject(error);
  }
);

/* =========================================================
   RESPONSE INTERCEPTOR
========================================================= */

api.interceptors.response.use(
  (response) => {
    console.log(`✅ ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error("❌ API Error:", {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });

    // Auto logout on 401
    if (error.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("exhibitor_token");
      localStorage.removeItem("exhibitor_data");
      localStorage.removeItem("token");
      localStorage.removeItem("admin_token");

      const onAdmin = window.location.pathname.startsWith("/admin");
      if (!window.location.pathname.includes("/login")) {
        window.location.href = onAdmin ? "/admin/login" : "/login";
      }
    }

    return Promise.reject(error);
  }
);

/* =========================================================
   TYPES
========================================================= */

export type ExhibitorStatus =
  | "pending"
  | "active"
  | "inactive"
  | "approved"
  | "rejected";

export interface Exhibitor {
  id: string;
  logoUrl?: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  sector: string;

  address?: string;
  country?: string;
  state?: string;
  city?: string;
  website?: string;

  booth: string;
  boothNumber?: string;
  boothSize?: string;
  boothType?: string;
  boothOpenSides?: string;
  boothDimensions?: string;
  boothNotes?: string;

  status: string;
  originalPassword?: string;
  metadata?: Record<string, any>;
  createdAt: string;

  stallDetails?: {
    hall?: string;
    pavilion?: string;
    size?: string;
    type?: string;
    openSides?: string;
    dimensions?: string;
    notes?: string;
    stallCost?: number;
    gstPercent?: number;
    discount?: number;
    gstAmount?: number;
    afterDiscount?: number;
    finalAmount?: number;
    amountPaid?: number;
    paymentDate?: string;
    remainingAmount?: number;
    remainingDueDate?: string;
    paymentPhases?: Array<{
      phase: number;
      label?: string;
      percent: number;
      amount: number;
      dueDate?: string;
      status?: 'pending' | 'paid' | 'overdue';
    }>;
  };
  stallCost?: number;
  gstPercent?: number;
  discount?: number;
  gstAmount?: number;
  finalAmount?: number;
  amountPaid?: number;
  paymentDate?: string;
  remainingAmount?: number;
  remainingDueDate?: string;
  paymentPhases?: Array<{
    phase: number;
    label?: string;
    percent: number;
    amount: number;
    dueDate?: string;
    status?: 'pending' | 'paid' | 'overdue';
  }>;
}

export interface ExhibitorStats {
  total: number;
  byStatus: Array<{ _id: string; count: number }>;
  bySector: Array<{ _id: string; count: number }>;
}

export interface CreateExhibitorData {
  metadata?: { logoUrl?: string; logoPublicId?: string; country?: string; state?: string; city?: string };
  name: string;
  email: string;
  phone: string;
  company: string;
  sector: string;
  address?: string;
  country?: string;
  state?: string;
  city?: string;
  boothNumber: string;
  password: string;
  status: string;
  // Add booth size fields
  boothSize?: string;
  boothType?: string;
  boothOpenSides?: string;
  boothDimensions?: string;
  boothNotes?: string;
  stallCost?: number | string;
  gstPercent?: number | string;
  discount?: number | string;
  amountPaid?: number | string;
  paymentDate?: string;
  remainingAmount?: number | string;
  remainingDueDate?: string;
  paymentPhases?: Array<{
    phase: number;
    dueDate?: string;
    status?: 'pending' | 'paid' | 'overdue';
  }>;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  message?: string;
  error?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}

/* =========================================================
   OPTIONAL: HEALTH CHECK (NON-BLOCKING)
========================================================= */

export const testServerConnection = async () => {
  try {
    const response = await api.get("/health", {
      timeout: 20000,
    });

    return { success: true, data: response.data };
  } catch {
    return {
      success: false,
      error: "Backend is not reachable yet (cold start).",
    };
  }
};

/* =========================================================
   HELPER FUNCTION TO MAP EXHIBITOR DATA
========================================================= */

const mapExhibitorData = (data: any): Exhibitor => {
  // Parse stallDetails if it exists
  let stallDetails = data.stallDetails || {};
  if (typeof stallDetails === 'string') {
    try {
      stallDetails = JSON.parse(stallDetails);
    } catch {
      stallDetails = {};
    }
  }

  let metadata = data.metadata || {};
  if (typeof metadata === 'string') {
    try {
      metadata = JSON.parse(metadata);
    } catch {
      metadata = {};
    }
  }

  return {
    id: data.id || data._id,
    name: data.name || '',
    email: data.email || '',
    phone: data.phone || '',
    company: data.company || '',
    logoUrl: getExhibitorLogoUrl(data),
    sector: data.sector || '',
    booth: data.boothNumber || data.booth || "Not assigned",
    boothNumber: data.boothNumber || data.booth,
    boothSize: data.boothSize || stallDetails?.size || '',
    boothType: data.boothType || stallDetails?.type || '',
    boothOpenSides: data.boothOpenSides || stallDetails?.openSides || '',
    boothDimensions: data.boothDimensions || stallDetails?.dimensions || '',
    boothNotes: data.boothNotes || stallDetails?.notes || '',
    status: data.status === 'approved' ? 'active' : (data.status || 'pending'),
    originalPassword: data.originalPassword,
    createdAt: data.createdAt || new Date().toISOString(),
    address: data.address || '',
    country: data.country || metadata?.country || '',
    state: data.state || metadata?.state || '',
    city: data.city || metadata?.city || '',
    metadata,
    website: data.website,
    stallDetails: stallDetails,
    stallCost: Number(data.stallCost ?? stallDetails?.stallCost ?? 0),
    gstPercent: Number(data.gstPercent ?? stallDetails?.gstPercent ?? 18),
    discount: Number(data.discount ?? stallDetails?.discount ?? 0),
    gstAmount: Number(data.gstAmount ?? stallDetails?.gstAmount ?? 0),
    finalAmount: Number(data.finalAmount ?? stallDetails?.finalAmount ?? 0),
    amountPaid: Number(data.amountPaid ?? stallDetails?.amountPaid ?? 0),
    paymentDate: data.paymentDate || stallDetails?.paymentDate || '',
    remainingAmount: Number(data.remainingAmount ?? stallDetails?.remainingAmount ?? 0),
    remainingDueDate: data.remainingDueDate || stallDetails?.remainingDueDate || '',
    paymentPhases: data.paymentPhases || stallDetails?.paymentPhases || [],
  };
};

/* =========================================================
   EXHIBITORS API
========================================================= */

export const exhibitorsAPI = {
  uploadLogo: async (id: string, file: File): Promise<UploadedExhibitorLogo> => {
    const validation = validateExhibitorLogo(file);
    if (validation) throw new Error(validation);
    const form = new FormData();
    form.append("logo", file);
    try {
      const response = await api.post("/exhibitors/" + id + "/logo", form, { timeout: 90000 });
      const result = response.data.data;
      if (!response.data.success || !result?.url || !result?.publicId) throw new Error(response.data.error || "Failed to upload company logo");
      return { url: result.url, publicId: result.publicId };
    } catch (error) {
      if (axios.isAxiosError(error)) throw new Error(error.response?.data?.error || "Failed to upload company logo");
      throw error;
    }
  },
  uploadLayoutPlan: async (
    id: string,
    file: File,
  ): Promise<{ url: string; publicId: string; name: string; mimeType: string }> => {
    const form = new FormData();
    form.append("layoutPlan", file);
    try {
      const response = await api.post("/exhibitors/" + id + "/layout-plan", form, { timeout: 90000 });
      const result = response.data.data;
      if (!response.data.success || !result?.url || !result?.publicId) {
        throw new Error(response.data.error || "Failed to upload layout plan");
      }
      return result;
    } catch (error) {
      if (axios.isAxiosError(error)) throw new Error(error.response?.data?.error || "Failed to upload layout plan");
      throw error;
    }
  },
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    sector?: string;
    status?: string;
  }): Promise<PaginatedResponse<Exhibitor>> => {
    try {
      const response = await api.get("/exhibitors", { params });

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to fetch exhibitors");
      }

      // Map each exhibitor to ensure proper data structure
      const mappedData = response.data.data.map(mapExhibitorData);

      return {
        ...response.data,
        data: mappedData
      };
    } catch (error: any) {
      console.error("Error fetching exhibitors:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to fetch exhibitors");
    }
  },

  // Get single exhibitor by ID
  getById: async (id: string): Promise<ApiResponse<Exhibitor>> => {
    try {
      const response = await api.get(`/exhibitors/${id}`);

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to fetch exhibitor");
      }

      // Map the data to ensure proper structure
      const mappedData = mapExhibitorData(response.data.data);

      return {
        ...response.data,
        data: mappedData
      };
    } catch (error: any) {
      console.error("Error fetching exhibitor:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to fetch exhibitor");
    }
  },

  getStats: async (): Promise<ExhibitorStats> => {
    try {
      const response = await api.get<ApiResponse<ExhibitorStats>>(
        "/exhibitors/stats"
      );

      if (!response.data.success) {
        throw new Error(
          response.data.error || "Failed to fetch exhibitor statistics"
        );
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Error fetching stats:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to fetch stats");
    }
  },

  create: async (
    data: CreateExhibitorData
  ): Promise<Exhibitor & { originalPassword: string }> => {
    try {
      // Prepare data for backend - include stallDetails structure
      const backendData = {
        ...data,
        boothNumber: data.boothNumber,
        stallDetails: {
          size: data.boothSize || '',
          type: data.boothType || '',
          openSides: data.boothOpenSides || '',
          dimensions: data.boothDimensions || '',
          notes: data.boothNotes || '',
          stallCost: data.stallCost ?? 0,
          gstPercent: data.gstPercent ?? 18,
          discount: data.discount ?? 0,
          amountPaid: data.amountPaid ?? 0,
          paymentDate: data.paymentDate || '',
          remainingAmount: data.remainingAmount ?? 0,
          remainingDueDate: data.remainingDueDate || '',
          paymentPhases: data.paymentPhases || [],
        }
      };

      console.log("📤 Creating exhibitor with data:", backendData);

      const response = await api.post("/exhibitors", backendData);

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to create exhibitor");
      }

      const createdExhibitor = response.data.data;

      // Credentials email is sent by the backend on create.
      // A second frontend call is not required and was surfacing SendGrid 500s.

      const mappedResponse = mapExhibitorData(createdExhibitor);
      
      return {
        ...mappedResponse,
        originalPassword: createdExhibitor.originalPassword || data.password
      };
    } catch (error: any) {
      console.error("Error creating exhibitor:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to create exhibitor");
    }
  },

  update: async (
    id: string,
    data: Partial<CreateExhibitorData>
  ): Promise<Exhibitor> => {
    try {
      // Prepare data for backend
      const backendData: any = {
        ...data,
        boothNumber: data.boothNumber,
      };

      // Include stallDetails if booth or payment fields are provided
      if (data.boothSize || data.boothType || data.boothOpenSides || data.boothDimensions || data.boothNotes ||
          data.stallCost !== undefined || data.discount !== undefined || data.gstPercent !== undefined ||
          data.amountPaid !== undefined || data.paymentDate !== undefined || data.remainingDueDate !== undefined || data.paymentPhases) {
        backendData.stallDetails = {
          size: data.boothSize || '',
          type: data.boothType || '',
          openSides: data.boothOpenSides || '',
          dimensions: data.boothDimensions || '',
          notes: data.boothNotes || '',
          stallCost: data.stallCost ?? 0,
          gstPercent: data.gstPercent ?? 18,
          discount: data.discount ?? 0,
          amountPaid: data.amountPaid ?? 0,
          paymentDate: data.paymentDate || '',
          remainingAmount: data.remainingAmount ?? 0,
          remainingDueDate: data.remainingDueDate || '',
          paymentPhases: data.paymentPhases || [],
        };
      }

      console.log("📤 Updating exhibitor:", id, backendData);

      const response = await api.put(`/exhibitors/${id}`, backendData);

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to update exhibitor");
      }

      // Map response to include all fields
      return mapExhibitorData(response.data.data);
    } catch (error: any) {
      console.error("Error updating exhibitor:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to update exhibitor");
    }
  },

  bulkUpdateStatus: async (
    ids: string[],
    status: string
  ): Promise<{ affectedCount: number }> => {
    try {
      // Validate that status is a valid ExhibitorStatus
      const validStatuses: ExhibitorStatus[] = ["pending", "active", "inactive", "approved", "rejected"];
      
      if (!validStatuses.includes(status as ExhibitorStatus)) {
        throw new Error(`Invalid status: ${status}`);
      }

      const response = await api.post("/exhibitors/bulk/update-status", {
        ids,
        status: status as ExhibitorStatus,
      });

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to update status");
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Error bulk updating status:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to update status");
    }
  },

  delete: async (id: string): Promise<void> => {
    try {
      const response = await api.delete(`/exhibitors/${id}`);

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to delete exhibitor");
      }
    } catch (error: any) {
      console.error("Error deleting exhibitor:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to delete exhibitor");
    }
  },

  resendCredentials: async (
    id: string
  ): Promise<{ success: boolean; message: string; recipient: string }> => {
    try {
      console.log(`📧 Resending credentials for exhibitor: ${id}`);
      
      // First get the exhibitor details
      const exhibitorResponse = await exhibitorsAPI.getById(id);
      const exhibitor = exhibitorResponse.data;
      
      if (!exhibitor) {
        throw new Error("Exhibitor not found");
      }
      
      console.log("📋 Exhibitor details for email:", {
        id: exhibitor.id,
        email: exhibitor.email,
        name: exhibitor.name,
        company: exhibitor.company
      });
      
      // Prepare the data for email
      const emailData = {
        exhibitorId: id,
        email: exhibitor.email,
        name: exhibitor.name,
        company: exhibitor.company,
        password: exhibitor.originalPassword || 'Please check your welcome email for the password',
        boothNumber: exhibitor.booth || exhibitor.boothNumber,
        loginUrl: `${window.location.origin}/login`
      };
      
      console.log("📧 Sending credentials email with data:", {
        ...emailData,
        password: emailData.password === 'Please check your welcome email for the password' ? '[HIDDEN]' : '[PASSWORD INCLUDED]'
      });
      
      // Send credentials using the new route
      const response = await api.post('/exhibitor-credentials/send-credentials', emailData, {
        timeout: 30000
      });

      console.log("📧 Email API response:", response.data);

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to send credentials");
      }

      return {
        success: true,
        message: `Credentials sent to ${exhibitor.email}`,
        recipient: exhibitor.email
      };
      
    } catch (error: any) {
      console.error("❌ Error resending credentials:", error);
      
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
        throw new Error("Email service is slow. Please try again after some time.");
      }
      
      if (error.response?.status === 404) {
        throw new Error("Credentials email endpoint not found. Please check server configuration.");
      }
      
      throw new Error(error.response?.data?.error || error.message || "Failed to resend credentials");
    }
  },

  // New method to test email configuration
  testEmailService: async (): Promise<any> => {
    try {
      const response = await api.get('/exhibitor-credentials/test');
      return response.data;
    } catch (error: any) {
      console.error("Error testing email service:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to test email service");
    }
  }
};

/* =========================================================
   AUTH API
========================================================= */

export const authAPI = {
  login: async (
    email: string,
    password: string
  ): Promise<{ token: string; exhibitor: Exhibitor }> => {
    try {
      console.log("🔐 Logging in:", email);

      const response = await api.post("/auth/exhibitor/login", {
        email,
        password,
      });

      if (!response.data.success) {
        throw new Error(response.data.error || "Login failed");
      }

      // Map the exhibitor data
      const mappedExhibitor = mapExhibitorData(response.data.data.exhibitor);

      // Store token
      if (typeof window !== "undefined") {
        localStorage.setItem("exhibitor_token", response.data.data.token);
        localStorage.setItem("exhibitor_data", JSON.stringify(mappedExhibitor));
      }

      return {
        token: response.data.data.token,
        exhibitor: mappedExhibitor
      };
    } catch (error: any) {
      console.error("Login error:", error);
      
      let errorMessage = "Login failed";

      if (error.response?.status === 401) {
        errorMessage = "Invalid email or password";
      } else if (error.response?.status === 403) {
        errorMessage = "Account is not active. Contact administrator.";
      } else if (error.response?.status === 404) {
        errorMessage = "Login service not available";
      } else if (
        error.message?.includes("Network Error") ||
        error.message?.includes("timeout") ||
        error.code === "ECONNABORTED"
      ) {
        errorMessage = "Server is starting up. Please wait a few seconds and retry.";
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }

      throw new Error(errorMessage);
    }
  },

  getProfile: async (): Promise<Exhibitor> => {
    try {
      const response = await api.get("/auth/exhibitor/profile");

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to fetch profile");
      }

      return mapExhibitorData(response.data.data);
    } catch (error: any) {
      console.error("Error fetching profile:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to fetch profile");
    }
  },

  logout: (): void => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("exhibitor_token");
      localStorage.removeItem("exhibitor_data");
    }
  },

  test: async () => {
    try {
      const response = await api.get("/auth/exhibitor/test");
      return response.data;
    } catch (error: any) {
      console.error("Error testing auth:", error);
      throw error;
    }
  },
};

/* =========================================================
   DASHBOARD API
========================================================= */

export interface DashboardData {
  exhibitor: {
    id: string;
    name: string;
    company: string;
    email: string;
    phone: string;
    boothNumber: string;
    status: string;
  };
  invoices: Array<{
    id: string;
    invoiceNumber: string;
    amount: number;
    status: string;
    dueDate?: string;
  }>;
  requirements: Array<{
    id: string;
    type: string;
    description: string;
    status: string;
  }>;
  floorPlan?: {
    name: string;
    floor: string;
  };
}

export const dashboardAPI = {
  getLayout: async (): Promise<DashboardData> => {
    try {
      const response = await api.get('/exhibitorDashboard/layout', {
        timeout: 30000,
      });

      if (!response.data.success) {
        throw new Error(
          response.data.error || 'Failed to load dashboard data'
        );
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Error fetching dashboard:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to load dashboard");
    }
  },

  getPayment: async () => {
    const response = await api.get('/exhibitorDashboard/payment');
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to load stall payment');
    }
    return response.data.data;
  },

  selectStall: async (payload: { stallId: string; stallType: 'raw-space' | 'shell-space' }) => {
    const response = await api.post('/exhibitorDashboard/select-stall', payload);
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to select stall');
    }
    return response.data.data;
  },

  confirmStallPayment: async (payload: { orderId?: string; phase?: number; paymentId?: string }) => {
    const response = await api.post('/exhibitorDashboard/confirm-stall-payment', payload);
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to record stall payment');
    }
    return response.data.data;
  },

  getApplicationForm: async () => {
    const response = await api.get('/exhibitorDashboard/application-form');
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to load application form');
    }
    return response.data.data;
  },

  downloadApplicationPdf: async (filename = 'DIEMEX-Application-Form.pdf') => {
    const response = await api.get('/exhibitorDashboard/application-form/pdf', {
      responseType: 'blob',
    });
    triggerBlobDownload(response.data, filename);
  },

  uploadSignedApplication: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post('/exhibitorDashboard/application-form/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to upload signed form');
    }
    return response.data.data;
  },
};

export const applicationFormAPI = {
  get: async (exhibitorId: string) => {
    const response = await api.get(`/exhibitors/${exhibitorId}/application-form`);
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to load application form');
    }
    return response.data.data;
  },
  save: async (exhibitorId: string, data: Record<string, unknown>) => {
    const response = await api.put(`/exhibitors/${exhibitorId}/application-form`, data);
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to save application form');
    }
    return response.data.data;
  },
  send: async (exhibitorId: string, data: Record<string, unknown>) => {
    const response = await api.post(`/exhibitors/${exhibitorId}/application-form/send`, data);
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to send application form');
    }
    return response.data.data;
  },
  downloadPdf: async (exhibitorId: string, filename = 'DIEMEX-Application-Form.pdf') => {
    const response = await api.get(`/exhibitors/${exhibitorId}/application-form/pdf`, {
      responseType: 'blob',
    });
    triggerBlobDownload(response.data, filename);
  },
};

function triggerBlobDownload(data: BlobPart, filename: string) {
  const blob = new Blob([data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export const stallLayoutAPI = {
  get: async () => {
    const response = await api.get('/stall-layout');
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to load stall layout');
    }
    return response.data.data;
  },
  save: async (layout: unknown) => {
    const response = await api.put('/stall-layout', layout);
    if (!response.data.success) {
      throw new Error(response.data.error || 'Failed to save stall layout');
    }
    return response.data.data;
  },
};

/* =========================================================
   PASSWORD RESET API
========================================================= */

export const passwordResetAPI = {
  requestReset: async (email: string): Promise<{ message: string }> => {
    try {
      const response = await api.post("/auth/exhibitor/forgot-password", { email });

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to request password reset");
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Error requesting password reset:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to request password reset");
    }
  },

  resetPassword: async (token: string, newPassword: string): Promise<{ message: string }> => {
    try {
      const response = await api.post("/auth/exhibitor/reset-password", {
        token,
        newPassword
      });

      if (!response.data.success) {
        throw new Error(response.data.error || "Failed to reset password");
      }

      return response.data.data;
    } catch (error: any) {
      console.error("Error resetting password:", error);
      throw new Error(error.response?.data?.error || error.message || "Failed to reset password");
    }
  }
};

export default api;