"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Save,
  X,
  Building,
  User,
  Mail,
  Phone,
  MapPin,
  Key,
  ArrowLeft,
  Ruler,
} from "lucide-react";
import toast from "react-hot-toast";
import { exhibitorsAPI, Exhibitor, CreateExhibitorData } from "@/lib/api/exhibitors";
import ExhibitorPaymentFields, {
  defaultPaymentFormValue,
  type PaymentFormValue,
} from "@/components/admin/ExhibitorPaymentFields";
import LocationFields, { type LocationValue } from "@/components/admin/LocationFields";
import { toDateInputValue } from "@/lib/stallPayment";
import ExhibitorLogo from "@/components/ExhibitorLogo";
import { EXHIBITOR_LOGO_TYPES, validateExhibitorLogo, type UploadedExhibitorLogo } from "@/lib/exhibitorLogo";
import {
  EXHIBITOR_LAYOUT_PLAN_TYPES,
  getExhibitorLayoutPlan,
  isPdfLayoutPlan,
  validateExhibitorLayoutPlan,
  type ExhibitorLayoutPlanInfo,
  type UploadedExhibitorLayoutPlan,
} from "@/lib/exhibitorLayoutPlan";

// Extend the interface to include booth size fields
interface ExtendedCreateExhibitorData extends CreateExhibitorData {
  boothSize?: string;
  boothType?: string;
  boothOpenSides?: string;
  boothDimensions?: string;
  boothNotes?: string;
}

export default function EditExhibitorPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState<ExtendedCreateExhibitorData>({
    name: "",
    email: "",
    phone: "",
    company: "",
    sector: "",
    boothNumber: "",
    boothSize: "",
    boothType: "",
    boothOpenSides: "",
    boothDimensions: "",
    boothNotes: "",
    password: "",
    status: "active",
  });
  const [payment, setPayment] = useState<PaymentFormValue>(defaultPaymentFormValue);
  const [location, setLocation] = useState<LocationValue>({
    country: "",
    state: "",
    city: "",
    address: "",
  });
  const [isManualSector, setIsManualSector] = useState(false);
  const [isManualBoothSize, setIsManualBoothSize] = useState(false);
  const [savedLogo, setSavedLogo] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [uploadedLogo, setUploadedLogo] = useState<{ file: File; result: UploadedExhibitorLogo } | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [savedLayoutPlan, setSavedLayoutPlan] = useState<ExhibitorLayoutPlanInfo | null>(null);
  const [layoutPlanFile, setLayoutPlanFile] = useState<File | null>(null);
  const [layoutPlanPreview, setLayoutPlanPreview] = useState("");
  const [uploadedLayoutPlan, setUploadedLayoutPlan] = useState<{
    file: File;
    result: UploadedExhibitorLayoutPlan;
  } | null>(null);
  const [uploadingLayoutPlan, setUploadingLayoutPlan] = useState(false);

  useEffect(() => {
    if (!logoFile) return;
    const url = URL.createObjectURL(logoFile);
    setLogoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile]);

  useEffect(() => {
    if (!layoutPlanFile || !layoutPlanFile.type.startsWith("image/")) {
      setLayoutPlanPreview("");
      return;
    }
    const url = URL.createObjectURL(layoutPlanFile);
    setLayoutPlanPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [layoutPlanFile]);

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const error = validateExhibitorLogo(file);
    if (error) { toast.error(error); return; }
    setLogoFile(file);
    setUploadedLogo(null);
  };

  const handleLayoutPlanChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const error = validateExhibitorLayoutPlan(file);
    if (error) {
      toast.error(error);
      return;
    }
    setLayoutPlanFile(file);
    setUploadedLayoutPlan(null);
  };


  const sectors = [
 "Additive Manufacturing - 3D Printing",
 "CNC Milling / Machining Centre, EDM",
 "Cutting Tools",
 "Heat Treatment",
 "Hot Runner System",
 "Injection Moulding Machine",
 "Inspection and Quality Systems, CMM",
 "Machine Tools & Accessories for Dies and Moulds",
 "Mechanical Presses for Sheet Metal Components",
 "Raw Material Suppliers (Tool Steel)",
 "Texturizing, Polishing & Plating",
 "CAD/CAM/CAE, Simulation",
 "Mould Base",
 "Tool Room - Die Casting Dies & Rubber Moulds",
 "Tool Room - Jig, Fixture and Gauges",
 "Tool Room - Sheet Metal Dies / Sheet metal Components",
  ];

  const boothTypes = [
    { value: "raw-space", label: "Raw Space" },
    { value: "shell-space", label: "Shell Space" },
  ];

  const openSidesOptions = [
    { value: "two-side", label: "2 Side corner booth" },
    { value: "three-side", label: "3 Side corner booth" },
    { value: "island", label: "Island Booth" },
  ];

  const boothSizes = [
    "3x3 m (9 sqm)",
    "4x3 m (12 sqm)",
    "4x5 m (20 sqm)",
    "4x4 m (16 sqm)",
    "4x7 m (28 sqm)",
    "4x8 m (32 sqm)",
    "5x3 m (15 sqm)",
    "6x3 m (18 sqm)",
    "9x3 m (27 sqm)",
    "9x6 m (54 sqm)",
    "6x7 m (42 sqm)",
    "6x8 m (48 sqm)",
    "8x3 m (24 sqm)",
    "8x6 m (48 sqm)",
    "8x5 m (45 sqm)",
    "7x10 m(70 sqm)",
    "7x5 m (35 sqm)",
    "7x7 m (49 sqm)",
    "6x10 m(60 sqm)",
    "Custom",
  ];

  useEffect(() => {
    fetchExhibitor();
  }, [id]);

  const fetchExhibitor = async () => {
    try {
      setLoading(true);
      const response = await exhibitorsAPI.getById(id);
      const exhibitor = response.data;
      
      if (exhibitor) {
        setSavedLogo(exhibitor.logoUrl || "");
        setSavedLayoutPlan(getExhibitorLayoutPlan(exhibitor));
        setFormData({
          name: exhibitor.name,
          email: exhibitor.email,
          phone: exhibitor.phone,
          company: exhibitor.company,
          sector: exhibitor.sector,
          boothNumber: exhibitor.booth,
          boothSize: exhibitor.boothSize || "",
          boothType: exhibitor.boothType || "",
          boothOpenSides: exhibitor.boothOpenSides || exhibitor.stallDetails?.openSides || "",
          boothDimensions: exhibitor.boothDimensions || "",
          boothNotes: exhibitor.boothNotes || "",
          password: "", // Don't show existing password for security
          status: exhibitor.status,
        });
        setLocation({
          country: exhibitor.country || "",
          state: exhibitor.state || "",
          city: exhibitor.city || "",
          address: exhibitor.address || "",
        });
        setIsManualSector(Boolean(exhibitor.sector && !sectors.includes(exhibitor.sector)));
        setIsManualBoothSize(Boolean(exhibitor.boothSize && (!boothSizes.includes(exhibitor.boothSize) || exhibitor.boothSize === "Custom")));
        setPayment({
          stallCost: String(exhibitor.stallCost ?? exhibitor.stallDetails?.stallCost ?? ""),
          gstPercent: String(exhibitor.gstPercent ?? exhibitor.stallDetails?.gstPercent ?? 18),
          discount: String(exhibitor.discount ?? exhibitor.stallDetails?.discount ?? ""),
          amountPaid: String(exhibitor.amountPaid ?? exhibitor.stallDetails?.amountPaid ?? ""),
          paymentDate: toDateInputValue(exhibitor.paymentDate || exhibitor.stallDetails?.paymentDate),
          remainingDueDate: toDateInputValue(exhibitor.remainingDueDate || exhibitor.stallDetails?.remainingDueDate),
        });
      } else {
        toast.error("Exhibitor not found");
        router.push("/admin/exhibition/exhibitors");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to load exhibitor");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Build payload
      const updateData: Partial<ExtendedCreateExhibitorData> = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        sector: formData.sector,
        boothNumber: formData.boothNumber,
        boothSize: formData.boothSize,
        boothType: formData.boothType,
        boothOpenSides: formData.boothOpenSides,
        boothDimensions: formData.boothDimensions,
        boothNotes: formData.boothNotes,
        status: formData.status,
        country: location.country,
        state: location.state,
        city: location.city,
        address: location.address,
        stallCost: payment.stallCost,
        gstPercent: payment.gstPercent || "18",
        discount: payment.discount,
        amountPaid: payment.amountPaid,
        paymentDate: payment.paymentDate,
        remainingDueDate: payment.remainingDueDate,
      };

      // Only send password if admin typed a new one
      if (formData.password && formData.password.trim() !== "") {
        updateData.password = formData.password;
      }

      const nextMetadata: Record<string, unknown> = {};

      if (logoFile) {
        setUploadingLogo(true);
        const result = uploadedLogo?.file === logoFile
          ? uploadedLogo.result : await exhibitorsAPI.uploadLogo(id, logoFile);
        setUploadedLogo({ file: logoFile, result });
        setUploadingLogo(false);
        nextMetadata.logoUrl = result.url;
        nextMetadata.logoPublicId = result.publicId;
      }

      if (layoutPlanFile) {
        setUploadingLayoutPlan(true);
        const result = uploadedLayoutPlan?.file === layoutPlanFile
          ? uploadedLayoutPlan.result
          : await exhibitorsAPI.uploadLayoutPlan(id, layoutPlanFile);
        setUploadedLayoutPlan({ file: layoutPlanFile, result });
        setUploadingLayoutPlan(false);
        nextMetadata.layoutPlanUrl = result.url;
        nextMetadata.layoutPlanPublicId = result.publicId;
        nextMetadata.layoutPlanName = result.name;
        nextMetadata.layoutPlanMimeType = result.mimeType;
      }

      if (Object.keys(nextMetadata).length > 0) {
        updateData.metadata = nextMetadata;
      }

      await exhibitorsAPI.update(id, updateData);
      toast.success("Exhibitor updated successfully");
      router.push(`/admin/exhibition/exhibitors/${id}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to update exhibitor");
    } finally {
      setUploadingLogo(false);
      setUploadingLayoutPlan(false);
      setSaving(false);
    }
  };

  const generatePassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData(prev => ({ ...prev, password }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading exhibitor details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push(`/admin/exhibition/exhibitors/${id}`)}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Details
          </button>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Edit Exhibitor
              </h1>
              <p className="text-gray-600">
                Update exhibitor information, booth details, and credentials
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-8">
          <fieldset disabled={saving} className="space-y-8">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="mb-1 text-lg font-semibold text-slate-900">Company logo</h2>
            <p className="mb-5 text-sm text-slate-500">Displayed in the exhibitor list and company profile.</p>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <ExhibitorLogo logoUrl={logoFile ? logoPreview : savedLogo} company={formData.company || "Company"} className="h-24 w-24" />
              <div className="min-w-0">
                <label htmlFor="company-logo" className="mb-2 block text-sm font-medium text-slate-700">Upload company logo</label>
                <input id="company-logo" type="file" accept={EXHIBITOR_LOGO_TYPES.join(",")} disabled={saving} onChange={handleLogoChange}
                  aria-describedby="company-logo-help" className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-medium file:text-blue-700 hover:file:bg-blue-100" />
                <p id="company-logo-help" className="mt-2 text-xs text-slate-500">PNG, JPG, WEBP or GIF, up to 5 MB. Uploaded when you save changes.</p>
                {logoFile && <div className="mt-2 flex flex-wrap items-center gap-3 text-xs"><span className="text-slate-600">{logoFile.name}</span><button type="button" disabled={saving} onClick={() => { setLogoFile(null); setUploadedLogo(null); }} className="font-medium text-blue-600 hover:underline">Cancel selection</button></div>}
              </div>
            </div>
          </section>

          {/* Basic Information Card */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 pb-4 border-b">
              Basic Information
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Company */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4" />
                    Company Name *
                  </div>
                </label>
                <input
                  type="text"
                  name="company"
                  required
                  value={formData.company}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>

              {/* Sector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sector
                </label>
                <select
                  name="sectorSelect"
                  value={isManualSector ? "__manual__" : formData.sector}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "__manual__") {
                      setIsManualSector(true);
                      setFormData((prev) => ({ ...prev, sector: "" }));
                    } else {
                      setIsManualSector(false);
                      setFormData((prev) => ({ ...prev, sector: val }));
                    }
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="">Not specified</option>
                  {sectors.map((sector) => (
                    <option key={sector} value={sector}>
                      {sector}
                    </option>
                  ))}
                  <option value="__manual__">Other (Add manually)</option>
                </select>
                {isManualSector && (
                  <textarea
                    name="sector"
                    rows={2}
                    value={formData.sector}
                    onChange={handleChange}
                    className="mt-2 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Enter sector manually"
                  />
                )}
              </div>

              {/* Contact Person */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Contact Person *
                  </div>
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    Email Address *
                  </div>
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    Phone Number *
                  </div>
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>

              {/* Status */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Status
                </label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="active">Active</option>
                  <option value="pending">Pending</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>

          <LocationFields value={location} onChange={setLocation} />

          {/* Booth Details Card */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 pb-4 border-b">
              Booth Details
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Booth Number */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Booth Number *
                  </div>
                </label>
                <input
                  type="text"
                  name="boothNumber"
                  required
                  value={formData.boothNumber}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="A-101"
                />
              </div>

              {/* Booth Type */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4" />
                    Booth Type
                  </div>
                </label>
                <select
                  name="boothType"
                  value={formData.boothType}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="">Select booth type</option>
                  {boothTypes.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Open Sides */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4" />
                    Open Sides
                  </div>
                </label>
                <select
                  name="boothOpenSides"
                  value={formData.boothOpenSides}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="">Select open sides</option>
                  {openSidesOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Booth Size */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Ruler className="h-4 w-4" />
                    Booth Size
                  </div>
                </label>
                <select
                  name="boothSizeSelect"
                  value={isManualBoothSize ? "Custom" : formData.boothSize}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "Custom") {
                      setIsManualBoothSize(true);
                      setFormData((prev) => ({ ...prev, boothSize: "" }));
                    } else {
                      setIsManualBoothSize(false);
                      setFormData((prev) => ({ ...prev, boothSize: val }));
                    }
                  }}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="">Select booth size</option>
                  {boothSizes.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                {isManualBoothSize && (
                  <input
                    type="text"
                    name="boothSize"
                    value={formData.boothSize}
                    onChange={handleChange}
                    className="mt-2 w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Enter booth size manually (e.g., 5x5 m (25 sqm))"
                  />
                )}
              </div>

              {/* Booth Dimensions (if custom) */}
              {isManualBoothSize && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Custom Dimensions
                  </label>
                  <input
                    type="text"
                    name="boothDimensions"
                    value={formData.boothDimensions}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="e.g., 4x5 m"
                  />
                </div>
              )}

              {/* Booth Notes */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Booth Notes / Special Requirements
                </label>
                <textarea
                  name="boothNotes"
                  value={formData.boothNotes}
                  onChange={handleChange}
                  rows={3}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="Any special requirements for the booth..."
                />
              </div>

              {/* Exhibitor Layout Plan Upload */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Exhibitor Layout Plan (Image or PDF)
                </label>
                <p className="text-xs text-gray-500 mb-3">
                  Upload a booth/stall layout plan for this exhibitor. It will appear on the exhibitor&apos;s dashboard Layout page.
                </p>
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  <div className="flex-1">
                    <input
                      type="file"
                      onChange={handleLayoutPlanChange}
                      className="block w-full text-sm text-gray-700 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                    />
                    <p className="mt-1 text-xs text-gray-500">
                      All file formats supported (max 20 MB)
                    </p>
                    {uploadingLayoutPlan && (
                      <p className="mt-1 text-xs text-blue-600">Uploading layout plan...</p>
                    )}
                    {layoutPlanFile && (
                      <div className="mt-2 flex items-center gap-2 text-xs text-gray-700">
                        <span>Selected: {layoutPlanFile.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setLayoutPlanFile(null);
                            setUploadedLayoutPlan(null);
                          }}
                          className="text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>

                  {layoutPlanPreview ? (
                    <img
                      src={layoutPlanPreview}
                      alt="Layout plan preview"
                      className="h-28 w-40 rounded-lg border border-gray-200 object-contain bg-gray-50"
                    />
                  ) : savedLayoutPlan ? (
                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs">
                      {!isPdfLayoutPlan(savedLayoutPlan) ? (
                        <img
                          src={savedLayoutPlan.url}
                          alt={savedLayoutPlan.name}
                          className="h-24 w-36 rounded object-contain bg-white mb-2"
                        />
                      ) : null}
                      <a
                        href={savedLayoutPlan.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-blue-600 hover:underline"
                      >
                        View current: {savedLayoutPlan.name}
                      </a>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <ExhibitorPaymentFields value={payment} onChange={setPayment} />

          {/* Password Card */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-6 pb-4 border-b">
              Change Password (Optional)
            </h2>
            
            <div className="grid grid-cols-1 gap-6">
              {/* Password */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <div className="flex items-center gap-2">
                    <Key className="h-4 w-4" />
                    New Password
                  </div>
                </label>
                <div className="space-y-2">
                  <input
                    type="text"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none font-mono"
                    placeholder="Leave blank to keep current password"
                  />
                  <div className="flex items-center justify-between">
                    {formData.password && (
                      <>
                        <div className="text-xs px-2 py-1 bg-gray-100 rounded">
                          {formData.password.length} characters
                        </div>
                        <button
                          type="button"
                          onClick={generatePassword}
                          className="text-xs text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          Generate Strong Password
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Only enter a new password if you want to change it
                </p>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => router.push(`/admin/exhibition/exhibitors/${id}`)}
                className="px-6 py-3 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2"
              >
                <X className="h-5 w-5" />
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-8 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                <Save className="h-5 w-5" />
                {saving ? (uploadingLogo ? "Uploading logo..." : "Saving...") : "Save Changes"}
              </button>
            </div>
          </div>
          </fieldset>
        </form>
      </div>
    </div>
  );
}