import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface Profile {
  user: string;
  id?: string;
  email?: string;
  name?: string;
  main_role?: any;
  employee: {
    name: string;
    employee_name: string;
    gender: string;
    date_of_birth: string;
    date_of_joining: string;
    designation: string;
    department: string;
    company: string;
    image: string | null;
    status: string;
    cell_number: string | null;
    personal_email: string | null;
    [key: string]: any;
  };
  [key: string]: any;
}

interface ProfileState {
  profile: Profile;
  isLoading: boolean;
  hasHydrated: boolean;
  setProfile: (data: Profile) => void;
  resetProfile: () => void;
}

const initial_data: Profile = {
  user: "",
  employee: {
    name: "",
    employee_name: "",
    gender: "",
    date_of_birth: "",
    date_of_joining: "",
    designation: "",
    department: "",
    company: "",
    image: null,
    status: "",
    cell_number: null,
    personal_email: null,
  },
};

const useProfile = create<ProfileState>()(
  persist(
    (set) => ({
      profile: initial_data,
      isLoading: true,
      hasHydrated: false,

      setProfile: (data) =>
        set({ profile: data, isLoading: false }),

      resetProfile: () =>
        set({ profile: initial_data, isLoading: false }),
    }),
    {
      name: "profile-storage",
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.hasHydrated = true;
          state.isLoading = false;
        }
      },
    }
  )
);

export default useProfile;
