// app/exhibition-directory/[slug]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Globe, Linkedin, Twitter, Facebook, Instagram, Eye, Download, MapPin, Building, Package, Tag, File, X, Menu, ArrowLeft, Share2, Phone, Mail, Users, Loader2, ExternalLink, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import BlogContent from '@/components/blogs/BlogContent';
import { fetchExhibitorProducts, fetchExhibitorBrochures, fetchExhibitorBrands, type ExhibitionCompany } from '../api';
import VisitorRegistrationForm from '../visitor-registration-form';

export default function ExhibitorDetailClient({ company }: { company: ExhibitionCompany }) {
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<'about' | 'products' | 'brands' | 'brochures'>('about');
    const [products, setProducts] = useState<any[]>([]);
    const [brochures, setBrochures] = useState<any[]>([]);
    const [brands, setBrands] = useState<any[]>([]);
    const [isMobile, setIsMobile] = useState(false);
    const [showMobileMenu, setShowMobileMenu] = useState(false);
    const [selectedPdf, setSelectedPdf] = useState<{ url: string; name: string } | null>(null);
    const [imageError, setImageError] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [productsLoading, setProductsLoading] = useState(true);
    const [brandsLoading, setBrandsLoading] = useState(true);
    const [brochuresLoading, setBrochuresLoading] = useState(true);
    const [productsError, setProductsError] = useState<string | null>(null);
    const [brandsError, setBrandsError] = useState<string | null>(null);
    const [brochuresError, setBrochuresError] = useState<string | null>(null);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 1024);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    useEffect(() => {
        let current = true;
        const load = async <T,>(
            request: Promise<T[]>,
            onSuccess: (items: T[]) => void,
            onError: (message: string | null) => void,
            onComplete: () => void,
            section: string
        ) => {
            try {
                const items = await request;
                if (current) onSuccess(items);
            } catch (error) {
                if (!current) return;
                console.error('Failed to fetch exhibitor ' + section + ':', error);
                onError(error instanceof Error ? error.message : 'Request failed');
            } finally {
                if (current) onComplete();
            }
        };

        void load(fetchExhibitorProducts(company.id), setProducts, setProductsError, () => setProductsLoading(false), 'products');
        void load(fetchExhibitorBrands(company.id), setBrands, setBrandsError, () => setBrandsLoading(false), 'brands');
        void load(fetchExhibitorBrochures(company.id), setBrochures, setBrochuresError, () => setBrochuresLoading(false), 'brochures');
        return () => { current = false; };
    }, [company.id]);

    const handlePrevious = () => {
        router.back();
    };

    const handleNext = () => {
        router.forward();
    };

    const handleClose = () => {
        router.push('/exhibition-directory');
    };

    const handleConnectClick = () => {
        setIsFormOpen(true)
    }

    const handleShare = () => {
        if (navigator.share) {
            navigator.share({
                title: company?.company || company?.name,
                text: `Check out ${company?.company || company?.name} at the exhibition`,
                url: window.location.href,
            });
        } else {
            navigator.clipboard.writeText(window.location.href);
            alert('Link copied to clipboard!');
        }
    };

    // Get logo color based on country
    const getLogoColor = (countryCode: string = 'INT') => {
        const colors: Record<string, string> = {
            'TR': 'bg-red-50',
            'RU': 'bg-[#E8F1F8]',
            'CN': 'bg-red-50',
            'IN': 'bg-orange-50',
            'KZ': 'bg-[#004A96]',
            'US': 'bg-[#E8F1F8]',
            'GB': 'bg-red-50',
            'DE': 'bg-yellow-50',
            'FR': 'bg-[#E8F1F8]',
            'JP': 'bg-red-50',
            'KR': 'bg-[#E8F1F8]',
            'AE': 'bg-green-50',
            'SA': 'bg-green-50',
            'QA': 'bg-purple-50',
        };
        return colors[countryCode] || 'bg-gray-50';
    };

    return (
        <div className="bg-slate-50 min-h-screen">
            {/* TOP NAV */}
            <div className="bg-white/95 backdrop-blur-sm border-b border-slate-200 shadow-xs fixed top-0 left-0 right-0 z-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
                    <div className="flex items-center justify-between">
                        {/* Mobile back button */}
                        <div className="flex items-center gap-3 lg:hidden">
                            <button
                                onClick={() => router.push('/exhibition-directory')}
                                className="p-2 hover:bg-gray-100 rounded-lg"
                                aria-label="Back"
                            >
                                <ArrowLeft size={20} />
                            </button>
                            <span className="text-sm font-medium text-gray-700 truncate max-w-[150px]">
                                {company.company || company.name}
                            </span>
                        </div>

                        {/* Desktop navigation */}
                        <div className="hidden lg:flex items-center gap-4">
                            <button
                                onClick={handlePrevious}
                                className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 border-gray-300 transition-colors"
                            >
                                <ChevronLeft size={16} /> PREV
                            </button>

                            <Link
                                href="/exhibition-directory"
                                className="px-6 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg font-semibold text-sm transition-colors"
                            >
                                BACK TO EXHIBITOR LIST
                            </Link>

                            <button
                                onClick={handleNext}
                                className="flex items-center gap-2 px-4 py-2 border rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 border-gray-300 transition-colors"
                            >
                                NEXT <ChevronRight size={16} />
                            </button>
                        </div>

                        {/* Right actions */}
                        <div className="flex items-center gap-3">
                            <button
                                onClick={handleShare}
                                className="hidden lg:flex p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                aria-label="Share"
                            >
                                <Share2 size={20} />
                            </button>
                            <button
                                onClick={() => setShowMobileMenu(!showMobileMenu)}
                                className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
                                aria-label="Menu"
                            >
                                <Menu size={20} />
                            </button>
                            <button
                                onClick={handleClose}
                                className="hidden lg:flex p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                aria-label="Close"
                            >
                                <X size={20} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Mobile Menu Overlay */}
            {showMobileMenu && (
                <div className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden">
                    <div className="absolute right-0 top-0 bottom-0 w-72 bg-white shadow-xl">
                        <div className="p-6 border-b">
                            <div className="flex justify-between items-center">
                                <h3 className="font-semibold">Navigation</h3>
                                <button
                                    onClick={() => setShowMobileMenu(false)}
                                    className="p-2 hover:bg-gray-100 rounded-lg"
                                >
                                    <X size={20} />
                                </button>
                            </div>
                        </div>
                        <div className="p-4 space-y-4">
                            <button
                                onClick={() => {
                                    router.push('/exhibition-directory');
                                    setShowMobileMenu(false);
                                }}
                                className="w-full py-3 text-left px-4 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium"
                            >
                                Back to Exhibitor List
                            </button>
                            <button
                                onClick={() => {
                                    handlePrevious();
                                    setShowMobileMenu(false);
                                }}
                                className="w-full py-3 text-left px-4 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium"
                            >
                                ← Previous Company
                            </button>
                            <button
                                onClick={() => {
                                    handleNext();
                                    setShowMobileMenu(false);
                                }}
                                className="w-full py-3 text-left px-4 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium"
                            >
                                Next Company →
                            </button>
                            <button
                                onClick={() => {
                                    handleShare();
                                    setShowMobileMenu(false);
                                }}
                                className="w-full py-3 text-left px-4 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium"
                            >
                                Share Company
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* PDF Viewer Modal */}
            {selectedPdf && (
                <div className="fixed inset-0 z-50 bg-black bg-opacity-75 flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-4xl h-[80vh] flex flex-col">
                        <div className="flex items-center justify-between p-4 border-b">
                            <h3 className="font-semibold text-lg truncate">{selectedPdf.name}</h3>
                            <button
                                onClick={() => setSelectedPdf(null)}
                                className="p-2 hover:bg-gray-100 rounded-lg"
                            >
                                <X size={20} />
                            </button>
                        </div>
                        <div className="flex-1">
                            <iframe
                                src={`${selectedPdf.url}#toolbar=1`}
                                className="w-full h-full"
                                title={selectedPdf.name}
                            />
                        </div>
                    </div>
                </div>
            )}

            {/* MAIN CONTENT */}
            <div className="pt-20 lg:pt-24 pb-12">
                {/* COMPANY HEADER */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4">
                    <div className="bg-white rounded-2xl lg:rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
                        <div className="h-2 bg-gradient-to-r from-[#004A96] via-[#0066CC] to-teal-500" />
                        <div className="p-6 sm:p-8 lg:p-10">
                            <div className="flex flex-col lg:flex-row lg:items-start gap-6 lg:gap-10">
                                {/* Logo */}
                                <div className="flex-shrink-0">
                                    <div className={`w-44 h-44 sm:w-52 sm:h-52 mx-auto lg:mx-0 lg:w-56 lg:h-56 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-center p-6 overflow-hidden ${getLogoColor(company.countryCode)}`}>
                                        {company.logo && !imageError ? (
                                            <img
                                                src={company.logo}
                                                alt={company.company || company.name}
                                                className="w-full h-full object-contain"
                                                onError={() => setImageError(true)}
                                            />
                                        ) : (
                                            <div className="text-4xl sm:text-5xl font-bold text-[#004A96]/70">
                                                {(company.company || company.name).substring(0, 2).toUpperCase()}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
                                        <div>
                                            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight">
                                                {company.company || company.name}
                                            </h1>
                                            {company.shortName && (
                                                <p className="text-slate-500 mt-1 text-sm sm:text-base">({company.shortName})</p>
                                            )}
                                            {company.name && company.name !== company.company && (
                                                <p className="text-slate-500 mt-1.5 text-sm">Contact Person: <span className="font-medium text-slate-700">{company.name}</span></p>
                                            )}
                                        </div>

                                        <div className="inline-flex items-center gap-2.5 bg-[#E8F1F8] border border-[#004A96]/15 px-4 py-2.5 rounded-xl shrink-0 self-start">
                                            <span className="text-xs font-semibold uppercase tracking-wider text-[#004A96]">Stand No</span>
                                            <span className="text-lg font-bold text-[#004A96]">{company.standNumber}</span>
                                        </div>
                                    </div>

                                    {/* Quick Info - Location and Hall */}
                                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 mb-5 text-sm text-slate-600">
                                        {company.location && (
                                            <div className="flex items-center gap-2">
                                                <MapPin size={16} className="text-[#004A96] flex-shrink-0" />
                                                <span>{company.location}</span>
                                            </div>
                                        )}
                                        <div className="flex items-center gap-2">
                                            <Building size={16} className="text-teal-600 flex-shrink-0" />
                                            <span>
                                                Hall: <span className="font-medium text-slate-800">{company.hall || 'Not specified'}</span>
                                            </span>
                                        </div>
                                    </div>

                                    {/* Sector Tags */}
                                    <div className="mb-6">
                                        <div className="flex flex-wrap gap-2">
                                            {company.sector.map((sector: string, index: number) => (
                                                <span
                                                    key={index}
                                                    className="bg-teal-50 text-teal-800 border border-teal-200/80 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium"
                                                >
                                                    {sector}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Contact & Social */}
                                    {(company.website || company.linkedin || company.twitter || company.facebook || company.instagram) && (
                                        <div className="flex flex-wrap items-center gap-2.5 pt-5 border-t border-slate-100">
                                            {company.website && (
                                                <a
                                                    href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-[#004A96] hover:bg-white hover:border-[#004A96]/30 hover:shadow-xs transition-all"
                                                >
                                                    <Globe size={16} />
                                                    <span>Visit Website</span>
                                                </a>
                                            )}
                                            {company.linkedin && (
                                                <a
                                                    href={company.linkedin.startsWith('http') ? company.linkedin : `https://${company.linkedin}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="LinkedIn"
                                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-[#0A66C2] hover:bg-white hover:border-[#0A66C2]/30 hover:shadow-xs transition-all"
                                                >
                                                    <Linkedin size={16} />
                                                    <span>LinkedIn</span>
                                                </a>
                                            )}
                                            {company.twitter && (
                                                <a
                                                    href={company.twitter.startsWith('http') ? company.twitter : `https://${company.twitter}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="Twitter"
                                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-sky-600 hover:bg-white hover:border-sky-300 hover:shadow-xs transition-all"
                                                >
                                                    <Twitter size={16} />
                                                    <span>Twitter</span>
                                                </a>
                                            )}
                                            {company.facebook && (
                                                <a
                                                    href={company.facebook.startsWith('http') ? company.facebook : `https://${company.facebook}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="Facebook"
                                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-blue-600 hover:bg-white hover:border-blue-300 hover:shadow-xs transition-all"
                                                >
                                                    <Facebook size={16} />
                                                    <span>Facebook</span>
                                                </a>
                                            )}
                                            {company.instagram && (
                                                <a
                                                    href={company.instagram.startsWith('http') ? company.instagram : `https://${company.instagram}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    aria-label="Instagram"
                                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-50 text-sm font-medium text-pink-600 hover:bg-white hover:border-pink-300 hover:shadow-xs transition-all"
                                                >
                                                    <Instagram size={16} />
                                                    <span>Instagram</span>
                                                </a>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* TABS */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                        {[
                            { id: 'about', label: 'About', icon: Building },
                            { id: 'products', label: 'Products', icon: Package },
                            { id: 'brochures', label: 'Brochures', icon: File }
                        ].map((tab) => {
                            const Icon = tab.icon;
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id as any)}
                                    className={`px-4 py-2.5 sm:px-5 sm:py-3 rounded-xl font-semibold border flex items-center gap-2 transition-all ${isActive
                                            ? 'bg-[#004A96] text-white border-[#004A96] shadow-sm'
                                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                                        } text-sm sm:text-base`}
                                >
                                    <Icon size={17} className="flex-shrink-0" />
                                    <span>{tab.label}</span>
                                </button>
                            );
                        })}
                        <button
                            onClick={handleConnectClick}
                            className="sm:ml-auto px-5 py-2.5 sm:py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#004A96] to-[#0066CC] rounded-xl hover:from-[#003875] hover:to-[#004A96] transition-all duration-200 shadow-sm hover:shadow-md flex items-center gap-2"
                        >
                            <MessageCircle size={17} />
                            <span>Book Appointment</span>
                        </button>
                    </div>
                </div>

                {/* CONTENT AREA - Keep the same as before */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
                    {/* ABOUT TAB */}
                    {activeTab === 'about' && (
                        <div className="space-y-6">
                            <div className="bg-white rounded-2xl p-6 sm:p-8 border shadow-sm">
                                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">Company Overview</h2>
                                {company.description?.trim() ? (
                                    <BlogContent content={company.description || ''} />
                                ) : (
                                    <p className="text-gray-700 leading-relaxed text-sm sm:text-base">
                                        Company overview has not been provided yet.
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Location Details Card */}
                                <div className="bg-white rounded-2xl p-6 border shadow-sm">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Location Details</h3>
                                    <ul className="space-y-3">
                                        <li className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-green-50 rounded-lg flex items-center justify-center flex-shrink-0">
                                                <Building size={20} className="text-green-600" />
                                            </div>
                                            <div>
                                                <p className="text-sm text-gray-500">Hall</p>
                                                <p className="font-medium text-gray-900">{company.hall || 'Not specified'}</p>
                                            </div>
                                        </li>
                                        <li className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center flex-shrink-0">
                                                <Users size={20} className="text-purple-600" />
                                            </div>
                                            <div>
                                                <p className="text-sm text-gray-500">Stand Number</p>
                                                <p className="font-medium text-gray-900">{company.standNumber}</p>
                                            </div>
                                        </li>
                                        {company.location && (
                                            <li className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-[#E8F1F8] rounded-lg flex items-center justify-center flex-shrink-0">
                                                    <MapPin size={20} className="text-[#004A96]" />
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-500">Location</p>
                                                    <p className="font-medium text-gray-900">{company.location}</p>
                                                </div>
                                            </li>
                                        )}
                                        {company.fullAddress && (
                                            <li className="flex items-start gap-3 pt-2 border-t mt-2">
                                                <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                                                    <MapPin size={20} className="text-orange-600" />
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-500">Company Address</p>
                                                    <p className="font-medium text-gray-900">{company.fullAddress}</p>
                                                </div>
                                            </li>
                                        )}
                                    </ul>
                                </div>

                                {/* Sectors & Specialties Card */}
                                <div className="bg-white rounded-2xl p-6 border shadow-sm">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Sectors & Specialties</h3>
                                    <div className="flex flex-wrap gap-2">
                                        {company.sector.map((sector: string, index: number) => (
                                            <span
                                                key={index}
                                                className="bg-gray-100 text-gray-800 px-3 py-2 rounded-lg text-sm"
                                            >
                                                {sector}
                                            </span>
                                        ))}
                                    </div>

                                    {/* Contact Person */}
                                    {company.contactPerson && (company.contactPerson.name || company.contactPerson.email || company.contactPerson.phone) && (
                                        <div className="mt-6 pt-4 border-t">
                                            <h4 className="font-semibold text-gray-900 mb-3">Contact Person</h4>
                                            <div className="space-y-2">
                                                {company.contactPerson.name && (
                                                    <p className="text-sm text-gray-700">
                                                        <span className="font-medium">Name:</span> {company.contactPerson.name}
                                                    </p>
                                                )}
                                                {company.contactPerson.jobTitle && (
                                                    <p className="text-sm text-gray-700">
                                                        <span className="font-medium">Title:</span> {company.contactPerson.jobTitle}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* PRODUCTS TAB - Keep as is */}
                    {activeTab === 'products' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {productsLoading ? (
                                <div role="status" className="col-span-full flex items-center justify-center gap-2 py-12 text-gray-500">
                                    <Loader2 size={20} className="animate-spin" /> Loading products...
                                </div>
                            ) : productsError ? (
                                <div role="alert" className="col-span-full rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center text-red-700">
                                    Could not load products. Please try again.
                                    <button type="button" onClick={() => window.location.reload()} className="ml-2 font-semibold underline">Retry</button>
                                </div>
                            ) : products.length > 0 ? (
                                products.map((product) => (
                                    <div key={product.id} className="bg-white rounded-2xl p-6 border shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex justify-center mb-4">
                                            <div className={`w-20 h-20 sm:w-24 sm:h-24 ${getLogoColor(company.countryCode)} rounded-xl flex items-center justify-center`}>
                                                {product.imageUrl && (
                                                    <img src={product.imageUrl} alt={product.title || product.name} loading="lazy" className="h-full w-full object-contain" />
                                                )}
                                                {!product.imageUrl && <div className="text-2xl font-bold text-gray-600">
                                                    {(company.company || company.name).substring(0, 2).toUpperCase()}
                                                </div>}
                                            </div>
                                        </div>
                                        <h3 className="text-lg font-semibold text-gray-900 mb-3 text-center">
                                            {product.title || product.name}
                                        </h3>
                                        <p className="text-gray-600 text-center text-sm sm:text-base">
                                            {product.description || `${company.company || company.name} services`}
                                        </p>
                                        {product.category && (
                                            <p className="mt-3 text-center text-sm text-gray-500">{product.category}</p>
                                        )}
                                        {product.specifications && Object.keys(product.specifications).length > 0 && (
                                            <dl className="mt-3 space-y-1 border-t pt-3 text-left text-xs">
                                                {Object.entries(product.specifications).slice(0, 6).map(([key, value]) => (
                                                    <div key={key} className="flex justify-between gap-3">
                                                        <dt className="text-gray-500">{key}</dt>
                                                        <dd className="text-right text-gray-700">{String(value)}</dd>
                                                    </div>
                                                ))}
                                            </dl>
                                        )}
                                        {product.price && (
                                            <div className="mt-3 text-center">
                                                <span className="inline-block bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                                                    {product.price}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-full text-center py-12">
                                    <Package size={48} className="text-gray-300 mx-auto mb-4" />
                                    <p className="text-gray-500">No products available</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* BRANDS TAB - Keep as is */}
                    {activeTab === 'brands' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {brandsLoading ? (
                                <div role="status" className="col-span-full flex items-center justify-center gap-2 py-12 text-gray-500">
                                    <Loader2 size={20} className="animate-spin" /> Loading brands...
                                </div>
                            ) : brandsError ? (
                                <div role="alert" className="col-span-full rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center text-red-700">
                                    Could not load brands. Please try again.
                                    <button type="button" onClick={() => window.location.reload()} className="ml-2 font-semibold underline">Retry</button>
                                </div>
                            ) : brands.length > 0 ? (
                                brands.map((brand, index) => (
                                    <div key={index} className="bg-white rounded-2xl p-6 border shadow-sm hover:shadow-md transition-shadow">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-14 h-14 sm:w-16 sm:h-16 ${getLogoColor(company.countryCode)} rounded-lg flex items-center justify-center flex-shrink-0`}>
                                                {brand.logoUrl ? (
                                                    <img src={brand.logoUrl} alt={brand.name} loading="lazy" className="h-full w-full rounded-lg object-contain" />
                                                ) : (
                                                    <div className="text-lg font-bold text-gray-600">
                                                        {brand.name?.substring(0, 2).toUpperCase() || (company.company || company.name).substring(0, 2).toUpperCase()}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="text-lg font-semibold text-gray-900 truncate">{brand.name || company.company || company.name}</h3>
                                                {brand.description && (
                                                    <p className="text-gray-600 text-sm mt-1 line-clamp-2">{brand.description}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="col-span-full text-center py-12">
                                    <Tag size={48} className="text-gray-300 mx-auto mb-4" />
                                    <p className="text-gray-500">No brands available</p>
                                </div>
                            )}
                        </div>
                    )}

                    {/* BROCHURES TAB - Keep as is */}
                    {activeTab === 'brochures' && (
                        <div className="bg-white rounded-2xl border overflow-hidden">
                            {brochuresLoading ? (
                                <div role="status" className="flex items-center justify-center gap-2 py-12 text-gray-500">
                                    <Loader2 size={20} className="animate-spin" /> Loading brochures...
                                </div>
                            ) : brochuresError ? (
                                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-6 py-8 text-center text-red-700">
                                    Could not load brochures. Please try again.
                                    <button type="button" onClick={() => window.location.reload()} className="ml-2 font-semibold underline">Retry</button>
                                </div>
                            ) : brochures.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="p-4 text-left text-gray-700 font-semibold">Brochure</th>
                                                <th className="p-4 text-left text-gray-700 font-semibold hidden sm:table-cell">Description</th>
                                                <th className="p-4 text-left text-gray-700 font-semibold">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {brochures.map((brochure) => {
                                                const brochureUrl = brochure.fileUrl || brochure.url;
                                                const brochureName = brochure.name || brochure.title || 'Brochure';

                                                return (
                                                    <tr key={brochure.id} className="border-t hover:bg-gray-50">
                                                        <td className="p-4">
                                                            <div className="flex items-center gap-3">
                                                                <div className="w-12 h-16 bg-gray-100 border rounded-lg flex items-center justify-center flex-shrink-0">
                                                                    <File size={20} className="text-gray-400" />
                                                                </div>
                                                                <div className="min-w-0">
                                                                    <p className="font-medium text-gray-900 truncate">{brochureName}</p>
                                                                    <p className="text-sm text-gray-600 mt-1 sm:hidden">{brochure.description}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="p-4 hidden sm:table-cell">
                                                            <p className="text-gray-600">{brochure.description || 'No description available'}</p>
                                                        </td>
                                                        <td className="p-4">
                                                            {brochureUrl ? (
                                                                <div className="flex flex-col sm:flex-row gap-2">
                                                                    <a
                                                                        href={brochureUrl}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="px-3 py-2 bg-[#004A96] text-white rounded-lg text-sm font-medium hover:bg-[#003875] transition-colors flex items-center justify-center gap-2"
                                                                    >
                                                                        <Eye size={16} /> View
                                                                    </a>
                                                                    <a
                                                                        href={brochureUrl}
                                                                        download={brochureName}
                                                                        className="px-3 py-2 bg-[#004A96] text-white rounded-lg text-sm font-medium hover:bg-[#003875] transition-colors flex items-center justify-center gap-2"
                                                                    >
                                                                        <Download size={16} /> Download
                                                                    </a>
                                                                </div>
                                                            ) : (
                                                                <span className="text-sm text-gray-500">No file available</span>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <File size={48} className="text-gray-300 mx-auto mb-4" />
                                    <p className="text-gray-500">No brochures available</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* BOTTOM NAVIGATION */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
                    <div className="bg-white rounded-2xl p-6 border shadow-sm">
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={handlePrevious}
                                    className="px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 text-gray-700 bg-gray-100 hover:bg-gray-200"
                                >
                                    <ChevronLeft size={16} />
                                    <span className="hidden sm:inline">Previous</span>
                                </button>

                                <Link
                                    href="/exhibition-directory"
                                    className="px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 text-gray-700 bg-gray-100 hover:bg-gray-200"
                                >
                                    <span>Back to List</span>
                                </Link>

                                <button
                                    onClick={handleNext}
                                    className="px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 text-gray-700 bg-gray-100 hover:bg-gray-200"
                                >
                                    <span className="hidden sm:inline">Next</span>
                                    <ChevronRight size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <VisitorRegistrationForm
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                companyName={company.company || company.name}
            />
        </div>
    );
}
