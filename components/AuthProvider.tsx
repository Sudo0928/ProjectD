"use client";

import { onAuthStateChanged, type User } from "firebase/auth";
import {
	createContext,
	type ReactNode,
	useContext,
	useEffect,
	useMemo,
	useState,
} from "react";

import { syncUserDoc } from "@/lib/auth/syncUserDoc";
import { auth } from "@/lib/firebase/client";
import type { Locale } from "@/types/locale";

interface AuthContextValue {
	user: User | null;
	loading: boolean;
}

const defaultAuthContextValue: AuthContextValue = {
	user: null,
	loading: true,
};

export const AuthContext = createContext<AuthContextValue>(
	defaultAuthContextValue,
);

interface AuthProviderProps {
	children: ReactNode;
	locale: Locale;
}
export function AuthProvider({ children, locale }: AuthProviderProps) {
	const [user, setUser] = useState<User | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
			setUser(nextUser);
			setLoading(false);

			if (nextUser) {
				void syncUserDoc(nextUser, locale).catch(console.error);
			}
		});

		return unsubscribe;
	}, [locale]);

	const value = useMemo(
		() => ({
			user,
			loading,
		}),
		[loading, user],
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuthContext() {
	return useContext(AuthContext);
}
