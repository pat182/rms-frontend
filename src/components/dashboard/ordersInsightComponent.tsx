
import {
    Activity,
    CheckCircle2,
    Clock3,
    ShoppingBag,
    TrendingUp,
    XCircle,
} from "lucide-react";
import { TableLoader } from "../globals/tableLoader";
import { OrdersInsightsComponentProps } from "../../types/dashboard";
import { formatCurrency } from "../../utils/helper";

export default function OrderInsightsComponent({
    isChartLoading,
    orderInsights,
    insightError,
}: OrdersInsightsComponentProps) {

    return (
        insightError ? (
            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 xl:col-span-2">
                 <p className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">{insightError}</p>
            </section>
        ) : (
            <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 xl:col-span-2">
                <div className="mb-5 flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-bold text-slate-800">
                            Order Insights
                        </h3>

                        <p className="mt-0.5 text-xs text-slate-500">
                            Performance for the selected period
                        </p>
                    </div>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                        <TrendingUp size={19} />
                    </div>
                </div>

                {isChartLoading ? (
                    <div className="flex min-h-[340px] items-center justify-center">
                        <TableLoader />
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Revenue */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-sm font-semibold text-slate-500">
                                        Total Revenue
                                    </p>

                                    <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                                        ₱{formatCurrency(orderInsights.revenue)}
                                    </p>

                                    <p className="mt-2 text-xs text-slate-400">
                                        Revenue generated during this period
                                    </p>
                                </div>

                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-100 bg-emerald-50 text-emerald-600">
                                    <TrendingUp size={20} />
                                </div>
                            </div>

                            <div className="mt-5 border-t border-slate-100 pt-3">
                                <div className="flex items-center gap-2 text-xs font-medium text-emerald-600">
                                    <Activity size={14} />
                                    <span>Revenue overview</span>
                                </div>
                            </div>
                        </div>

                        {/* Average Order Value */}
                        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                        Average Order Value
                                    </p>

                                    <p className="mt-2 text-xl font-bold tabular-nums text-slate-800">
                                        ₱{formatCurrency(orderInsights.average_order_value)}
                                    </p>
                                </div>

                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                                    <ShoppingBag size={19} />
                                </div>
                            </div>
                        </div>

                        {/* Order Status Metrics */}
                        <div className="grid grid-cols-2 gap-3">
                            {/* Completed */}
                            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 transition hover:border-emerald-200">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-semibold text-emerald-700">
                                        Completed
                                    </p>

                                    <CheckCircle2
                                        size={18}
                                        className="text-emerald-600"
                                    />
                                </div>

                                <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-800">
                                    {orderInsights.completed}
                                </p>
                            </div>

                            {/* Preparing */}
                            <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 transition hover:border-blue-200">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-semibold text-blue-700">
                                        Preparing
                                    </p>

                                    <Clock3
                                        size={18}
                                        className="text-blue-600"
                                    />
                                </div>

                                <p className="mt-3 text-2xl font-bold tabular-nums text-blue-800">
                                    {orderInsights.preparing}
                                </p>
                            </div>

                            {/* Pending */}
                            <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4 transition hover:border-amber-200">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-semibold text-amber-700">
                                        Pending
                                    </p>

                                    <Clock3
                                        size={18}
                                        className="text-amber-600"
                                    />
                                </div>

                                <p className="mt-3 text-2xl font-bold tabular-nums text-amber-800">
                                    {orderInsights.pending}
                                </p>
                            </div>

                            {/* Canceled */}
                            <div className="rounded-xl border border-red-100 bg-red-50/60 p-4 transition hover:border-red-200">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-semibold text-red-700">
                                        Canceled
                                    </p>

                                    <XCircle
                                        size={18}
                                        className="text-red-500"
                                    />
                                </div>

                                <p className="mt-3 text-2xl font-bold tabular-nums text-red-700">
                                    {orderInsights.canceled}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </section>
        )
    );
}
