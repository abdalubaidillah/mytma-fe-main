import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ChallengeToken {
    challenge_token: string;
    challenge_token_expired_in: string;
}

interface MFAState extends ChallengeToken {
    // hasHydrated: boolean;
    setChallengeToken: (token: ChallengeToken) => void;
    resetChallengeToken: () => void;
}

const useMFA = create<MFAState>()(
    persist(
        (set) => ({
            challenge_token: "",
            challenge_token_expired_in: "",
            // hasHydrated: false,
            setChallengeToken: (token) => set(() => token),
            resetChallengeToken: () =>
                set(() => ({
                    challenge_token: "",
                    challenge_token_expired_in: "",
                })),
        }),
        {
            name: "mfa-storage",
            // onRehydrateStorage: () => (state) => {
            //     if (state) {
            //         state.hasHydrated = true;
            //     }
            // },
        }
    )
);

export default useMFA;
