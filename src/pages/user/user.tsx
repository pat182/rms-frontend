import { useEffect, useState } from "react";
import { User } from "lucide-react";
import { getUsers } from "../../api/user";
import { getApiErrorMessage } from "../../api/utils";
import type { UserType } from "../../types/user.ts";
import TablePagination from "../../components/globals/tablePagination";
import { TableLoader } from "../../components/globals/tableLoader.tsx";
import UserTableActions from "../../components/user/userTableAction.tsx";
import { useRestaurant } from "../../components/globals/restaurantContext.tsx";

const USER_PAGE_SIZE = 10;

export default function Users() {
    const { selectedRestaurantId } = useRestaurant();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const pageSize = USER_PAGE_SIZE;
    const [users, setUsers] = useState<UserType[]>([]);
    const [page, setPage] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [hasNextPage, setHasNextPage] = useState(false);

    const handleToggleStatus = (userId: number) => {
        setUsers(prevUsers =>
            prevUsers.map(user =>
                user.id === userId
                    ? { ...user, is_active: !user.is_active }
                    : user
            )
        );
    };

    const handleViewUser = (user: UserType) => {
        console.log("View user:", user);
    };
    const handleEditUser = (user: UserType) => {
        console.log("Edit user:", user);
    }  
    const handleDeleteUser = (user: UserType) => {
        console.log("Delete user:", user);
    }
    useEffect(() => {
        setPage(1);
    }, [selectedRestaurantId]);
    useEffect(() => {
        let mounted = true;

        async function fetchUsers() {
            try {
                const response = await getUsers({
                    page,
                    page_size: USER_PAGE_SIZE,
                });

                if (!response.ok) {
                    throw new Error(await getApiErrorMessage(response));
                }

                // Simulate a 3-second delay
                // await new Promise(resolve => setTimeout(resolve, 3000));
                const data = await response.json();
                console.log(data)
                if (mounted) {
                    setUsers(data.data);
                    setTotalItems(data.total_items);
                    setHasNextPage(
                        typeof data.total_items === "number"
                            ? page * USER_PAGE_SIZE < data.total_items
                            : data.data.length === USER_PAGE_SIZE
                    );
                 
                }
            } catch (error) {
                if (mounted) {
                    setError(
                        error instanceof Error
                            ? error.message
                            : "Unable to load restaurant tables."
                    );
                }
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        }

        void fetchUsers();

        return () => {
            mounted = false;
        };
    }, [page, selectedRestaurantId]);

    return (
        <main className="p-6">
            <header className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white px-5 py-6 shadow-sm sm:px-7 mb-8">
                <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-blue-100/60 blur-3xl" />
                <div className="pointer-events-none absolute -bottom-24 right-1/3 h-48 w-48 rounded-full bg-indigo-100/40 blur-3xl" />
                <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
                            <User size={14} />
                            User Management
                        </div>

                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                            Users
                        </h1>

                        <p className="mt-1.5 max-w-xl text-sm leading-6 text-slate-500">
                            Manage your App users and their permissions.
                        </p>
                    </div>

                </div>
            </header>

            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-200/50">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[900px] table-fixed text-left text-sm">
                        <colgroup>
                            <col className="w-[7%]" />
                            <col className="w-[25%]" />
                            <col className="w-[18%]" />
                            <col className="w-[12%]" />
                            <col className="w-[12%]" />
                            <col className="w-[12%]" />
                            <col className="w-[14%]" />
                        </colgroup>
                        <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <tr>
                                <th className="border-b border-slate-200 px-4 py-4">ID</th>
                                <th className="border-b border-slate-200 px-4 py-4">Email</th>
                                <th className="border-b border-slate-200 px-4 py-4">Name</th>
                                <th className="border-b border-slate-200 px-4 py-4">Role</th>
                                <th className="border-b border-slate-200 px-4 py-4">Status</th>
                                <th className="border-b border-slate-200 px-4 py-4">Restaurants</th>
                                <th className="border-b border-slate-200 px-4 py-4 text-right">
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-600">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                                        <TableLoader />
                                    </td>
                                </tr>) :
                                error ? (
                                    <tr>
                                        <td colSpan={7} role="alert" className="px-6 py-12 text-center text-red-600">
                                            {error}
                                        </td>
                                    </tr>
                                ) : users.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                                            No users found.
                                        </td>
                                    </tr>
                                ) : (
                                    users.map((user) => (
                                        <tr key={user.id}>
                                            <td className="border-b border-slate-200 px-4 py-4">{user.id}</td>
                                            <td className="border-b border-slate-200 px-4 py-4 break-words">{user.email}</td>
                                            <td className="border-b border-slate-200 px-4 py-4">{user.first_name} {user.last_name}</td>
                                            <td className="border-b border-slate-200 px-4 py-4">{user.role.role_name}</td>
                                            <td className="border-b border-slate-200 px-4 py-4">
                                                <button
                                                    type="button"
                                                    role="switch"
                                                    aria-checked={user.is_active}
                                                    aria-label={`Toggle ${user.first_name} ${user.last_name} status`}
                                                    onClick={() => handleToggleStatus(user.id)}
                                                    className={`relative inline-flex h-6 w-11 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-200 focus:ring-offset-2 ${
                                                        user.is_active ? 'bg-[#6495ED]' : 'bg-slate-300'
                                                    }`}
                                                >
                                                    <span
                                                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                                            user.is_active ? 'translate-x-6' : 'translate-x-1'
                                                        }`}
                                                    />
                                                </button>
                                            </td>
                                            <td className="border-b border-slate-200 px-4 py-4">{user.restaurant_users?.length || 0}</td>
                                            <td className="px-4 py-4 text-right">

                                                <UserTableActions 
                                                    user={user}
                                                    onView={handleViewUser}
                                                    onEdit={handleEditUser}
                                                    onDelete={handleDeleteUser}
                                                /> 
                                            </td>
                                        </tr>
                                    ))
                                )
                            }



                        </tbody>
                    </table>
                </div>
                <TablePagination
                    page={page}
                    pageSize={pageSize}
                    totalItems={totalItems}
                    hasNextPage={hasNextPage}
                    loading={loading}
                    itemLabel="users"
                    onPageChange={setPage}
                />
            </div>
        </main>
    )
}