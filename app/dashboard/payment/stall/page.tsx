'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarDaysIcon, CheckCircleIcon, ClockIcon, CreditCardIcon } from '@heroicons/react/24/outline';
import { dashboardAPI } from '@/lib/api/exhibitors';
import { formatINR, formatPhaseDate, type StallPayment } from '@/lib/stallPayment';

type PaymentData = StallPayment & { boothNumber?: string; company?: string; boothType?: string; size?: string };

export default function StallPaymentPage() {
  const [data, setData] = useState<PaymentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    dashboardAPI
      .getPayment()
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load stall payment'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-b-2 border-blue-600" />
        <p className="mt-3 text-gray-600">Loading stall payment...</p>
      </div>
    );
  }

  if (error) {
    return <div className="rounded-lg bg-red-50 p-4 text-red-700">{error}</div>;
  }

  const finalAmount = data?.finalAmount || 0;
  const amountPaid = data?.amountPaid || 0;
  const remainingAmount = data?.remainingAmount ?? Math.max(0, finalAmount - amountPaid);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Stall Payment</h1>
        <p className="mt-1 text-sm text-gray-500">
          View your stall cost breakdown, paid amount, and remaining payment due date.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Stall Cost</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatINR(data?.stallCost || 0)}</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Discount</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatINR(data?.discount || 0)}</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">GST ({data?.gstPercent || 18}%)</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatINR(data?.gstAmount || 0)}</p>
        </div>
        <div className="rounded-xl bg-blue-600 p-5 text-white shadow-sm">
          <p className="text-sm text-blue-100">Final Amount</p>
          <p className="mt-2 text-2xl font-bold">{formatINR(finalAmount)}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl bg-white shadow-sm">
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 className="flex items-center gap-2 font-semibold text-gray-900">
            <CreditCardIcon className="h-5 w-5 text-blue-600" />
            Amount breakdown
          </h2>
        </div>
        <div className="divide-y divide-gray-100 px-6">
          <div className="flex justify-between py-3 text-sm">
            <span className="text-gray-500">Booth number</span>
            <span className="font-medium text-gray-900">{data?.boothNumber || '—'}</span>
          </div>
          <div className="flex justify-between py-3 text-sm">
            <span className="text-gray-500">Stall type</span>
            <span className="font-medium text-gray-900">
              {data?.boothType === 'shell-space'
                ? 'Shell space'
                : data?.boothType === 'raw-space'
                  ? 'Raw space'
                  : data?.boothType || '—'}
            </span>
          </div>
          <div className="flex justify-between py-3 text-sm">
            <span className="text-gray-500">Stall cost</span>
            <span className="font-medium text-gray-900">{formatINR(data?.stallCost || 0)}</span>
          </div>
          <div className="flex justify-between py-3 text-sm">
            <span className="text-gray-500">Discount</span>
            <span className="font-medium text-gray-900">- {formatINR(data?.discount || 0)}</span>
          </div>
          <div className="flex justify-between py-3 text-sm">
            <span className="text-gray-500">Stall cost − discount</span>
            <span className="font-medium text-gray-900">{formatINR(data?.afterDiscount || 0)}</span>
          </div>
          <div className="flex justify-between py-3 text-sm">
            <span className="text-gray-500">GST ({data?.gstPercent || 18}%)</span>
            <span className="font-medium text-gray-900">{formatINR(data?.gstAmount || 0)}</span>
          </div>
          <div className="flex justify-between py-4 text-base font-semibold">
            <span className="text-gray-900">Final amount</span>
            <span className="text-blue-700">{formatINR(finalAmount)}</span>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-gray-900">Payment Details</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg bg-green-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-green-700">
              <CheckCircleIcon className="h-4 w-4" />
              Amount Paid
            </p>
            <p className="mt-2 text-lg font-bold text-green-800">{formatINR(amountPaid)}</p>
          </div>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
              <CalendarDaysIcon className="h-4 w-4" />
              Payment Paid Date
            </p>
            <p className="mt-2 text-base font-semibold text-gray-900">
              {data?.paymentDate ? formatPhaseDate(data.paymentDate) : 'Not recorded'}
            </p>
          </div>

          <div className="rounded-lg bg-amber-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <ClockIcon className="h-4 w-4" />
              Remaining Amount
            </p>
            <p className="mt-2 text-lg font-bold text-amber-800">{formatINR(remainingAmount)}</p>
          </div>

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
              <CalendarDaysIcon className="h-4 w-4" />
              Remaining Amount Due Date
            </p>
            <p className="mt-2 text-base font-semibold text-gray-900">
              {data?.remainingDueDate ? formatPhaseDate(data.remainingDueDate) : 'Date not set'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
