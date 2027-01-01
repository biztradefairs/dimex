'use client';

import { useCallback, useEffect, useState } from 'react';
import { BellAlertIcon, CalendarDaysIcon, CheckCircleIcon, ClockIcon, ExclamationTriangleIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { dashboardAPI } from '@/lib/api/exhibitors';
import { formatINR, formatPhaseDate, type StallPayment } from '@/lib/stallPayment';

type PaymentData = StallPayment & { boothNumber?: string; company?: string };

export default function PaymentRemaindersPage() {
  const [data, setData] = useState<PaymentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showReminderPopup, setShowReminderPopup] = useState(false);

  const load = useCallback(() => {
    dashboardAPI
      .getPayment()
      .then((res) => {
        setData(res);
        const finalAmt = res?.finalAmount || 0;
        const paidAmt = res?.amountPaid || 0;
        const remAmt = res?.remainingAmount ?? Math.max(0, finalAmt - paidAmt);
        if (remAmt > 0) {
          setShowReminderPopup(true);
        }
      })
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payment Remainders</h1>
          <p className="mt-1 text-sm text-gray-500">
            Remaining balance and due date for your stall payment.
          </p>
        </div>
        {remainingAmount > 0 && (
          <button
            type="button"
            onClick={() => setShowReminderPopup(true)}
            className={`inline-flex w-fit items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition-colors ${
              isOverdue
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-amber-500 text-white hover:bg-amber-600'
            }`}
          >
            <BellAlertIcon className="h-4 w-4" />
            View Reminder
          </button>
        )}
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

      {/* Payment Reminder Popup Notification */}
      {showReminderPopup && remainingAmount > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setShowReminderPopup(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    isOverdue ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'
                  }`}
                >
                  <BellAlertIcon className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    {isOverdue ? 'Overdue Payment Reminder' : 'Payment Reminder'}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {data?.company || 'Exhibitor'} {data?.boothNumber ? `· Booth ${data.boothNumber}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReminderPopup(false)}
                aria-label="Close reminder"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-4 text-sm text-gray-600">
              {isOverdue
                ? 'Your remaining stall payment is overdue. Please complete the balance payment at the earliest.'
                : 'This is a reminder to complete your remaining stall payment on or before the due date.'}
            </p>

            <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Remaining Amount</span>
                <span className={`text-lg font-bold ${isOverdue ? 'text-red-600' : 'text-blue-700'}`}>
                  {formatINR(remainingAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Due Date</span>
                <span className="font-semibold text-gray-900">
                  {dueDate ? formatPhaseDate(dueDate) : 'Date not set'}
                </span>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowReminderPopup(false)}
                className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
