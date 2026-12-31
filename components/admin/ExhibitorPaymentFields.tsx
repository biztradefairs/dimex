"use client"

import { calculateStallPayment, formatINR } from "@/lib/stallPayment"

export type PaymentFormValue = {
  stallCost: string
  gstPercent: string
  discount: string
  amountPaid: string
  paymentDate: string
  remainingDueDate: string
}

export const defaultPaymentFormValue: PaymentFormValue = {
  stallCost: "",
  gstPercent: "18",
  discount: "",
  amountPaid: "",
  paymentDate: "",
  remainingDueDate: "",
}

type Props = {
  value: PaymentFormValue
  onChange: (value: PaymentFormValue) => void
}

export default function ExhibitorPaymentFields({ value, onChange }: Props) {
  const calculated = calculateStallPayment({
    stallCost: value.stallCost,
    discount: value.discount,
    gstPercent: value.gstPercent || "18",
    amountPaid: value.amountPaid,
    paymentDate: value.paymentDate,
    remainingDueDate: value.remainingDueDate,
  })

  const update = (patch: Partial<PaymentFormValue>) => {
    onChange({ ...value, ...patch })
  }

  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-6 pb-4 border-b">
        Stall Cost & Payment Details
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Stall Cost (INR)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={value.stallCost}
            onChange={(e) => update({ stallCost: e.target.value })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            placeholder="0.00"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">GST (%)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={value.gstPercent}
            onChange={(e) => update({ gstPercent: e.target.value })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Discount (INR)</label>
          <input
            type="number"
            min="0"
            step="0.01"
            value={value.discount}
            onChange={(e) => update({ discount: e.target.value })}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            placeholder="0.00"
          />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-lg bg-slate-50 p-4">
          <p className="text-xs text-slate-500">Stall cost − discount</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{formatINR(calculated.afterDiscount)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-4">
          <p className="text-xs text-slate-500">GST ({calculated.gstPercent}%)</p>
          <p className="mt-1 text-lg font-semibold text-slate-900">{formatINR(calculated.gstAmount)}</p>
        </div>
        <div className="rounded-lg bg-blue-50 p-4 md:col-span-2">
          <p className="text-xs text-blue-700">Final amount</p>
          <p className="mt-1 text-2xl font-bold text-blue-800">{formatINR(calculated.finalAmount)}</p>
        </div>
      </div>

      <div className="mt-8 pt-6 border-t">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Payment Tracking</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Amount Paid (INR)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={value.amountPaid}
              onChange={(e) => update({ amountPaid: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              placeholder="0.00"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date of Payment
            </label>
            <input
              type="date"
              value={value.paymentDate}
              onChange={(e) => update({ paymentDate: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Remaining Amount (INR)
            </label>
            <div className="w-full px-4 py-3 border border-gray-200 bg-slate-50 rounded-lg font-semibold text-slate-900">
              {formatINR(calculated.remainingAmount)}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Remaining Amount Due Date
            </label>
            <input
              type="date"
              value={value.remainingDueDate}
              onChange={(e) => update({ remainingDueDate: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
