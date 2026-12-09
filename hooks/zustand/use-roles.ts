import { Menu } from "@/app/(protected)/admin/manage-menus/page";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Route {
    type: string;
    id: string;
    name: string;
    title: string;
    method: string;
    path: string;
    is_active: boolean;
    is_public: boolean;
}

export interface Permission {
    type: string;
    id: string;
    name: string;
    display_name: string;
    description: string;
    guard_name: string;
    route: {
        data: Route;
    };
}

export interface Role {
    type: string;
    id: string;
    name: string;
    display_name: string;
    description: string;
    guard_name: string;
    landing_page: string | null;
    permissions: {
        data: Permission[];
    };
    menus: {
        data: Menu[];
    };
}

interface RolesState {
    roles: Role[];
    isLoading: boolean;
    hasHydrated: boolean;
    setRoles: (data: Role[]) => void;
    resetRoles: () => void;
}

const initial_data: Role = {
    type: "",
    id: "",
    name: "",
    display_name: "",
    description: "",
    guard_name: "",
    landing_page: null,
    permissions: {
        data: [],
    },
    menus: {
        data: [],
    },
};

const useRoles = create<RolesState>()(
    persist(
        (set) => ({
            roles: [initial_data],
            isLoading: true,
            hasHydrated: false,
            setRoles: (data) =>
                set({ roles: data, isLoading: false }),
            resetRoles: () =>
                set({ roles: [initial_data], isLoading: false }),
        }),
        {
            name: "role-storage",
            onRehydrateStorage: () => (state) => {
                if (state) {
                    state.hasHydrated = true;
                    state.isLoading = false;
                }
            },
        }
    )
);

export default useRoles;
