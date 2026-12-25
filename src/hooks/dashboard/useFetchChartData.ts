import { useEffect } from "react";
import { EMPTY_ORDER_INSIGHTS, OrderChartItem, UseOrderFetchChartDataProps } from "../../types/dashboard";
import { getChartOrders } from "../../api/dashboard";
import { getApiErrorMessage } from "../../api/utils";

export function useFetchChartData({
    dateRange,
    selectedRestaurantId,
    setChartData,
    setTotalOrders,
    setOrderInsights,
    setChartError,
    setIsChartLoading,
    setInsightError,
}: UseOrderFetchChartDataProps){
    
    useEffect(() => {
        let cancelled = false;
        const fetchChartData = async () => {
            if (!dateRange) {
                setChartData([]);
                setTotalOrders(0);
                setOrderInsights(EMPTY_ORDER_INSIGHTS);
                setChartError("");
                setIsChartLoading(false);
                return;
            }

            setIsChartLoading(true);
            setChartError("");

            try {
                const response = await getChartOrders(dateRange);

                if (!response.ok) {
                    throw new Error(await getApiErrorMessage(response));
                }

                const result = await response.json();

                if (cancelled) return;

                const formattedChartData: OrderChartItem[] = Array.from(
                    { length: 24 },
                    (_, hour) => ({
                        hour,
                        time: new Date(
                            2000,
                            0,
                            1,
                            hour,
                        ).toLocaleTimeString([], {
                            hour: "numeric",
                            hour12: true,
                        }),
                        orders: 0,
                    }),
                );
                (result.data?.chart ?? []).forEach(
                    (item: OrderChartItem) => {
                        formattedChartData[item.hour].orders += item.orders;
                    },
                );
                // (result.data?.chart ?? []).forEach(
                //     (item: OrderChartItem) => {
                //         const localHour = new Date(
                //             Date.UTC(2000, 0, 1, item.hour),
                //         ).getHours();

                //         formattedChartData[localHour].orders += item.orders;
                //     },
                // );

                setChartData(formattedChartData);
                setTotalOrders(result.data?.total_orders ?? 0);

                setOrderInsights({
                    revenue: result.data?.insights?.revenue ?? 0,
                    average_order_value: result.data?.insights?.average_order_value ?? 0,
                    completed: result.data?.insights?.completed ?? 0,
                    canceled: result.data?.insights?.canceled ?? 0,
                    pending: result.data?.insights?.pending ?? 0,
                    preparing: result.data?.insights?.preparing ?? 0,
                });
                
            } catch (error) {
                if (cancelled) return;

                setChartData([]);
                setTotalOrders(0);
                setOrderInsights(EMPTY_ORDER_INSIGHTS);
                setInsightError(
                    error instanceof Error
                        ? error.message
                        : "Failed to load order activity.",
                )
                setChartError(
                    error instanceof Error
                        ? error.message
                        : "Failed to load order activity.",
                );
            } finally {
                if (!cancelled) {
                    setIsChartLoading(false);
                }
            }
        };
        fetchChartData();

        return () => {
            cancelled = true;
        };
    }, [selectedRestaurantId, dateRange]);

}