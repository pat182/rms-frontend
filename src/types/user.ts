import { RestaurantTable, RestaurantUser } from "./restaurant";

export type Role = {
    id: number;
    role_name: string;
    created_at: string;
    updated_at: string;
};

export type UserType = {
    id: number;
    role_id: number;
    email: string;
    first_name: string;
    last_name: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
    role: Role;
    restaurant_users: RestaurantUser[];
};

export type UserTableActionProps = {
    user: UserType;
    onView: (user: UserType) => void;
    onEdit: (user: UserType) => void;
    onDelete: (user: UserType) => void;
};      