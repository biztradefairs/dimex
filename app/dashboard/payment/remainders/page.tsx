'use client';

import { useCallback, useEffect, useState } from 'react';
import { CalendarDaysIcon, CheckCircleIcon, ClockIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { dashboardAPI } from '@/lib/api/exhibitors';
import { formatINR, formatPhaseDate, type StallPayment } from '@/lib/stallPayment';

type PaymentData = StallPayment & { boothNumber?: string; company?: string };

export default function PaymentRemaindersPage() {
  const [data, setData] = useState<PaymentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    dashboardAPI
      .getPayment()
      .then(setData)
      .catch((err) => setError(err.message || 'Failed to load payment remainders'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="py-16 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-b-2 border-blue-600" />
        <p className="mt-3 text-gray-600">Loading payment remainders...</p>
      </div>
    );
  }

  if (error) {
    return <div className="rounded-lg bg-red-50 p-4 text-red-700">{error}</div>;
  }

  const finalAmount = data?.finalAmount || 0;
  const amountPaid = data?.amountPaid || 0;
  const remainingAmount = data?.remainingAmount ?? Math.max(0, finalAmount - amountPaid);
  const dueDate = data?.remainingDueDate || '';
  const isPaid = finalAmount > 0 && remainingAmount <= 0;
  const isOverdue =
    remainingAmount > 0 &&
    Boolean(dueDate) &&
    new Date(dueDate).getTime() < new Date().setHours(0, 0, 0, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Payment Remainders</h1>
        <p className="mt-1 text-sm text-gray-500">
          Remaining balance and due date for your stall payment.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Final amount</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{formatINR(finalAmount)}</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Amount Paid</p>
          <p className="mt-2 text-2xl font-bold text-green-700">{formatINR(amountPaid)}</p>
        </div>
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Remaining Amount</p>
          <p className="mt-2 text-2xl font-bold text-blue-700">{formatINR(remainingAmount)}</p>
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Remaining Payment Reminder</h2>
            <p className="mt-1 text-sm text-gray-500">
              {isPaid
                ? 'Your stall payment has been completed in full.'
                : 'Please complete the remaining balance on or before the due date.'}
            </p>
          </div>
          {isPaid ? (
            <span className="inline-flex w-fit items-center rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
              <CheckCircleIcon className="mr-1 h-4 w-4" />
              Paid
            </span>
          ) : isOverdue ? (
            <span className="inline-flex w-fit items-center rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">
              <ExclamationTriangleIcon className="mr-1 h-4 w-4" />
              Overdue
            </span>
          ) : (
            <span className="inline-flex w-fit items-center rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              <ClockIcon className="mr-1 h-4 w-4" />
              Pending
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <p className="text-xs text-gray-500">Remaining Amount</p>
            <p className="mt-1 text-lg font-bold text-gray-900">{formatINR(remainingAmount)}</p>
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <p className="flex items-center gap-2 text-xs text-gray-500">
              <CalendarDaysIcon className="h-4 w-4" />
              Remaining Amount Due Date
            </p>
            <p className="mt-1 font-medium text-gray-900">
              {dueDate ? formatPhaseDate(dueDate) : 'Date not set'}
            </p>
          </div>
          <div className="rounded-lg bg-slate-50 px-4 py-3">
            <p className="flex items-center gap-2 text-xs text-gray-500">
              <CalendarDaysIcon className="h-4 w-4" />
              Last Payment Date
            </p>
            <p className="mt-1 font-medium text-gray-900">
              {data?.paymentDate ? formatPhaseDate(data.paymentDate) : 'Not recorded'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
