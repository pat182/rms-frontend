import { Eye, Pencil, Trash2 } from "lucide-react";
import ActionMenu from "../globals/actionMenu.tsx";
import type {RestaurantTableActionProps } from "../../types/restaurant.ts";
import { UserTableActionProps } from "../../types/user.ts";


export default function UserTableActions({
    user,
    onView,
    onEdit,
    onDelete
}: UserTableActionProps) {
    return (
        <ActionMenu
            item={user}
            itemLabel={`${user.first_name} ${user.last_name}`}
            actions={[
                { label: "View", icon: Eye, onSelect: onView },
                { label: "Edit", icon: Pencil, onSelect: onEdit },
                {
                    label: "Delete",
                    icon: Trash2,
                    onSelect: onDelete,
                    variant: "danger",
                    separatorBefore: true,
                },
            ]}
        />
    );
}
