import { useEffect, useRef, useState } from "react";
import { Armchair, Check, ChevronDown, LoaderCircle, X } from "lucide-react";
import { extendDiningSession, getDiningSession, updateDiningSessionStatus } from "../../api/restaurantTable.ts";
import { getApiErrorMessage } from "../../api/utils.ts";
import type { DiningSession } from "../../types/restaurant.ts";
import type { DiningSessionNotificationData, HeaderNotification } from "../../types/global.ts";
import { useToast } from "../../components/globals/toastContext.tsx";
import useDiningSeshDefault from "../../hooks/restaurantTable/useDiningSeshDefault.ts";
import DiningSessionCard from "../../components/restaurantTable/diningSessionCard.tsx";
import ErrorDisplay from "../../components/globals/errorDisplay.tsx";


const DINING_SESSION_PAGE_SIZE = 8;

export default function DiningSession() {
    const {
        selectedRestaurantId,
        sessions,
        setSessions,
        totalItems,
        setTotalItems,
        page,
        setPage,
        hasMore,
        setHasMore,
        loadingMore,
        setLoadingMore,
        loadMoreError,
        setLoadMoreError,
        loadMoreRetry,
        activeFilter,
        setActiveFilter,
        filters,
        setDraftFilter,
        draftFilter,
        draftCreatedFrom,
        setDraftCreatedFrom,
        draftCreatedTo,
        setDraftCreatedTo,
        createdFrom,
        setCreatedFrom,
        createdTo,
        setCreatedTo,
        applyFilters,
        retryLoadingMore,
        invalidDraftDateRange,
        loadMoreRef,
        loadingMoreRef,
        filtersExpanded,
        setFiltersExpanded,
        loading,
        setLoading,
        error,
        setError,
        updatingSessionId,
        setUpdatingSessionId
    } = useDiningSeshDefault()

    const [expiringSessionIds, setExpiringSessionIds] = useState<number[]>([]);

    // Remember local status changes so an older in-flight API response
    // cannot overwrite a newer status received through an event.
    const sessionStatusUpdatesRef = useRef(
        new Map<number, { status: DiningSession["status"]; updatedAt: number }>()
    );

    const { showToast } = useToast();


    const clearFilters = () => {
        loadingMoreRef.current = false;
        setPage(1);
        setDraftFilter("all");
        setDraftCreatedFrom("");
        setDraftCreatedTo("");
        setActiveFilter("all");
        setCreatedFrom("");
        setCreatedTo("");
    };

    const handleSessionStatus = async (
        session: DiningSession,
        status: "verified" | "closed"
    ) => {
        setUpdatingSessionId(session.id);
       
        try {
            const response = await updateDiningSessionStatus(session.session_token, status);
            if (!response.ok) {
                throw new Error(await getApiErrorMessage(response));
            }
            
            setSessions((currentSessions) =>
                currentSessions.map((currentSession) =>
                    currentSession.id === session.id
                        ? {
                            ...currentSession,
                            status,
                            ...(status === "closed"
                                ? { is_active: false, closed_at: new Date().toISOString() }
                                : {}),
                        }
                        : currentSession
                )
            );
            window.dispatchEvent(
                new CustomEvent("dining-session-status-updated", {
                    detail: { session_id: session.id, status },
                }),
            );
            showToast(
                status === "verified"
                    ? "Dining session accepted."
                    : session.status === "pending"
                        ? "Dining session rejected."
                        : "Dining session closed.",
                "success"
            );
        } catch (statusError) {
            showToast(
                statusError instanceof Error
                    ? statusError.message
                    : "Unable to update the dining session.",
                "error"
            );
        } finally {
            setUpdatingSessionId(null);
        }
    };

    const handleSessionExtend = async (session: DiningSession) => {
        setUpdatingSessionId(session.id);

        try {
            const response = await extendDiningSession(session.session_token);

            if (!response.ok) {
                throw new Error(await getApiErrorMessage(response));
            }

            setExpiringSessionIds((prev) =>
                prev.filter((id) => id !== session.id)
            );

            // Extending a session does not change its status, so do not
            // dispatch the dining-session-status-updated event here.
            window.dispatchEvent(
                new CustomEvent("dining-session-status-updated", {
                    detail: { session_id: session.id, status: session.status },
                }),
            );
            showToast("Dining Session Extended", "success");
        } catch (statusError) {
            showToast(
                statusError instanceof Error
                    ? statusError.message
                    : "Unable to update the dining session.",
                "error"
            );
        } finally {
            setUpdatingSessionId(null);
        }
    }
    

    useEffect(() => {
        let cancelled = false;

        async function fetchSessions() {
            const isFirstPage = page === 1;

            // Capture the request start time. If a status event arrives while
            // this request is in flight, its response must not overwrite that update.
            const requestStartedAt = Date.now();

            try {
                if (isFirstPage) {
                    setLoading(true);
                    setLoadingMore(false);
                    loadingMoreRef.current = false;
                    setError("");
                    setLoadMoreError("");
                } else {
                    setLoadingMore(true);
                    setLoadMoreError("");
                }

                const startedFrom = createdFrom
                    ? new Date(`${createdFrom}T00:00:00`).toISOString()
                    : undefined;
                const startedTo = createdTo
                    ? new Date(`${createdTo}T23:59:59.999`).toISOString()
                    : undefined;

                const response = await getDiningSession({
                    page,
                    page_size: DINING_SESSION_PAGE_SIZE,
                    is_active: activeFilter === "active" ? true : undefined,
                    status:
                        activeFilter !== "all" && activeFilter !== "active"
                            ? activeFilter
                            : undefined,
                    started_from: startedFrom,
                    started_to: startedTo,
                });
                if (!response.ok) {
                    throw new Error(await getApiErrorMessage(response));
                }

                const result: { data?: DiningSession[]; total_items?: number } = await response.json();
                if (!Array.isArray(result.data)) {
                    throw new Error("The dining sessions response was invalid.");
                }
                const pageSessions = result.data;

                if (!cancelled) {
                    const serverTotal =
                        typeof result.total_items === "number"
                            ? result.total_items
                            : (page - 1) * DINING_SESSION_PAGE_SIZE + pageSessions.length;
                    setTotalItems(serverTotal);
                    setHasMore(
                        pageSessions.length > 0 &&
                        page * DINING_SESSION_PAGE_SIZE < serverTotal
                    );
                    setSessions((currentSessions) => {
                        if (isFirstPage) {
                            const refreshedSessions = pageSessions.map((apiSession) => {
                                const statusUpdate = sessionStatusUpdatesRef.current.get(apiSession.id);

                                // Preserve only updates newer than this request.
                                // Requests started after the update can use the API response normally.
                                if (
                                    !statusUpdate ||
                                    statusUpdate.updatedAt < requestStartedAt
                                ) {
                                    return apiSession;
                                }

                                return {
                                    ...apiSession,
                                    status: statusUpdate.status,
                                    ...(statusUpdate.status === "closed"
                                        ? {
                                            is_active: false,
                                            closed_at: new Date(statusUpdate.updatedAt).toISOString(),
                                        }
                                        : {}),
                                };
                            });

                            // Re-apply the selected status filter after merging local updates.
                            // For example, an accepted session should not remain in the Pending filter.
                            return refreshedSessions.filter((session) =>
                                activeFilter === "all" ||
                                (activeFilter === "active"
                                    ? session.is_active
                                    : session.status === activeFilter)
                            );
                        }

                        const existingIds = new Set(currentSessions.map((session) => session.id));
                        return [
                            ...currentSessions,
                            ...pageSessions.filter((session) => !existingIds.has(session.id)),
                        ];
                    });
                }
            } catch (fetchError) {
                if (!cancelled) {
                    const message = fetchError instanceof Error
                        ? fetchError.message
                        : "Unable to load dining sessions.";
                    if (isFirstPage) setError(message);
                    else setLoadMoreError(message);
                }
            } finally {
                if (!cancelled) {
                    if (isFirstPage) setLoading(false);
                    else {
                        setLoadingMore(false);
                        loadingMoreRef.current = false;
                    }
                }
            }
        }

        void fetchSessions();
        return () => {
            cancelled = true;
        };
    }, [selectedRestaurantId, activeFilter, createdFrom, createdTo, page, loadMoreRetry]);

    useEffect(() => {
        const sentinel = loadMoreRef.current;
        if (!sentinel || !hasMore || loading || loadingMore || loadMoreError) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting || loadingMoreRef.current) return;
                loadingMoreRef.current = true;
                setPage((currentPage) => currentPage + 1);
            },
            { rootMargin: "200px" },
        );
        observer.observe(sentinel);

        return () => observer.disconnect();
    }, [hasMore, loading, loadingMore, loadMoreError, sessions.length]);

    useEffect(() => {
        const handleDiningSessionCreated = (event: Event) => {

            const data = (event as CustomEvent<{
                dining_session: DiningSessionNotificationData["dining_session"];
                action: string;
            }>).detail;
            
            if (
                data.action !== "created" ||
                !data?.dining_session ||
                typeof data.dining_session.session_id !== "number" ||
                typeof data.dining_session.session_token !== "string" ||
                typeof data.dining_session.table_name !== "string" ||
                typeof data.dining_session.is_active !== "boolean" ||
                typeof data.dining_session.started_at !== "string" ||
                (
                    data.dining_session.closed_at !== null &&
                    typeof data.dining_session.closed_at !== "string"
                ) ||
                !["pending", "verified", "closed"].includes(data.dining_session.status)
            ) {
                console.log("Invalid dining session event data:", data);
                return;
            }
            
            const session: DiningSession = {
                id: data.dining_session.session_id,
                session_token: data.dining_session.session_token,
                is_active: data.dining_session.is_active,
                status: data.dining_session.status,
                started_at: data.dining_session.started_at,
                closed_at: data.dining_session.closed_at,
                restaurant_table: { table_name: data.dining_session.table_name },
            };

            const matchesStatus =
                activeFilter === "all" ||
                (activeFilter === "active"
                    ? session.is_active
                    : session.status === activeFilter);
            const startedAt = new Date(session.started_at);
            const sessionDate = Number.isNaN(startedAt.getTime())
                ? ""
                : startedAt.toISOString().slice(0, 10);
            const matchesDate =
                (!createdFrom || sessionDate >= createdFrom) &&
                (!createdTo || sessionDate <= createdTo);

            if (!matchesStatus || !matchesDate) return;

            setSessions((currentSessions) => [
                session,
                ...currentSessions.filter((currentSession) => currentSession.id !== session.id),
            ]);
        };

        const handleDiningSessionExpirationWarning = (event: Event) => {
            const data = (
                event as CustomEvent<DiningSessionNotificationData>
            ).detail;

            const sessionId = data?.dining_session?.session_id;

            if (data?.action !== "expiration_warn" || typeof sessionId !== "number") {
                return;
            }

            setExpiringSessionIds((current) =>
                current.includes(sessionId) ? current : [...current, sessionId]
            );
        };

        const handleDiningSessionStatusUpdated = (event: Event) => {
            const { session_id, status } = (
                event as CustomEvent<{
                    session_id: number;
                    status: DiningSession["status"];
                }>
            ).detail;

            // console.log("STATUS EVENT RECEIVED:", { session_id, status });

            if (
                typeof session_id !== "number" ||
                !["pending", "verified", "closed"].includes(status)
            ) {
                console.log("Invalid dining session status event:", { session_id, status });
                return;
            }

            // Record the event so an older fetch response cannot restore stale status.
            sessionStatusUpdatesRef.current.set(session_id, {
                status,
                updatedAt: Date.now(),
            });

            if (status === "verified" || status === "closed") {
                setExpiringSessionIds((current) =>
                    current.filter((id) => id !== session_id)
                );
            }
            const closedAt = status === "closed" ? new Date().toISOString() : null;
            setSessions((currentSessions) =>
                currentSessions.flatMap((session) => {
                    if (session.id !== session_id) return [session];

                    const updatedSession: DiningSession = {
                        ...session,
                        status,
                        ...(status === "closed"
                            ? { is_active: false, closed_at: closedAt }
                            : {}),
                    };
                    const matchesStatus =
                        activeFilter === "all" ||
                        (activeFilter === "active"
                            ? updatedSession.is_active
                            : updatedSession.status === activeFilter);

                    return matchesStatus ? [updatedSession] : [];
                }),
            );
        };
        
        window.addEventListener("dining-session-created", handleDiningSessionCreated);
        window.addEventListener("dining-session-status-updated", handleDiningSessionStatusUpdated);
        window.addEventListener("dining-session-expiration-warning",handleDiningSessionExpirationWarning);
        
        return () => {
            window.removeEventListener("dining-session-created", handleDiningSessionCreated);
            window.removeEventListener("dining-session-status-updated", handleDiningSessionStatusUpdated);
            window.removeEventListener("dining-session-expiration-warning",handleDiningSessionExpirationWarning);
        };
    }, [activeFilter, createdFrom, createdTo]);

    return (
        <main className="space-y-7 p-5 sm:p-7">
            <section className="relative mb-2 overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 py-6 shadow-sm sm:px-7 mb-8">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-blue-100/60 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-indigo-100/40 blur-3xl"
                />

                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-xl">
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                            <Armchair size={14} />
                            Floor Management
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            Dining Sessions
                        </h1>

                        <p className="mt-1.5 text-sm leading-6 text-slate-500">
                            Monitor table activity, manage guest sessions, and review incoming session requests.
                        </p>
                    </div>
                </div>
            </section>

            <section aria-label="Filter dining sessions" className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm mb-8">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold text-slate-700">Filter sessions</h2>
                    <button
                        type="button"
                        aria-expanded={filtersExpanded}
                        aria-controls="dining-session-filters"
                        onClick={() => setFiltersExpanded((expanded) => !expanded)}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-[#6495ED]"
                    >
                        {filtersExpanded ? "Hide filters" : "Show filters"}
                        <ChevronDown
                            aria-hidden="true"
                            className={`h-4 w-4 transition-transform ${filtersExpanded ? "rotate-180" : ""}`}
                        />
                    </button>
                </div>
                {filtersExpanded && (
                    <div id="dining-session-filters" className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4">
                        <div className="flex flex-wrap gap-2">
                            {filters.map((filter) => (
                                <button
                                    key={filter.value}
                                    type="button"
                                    aria-pressed={draftFilter === filter.value}
                                    onClick={() => setDraftFilter(filter.value)}
                                    className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${draftFilter === filter.value
                                            ? "bg-[#6495ED] text-white shadow-sm shadow-[#6495ED]/25"
                                            : "bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-blue-50 hover:text-[#6495ED]"
                                        }`}
                                >
                                    {filter.label}
                                    <span className={`rounded-full px-1.5 py-0.5 text-xs ${draftFilter === filter.value
                                            ? "bg-white/15 text-white"
                                            : "bg-white text-slate-500"
                                        }`}>
                                        {filter.count}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <div className="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-end">
                            <p className="pb-2 text-sm font-medium text-slate-600">Started between</p>
                            <div className="grid flex-1 grid-cols-1 gap-3 sm:max-w-lg sm:grid-cols-2">
                                <div>
                                    <label htmlFor="started-from" className="mb-1 block text-xs font-medium text-slate-500">From</label>
                                    <input
                                        id="started-from"
                                        type="date"
                                        value={draftCreatedFrom}
                                        max={draftCreatedTo || undefined}
                                        onChange={(event) => setDraftCreatedFrom(event.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="started-to" className="mb-1 block text-xs font-medium text-slate-500">To</label>
                                    <input
                                        id="started-to"
                                        type="date"
                                        value={draftCreatedTo}
                                        min={draftCreatedFrom || undefined}
                                        onChange={(event) => setDraftCreatedTo(event.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
                                    />
                                </div>
                            </div>
                            {invalidDraftDateRange && (
                                <p role="alert" className="pb-2 text-sm text-rose-600">The start date must be on or before the end date.</p>
                            )}
                        </div>
                        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                onClick={clearFilters}
                                className="cursor-pointer rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                            >
                                Clear
                            </button>
                            <button
                                type="button"
                                onClick={applyFilters}
                                disabled={invalidDraftDateRange}
                                className="cursor-pointer rounded-xl bg-[#6495ED] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#6495ED]/25 transition hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Apply filters
                            </button>
                        </div>
                    </div>
                )}
            </section>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {loading ? (
                    Array.from({ length: 4 }, (_, index) => (
                        <div
                            key={index}
                            aria-hidden="true"
                            className="relative min-h-56 animate-pulse overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
                        >
                            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-100 via-blue-200 to-cyan-100" />
                            <div className="mx-auto mt-3 h-12 w-12 rounded-2xl bg-blue-50" />
                            <div className="mx-auto mt-5 h-5 w-2/3 rounded-full bg-slate-100" />
                            <div className="mx-auto mt-4 h-6 w-24 rounded-full bg-slate-100" />
                        </div>
                    ))
                ) : error ? (
                    <ErrorDisplay
                        title="Unable to load dining sessions"
                        message={error}
                        className="col-span-full"
                    />
                ) : sessions.length === 0 ? (
                    <div className="col-span-full rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-sm">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-500">
                            <Armchair aria-hidden="true" className="h-7 w-7" />
                        </div>
                        <h2 className="mt-4 font-semibold text-slate-700">
                            {activeFilter !== "all" || createdFrom || createdTo
                                ? "No matching sessions"
                                : "No dining sessions yet"}
                        </h2>
                        <p className="mt-1 text-sm text-slate-500">
                            {activeFilter !== "all" || createdFrom || createdTo
                                ? "Try another filter to see more sessions."
                                : "Sessions will appear here when guests are seated."}
                        </p>
                    </div>
                ) : (
                    <DiningSessionCard
                        sessions={sessions}
                        onUpdateStatus={handleSessionStatus}
                        updatingSessionId={updatingSessionId}
                        expiringSessionIds={expiringSessionIds}
                        onExtendSession={handleSessionExtend}
                    />
                )}
            </div>
            {hasMore && (
                <div ref={loadMoreRef} className="flex min-h-12 items-center justify-center">
                    {loadingMore && (
                        <div role="status" className="flex items-center gap-2 text-sm text-slate-500">
                            <LoaderCircle aria-hidden="true" className="h-5 w-5 animate-spin text-[#6495ED]" />
                            <span>Loading more sessions...</span>
                        </div>
                    )}
                    {loadMoreError && (
                        <div className="flex items-center gap-3 text-sm">
                            <p role="alert" className="text-rose-700">{loadMoreError}</p>
                            <button
                                type="button"
                                onClick={retryLoadingMore}
                                className="cursor-pointer rounded-lg bg-[#6495ED] px-3 py-1.5 font-semibold text-white transition hover:bg-blue-600"
                            >
                                Retry
                            </button>
                        </div>
                    )}
                </div>
            )}
        </main>
    );
}