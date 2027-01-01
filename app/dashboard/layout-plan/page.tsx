'use client';

import { useEffect, useState } from 'react';
import { authAPI } from '@/lib/api/exhibitors';
import {
  getExhibitorLayoutPlan,
  isPdfLayoutPlan,
  type ExhibitorLayoutPlanInfo,
} from '@/lib/exhibitorLayoutPlan';

export default function ExhibitorLayoutPlanPage() {
  const [layoutPlan, setLayoutPlan] = useState<ExhibitorLayoutPlanInfo | null>(null);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [pdfPreviewFailed, setPdfPreviewFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    authAPI
      .getProfile()
      .then((profile) => {
        setLayoutPlan(getExhibitorLayoutPlan(profile));
      })
      .catch((err) => {
        setError(err?.message || 'Failed to load layout plan');
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!layoutPlan || !isPdfLayoutPlan(layoutPlan)) {
      setPdfPreviewUrl(null);
      setPdfPreviewFailed(false);
      return;
    }
    let active = true;
    let objectUrl: string | null = null;
    setPdfPreviewFailed(false);
    fetch(layoutPlan.url)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('Failed to load PDF'))))
      .then((blob) => {
        if (!active) return;
        const pdfBlob = new Blob([blob], { type: 'application/pdf' });
        objectUrl = URL.createObjectURL(pdfBlob);
        setPdfPreviewUrl(objectUrl);
      })
      .catch(() => {
        if (active) {
          setPdfPreviewUrl(null);
          setPdfPreviewFailed(true);
        }
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [layoutPlan]);

  const handleDownload = async () => {
    if (!layoutPlan) return;
    setDownloading(true);
    try {
      const res = await fetch(layoutPlan.url);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = layoutPlan.name || 'layout-plan';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      window.open(layoutPlan.url, '_blank', 'noopener,noreferrer');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-b-2 border-blue-600" />
        <p className="mt-3 text-gray-600">Loading layout plan...</p>
      </div>
    );
  }

  if (error) {
    return <div className="rounded-lg bg-red-50 p-4 text-red-700">{error}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Layout Plan</h1>
        <p className="mt-1 text-sm text-gray-500">
          View and download the booth layout plan assigned to your company.
        </p>
      </div>

      {layoutPlan ? (
        <div className="rounded-xl border border-blue-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Your Assigned Layout Plan</h2>
              <p className="text-xs text-gray-500">{layoutPlan.name}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={pdfPreviewUrl || layoutPlan.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Open
              </a>
              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={downloading}
                className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
              >
                {downloading ? 'Downloading...' : 'Download'}
              </button>
            </div>
          </div>
          {isPdfLayoutPlan(layoutPlan) ? (
            pdfPreviewUrl ? (
              <iframe
                src={pdfPreviewUrl}
                title={layoutPlan.name}
                className="h-[640px] w-full rounded-lg border border-gray-200"
              />
            ) : pdfPreviewFailed ? (
              <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-10 text-center text-sm text-gray-600">
                Could not load inline PDF preview. Click{' '}
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  className="font-medium text-blue-600 hover:underline"
                >
                  Download
                </button>{' '}
                to view {layoutPlan.name}.
              </div>
            ) : (
              <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 text-sm text-gray-500">
                Loading PDF preview...
              </div>
            )
          ) : layoutPlan.mimeType?.startsWith('image/') ||
            /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(layoutPlan.url) ? (
            <img
              src={layoutPlan.url}
              alt={layoutPlan.name}
              className="max-h-[640px] w-full rounded-lg border border-gray-200 bg-gray-50 object-contain"
            />
          ) : (
            <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-10 text-center text-sm text-gray-600">
              Preview is not available for this file format. Click{' '}
              <button
                type="button"
                onClick={() => void handleDownload()}
                className="font-medium text-blue-600 hover:underline"
              >
                Download
              </button>{' '}
              to view {layoutPlan.name}.
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900">No Layout Plan Uploaded Yet</h2>
          <p className="mt-1 text-sm text-gray-500">
            Your assigned booth layout plan will appear here once the admin uploads it.
          </p>
        </div>
      )}
    </div>
  );
}
