// app/dashboard/components/QuickActions.tsx
import {
  PencilSquareIcon,
  DocumentTextIcon,
  CreditCardIcon,
  MapIcon,
  QuestionMarkCircleIcon,
  UserCircleIcon,
  ArrowUpRightIcon,
} from "@heroicons/react/24/outline";
import { useRouter } from "next/navigation";

export default function QuickActions() {
  const router = useRouter();

  const actions = [
    {
      title: "Update Profile",
      description: "Edit company information",
      icon: PencilSquareIcon,
      color: "bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white",
      onClick: () => router.push('/dashboard/exhibitor')
    },
    {
      title: "View Invoices",
      description: "Check and pay invoices",
      icon: CreditCardIcon,
      color: "bg-green-50 text-green-600 group-hover:bg-green-600 group-hover:text-white",
      onClick: () => router.push('/dashboard/invoice')
    },
    {
      title: "Stall Layout",
      description: "View your stall location",
      icon: MapIcon,
      color: "bg-purple-50 text-purple-600 group-hover:bg-purple-600 group-hover:text-white",
      onClick: () => router.push('/dashboard/layout')
    },
    {
      title: "Requirements",
      description: "Submit additional requests",
      icon: DocumentTextIcon,
      color: "bg-orange-50 text-orange-600 group-hover:bg-orange-600 group-hover:text-white",
      onClick: () => router.push('/dashboard/requirements')
    },
    {
      title: "Manual",
      description: "Event guidelines",
      icon: QuestionMarkCircleIcon,
      color: "bg-slate-100 text-slate-600 group-hover:bg-slate-700 group-hover:text-white",
      onClick: () => router.push('/dashboard/manual')
    },
    {
      title: "Support",
      description: "Get help",
      icon: UserCircleIcon,
      color: "bg-red-50 text-red-600 group-hover:bg-red-600 group-hover:text-white",
      onClick: () => router.push('/contact-us')
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {actions.map((action) => (
        <button
          key={action.title}
          type="button"
          onClick={action.onClick}
          className="group relative flex items-start gap-3.5 p-4 bg-white border border-gray-200 rounded-xl text-left transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-md hover:border-blue-200 hover:bg-blue-50/30 active:translate-y-0"
        >
          <div className={`p-2.5 rounded-xl transition-all duration-200 group-hover:scale-110 ${action.color}`}>
            <action.icon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <h4 className="font-semibold text-sm text-gray-900 group-hover:text-blue-700 transition-colors">
                {action.title}
              </h4>
              <ArrowUpRightIcon className="h-3.5 w-3.5 text-gray-400 opacity-0 -translate-x-1 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:text-blue-600" />
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{action.description}</p>
          </div>
        </button>
      ))}
    </div>
  );
}
