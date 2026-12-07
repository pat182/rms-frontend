
import { useEffect, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    Utensils,
    Armchair,
    Clock3,
    Store,
    Menu,
    X,
    ChevronDown,
    LogOut,
    Users,
} from "lucide-react";

import { type SideBarProps } from "../../types/global.ts";
import { logout } from "../../api/auth";
import { useToast } from "./toastContext";

const menuSections = [
    {
        title: "Overview",
        items: [
            {
                name: "Dashboard",
                icon: LayoutDashboard,
                path: "/dashboard",
            },
        ],
    },
    {
        title: "Restaurant",
        items: [
            {
                name: "Restaurant Management",
                icon: Store,
                path: "/restaurant",
            },
            {
                name: "Menu Management",
                icon: Utensils,
                path: "/menu",
            },
            {
                name: "User Management",
                icon: Users,
                path: "/users",
            },
        ],
    },
];

const tablesNavigation = {
    name: "Tables",
    icon: Armchair,
    items: [
        {
            name: "Table Management",
            icon: Armchair,
            path: "/table",
        },
        {
            name: "Dining Sessions",
            icon: Clock3,
            path: "/dining-sessions",
        },
    ],
};

export default function SideBar({
    sidebarOpen,
    setSidebarOpen,
}: SideBarProps) {

    const location = useLocation();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const [tablesOpen, setTablesOpen] = useState(
        location.pathname.startsWith("/table") ||
        location.pathname.startsWith("/dining-sessions")
    );

    const [loggingOut, setLoggingOut] = useState(false);

    const isTablesRoute =
        location.pathname.startsWith("/table") ||
        location.pathname.startsWith("/dining-sessions");

    // Automatically expand Tables when navigating to one of its pages.
    useEffect(() => {
        if (isTablesRoute) {
            setTablesOpen(true);
        }
    }, [isTablesRoute]);

    const handleMobileNavigation = () => {
        if (window.innerWidth < 768) {
            setSidebarOpen(false);
        }
    };

    const handleLogout = async () => {
        if (loggingOut) return;

        setLoggingOut(true);

        try {
            const response = await logout();

            if (!response.ok) {
                showToast("Unable to log out. Please try again.", "error");
                return;
            }

            localStorage.removeItem("user");
            localStorage.removeItem("selectedRestaurantId");
            localStorage.removeItem("csrf_token");

            navigate("/login", { replace: true });

        } catch {
            showToast("Unable to log out. Please try again.", "error");

        } finally {
            setLoggingOut(false);
        }
    };

    return (
        <aside
            className={`fixed inset-0 z-40 flex h-screen flex-col overflow-x-hidden border-r border-slate-200/80 bg-white shadow-sm transition-all duration-300
                ${
                    sidebarOpen
                        ? "w-screen translate-x-0"
                        : "w-screen -translate-x-full"
                }
                md:inset-y-0 md:left-0 md:right-auto md:h-screen
                ${
                    sidebarOpen
                        ? "md:w-64 md:translate-x-0"
                        : "md:w-16 md:translate-x-0"
                }`}
        >
            {/* Sidebar Header */}
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200/80 px-3">

                {sidebarOpen && (
                    <img
                        src="/rms-logo.png"
                        alt="Restaurant Management System"
                        className="h-10 w-auto object-contain"
                    />
                )}

                <button
                    type="button"
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="cursor-pointer rounded-xl bg-[#6495ED] p-2 text-white shadow-sm shadow-blue-200 transition hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 focus:ring-offset-2"
                    aria-label={
                        sidebarOpen ? "Collapse sidebar" : "Expand sidebar"
                    }
                >
                    {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
                </button>
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-4 overflow-y-auto p-3">

                {/* Navigation Sections */}
                {menuSections.map((section) => (
                    <div key={section.title}>

                        {sidebarOpen && (
                            <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                {section.title}
                            </p>
                        )}

                        <div className="space-y-0.5">
                            {section.items.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <NavLink
                                        key={item.name}
                                        to={item.path}
                                        onClick={handleMobileNavigation}
                                        title={!sidebarOpen ? item.name : undefined}
                                        className={({ isActive }) =>
                                            `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                                                isActive
                                                    ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100"
                                                    : "text-slate-600 hover:translate-x-0.5 hover:bg-slate-50 hover:text-slate-900"
                                            }`
                                        }
                                    >
                                        <Icon size={20} className="shrink-0" />

                                        {sidebarOpen && (
                                            <span>{item.name}</span>
                                        )}
                                    </NavLink>
                                );
                            })}
                        </div>
                    </div>
                ))}

                {/* Operations */}
                <div>
                    {sidebarOpen && (
                        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Operations
                        </p>
                    )}

                    <button
                        type="button"
                        aria-expanded={tablesOpen}
                        onClick={() => {
                            if (!sidebarOpen) {
                                setSidebarOpen(true);
                                setTablesOpen(true);
                                return;
                            }

                            setTablesOpen((open) => !open);
                        }}
                        title={!sidebarOpen ? tablesNavigation.name : undefined}
                        className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-all duration-200 ${
                            isTablesRoute
                                ? "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100"
                                : "text-slate-600 hover:translate-x-0.5 hover:bg-slate-50 hover:text-slate-900"
                        }`}
                    >
                        <tablesNavigation.icon size={20} className="shrink-0" />

                        {sidebarOpen && (
                            <>
                                <span className="flex-1">
                                    {tablesNavigation.name}
                                </span>

                                <ChevronDown
                                    size={16}
                                    className={`transition-transform ${
                                        tablesOpen ? "rotate-180" : ""
                                    }`}
                                />
                            </>
                        )}
                    </button>

                    {tablesOpen && sidebarOpen && (
                        <div className="ml-4 mt-1 space-y-0.5 border-l border-slate-200 pl-2">

                            {tablesNavigation.items.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <NavLink
                                        key={item.name}
                                        to={item.path}
                                        onClick={handleMobileNavigation}
                                        className={({ isActive }) =>
                                            `flex items-center rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                                                isActive
                                                    ? "bg-blue-50 text-blue-700"
                                                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                                            }`
                                        }
                                    >
                                        <Icon size={16} className="mr-2 shrink-0" />
                                        {item.name}
                                    </NavLink>
                                );
                            })}
                        </div>
                    )}
                </div>
            </nav>

            {/* Sidebar Footer */}
            <div className="shrink-0 border-t border-slate-200/80 p-3">

                <button
                    type="button"
                    disabled={loggingOut}
                    onClick={() => void handleLogout()}
                    title={!sidebarOpen ? "Logout" : undefined}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-wait disabled:opacity-60"
                >
                    <LogOut size={20} className="shrink-0" />

                    {sidebarOpen && (
                        <span>
                            {loggingOut ? "Logging out..." : "Logout"}
                        </span>
                    )}
                </button>
            </div>
        </aside>
    );
}
