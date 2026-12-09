import { clearMobileClient, initMobileClient, unauthorizedHandler } from "@daodao/api";
import { useRouter, useSegments } from "expo-router";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { analyticsService } from "@/services/analytics";
import {
  authStorage,
  type IAuthTokens,
  type IStoredUser,
  refreshTokens,
  signOutSession,
} from "@/services/auth-storage";

interface IAuthState {
  user: IStoredUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

type LoginMethodType = "google" | "apple" | "email";

interface IAuthContextValue extends IAuthState {
  signIn: (tokens: IAuthTokens, user: IStoredUser, loginMethod?: LoginMethodType) => Promise<void>;
  signOut: () => Promise<void>;
  updateUser: (user: IStoredUser) => Promise<void>;
}

const AuthContext = createContext<IAuthContextValue | null>(null);

function useProtectedRoute(isAuthenticated: boolean, isLoading: boolean) {
  const segments = useSegments();
  const router = useRouter();
  const lastNavigationRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === "(auth)" || segments[0] === "auth";
    let targetRoute: string | null = null;

    if (!isAuthenticated && !inAuthGroup) {
      targetRoute = "/(auth)/login";
    } else if (isAuthenticated && inAuthGroup) {
      targetRoute = "/(tabs)";
    }

    // Prevent duplicate navigation
    if (targetRoute && targetRoute !== lastNavigationRef.current) {
      lastNavigationRef.current = targetRoute;
      router.replace(targetRoute as `${string}:${string}`);
    }
  }, [isAuthenticated, isLoading, segments, router]);
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, setState] = useState<IAuthState>({
    user: null,
    isLoading: true,
    isAuthenticated: false,
  });

  const isMountedRef = useRef(true);

  useEffect(() => {
    initMobileClient({
      baseUrl: process.env.EXPO_PUBLIC_API_URL ?? "https://api.daodao.so",
      getToken: () => authStorage.getAccessToken(),
    });

    unauthorizedHandler.setHandler(async () => {
      try {
        await refreshTokens();
        return true;
      } catch {
        return false;
      }
    });

    return () => {
      clearMobileClient();
      unauthorizedHandler.clearHandler();
    };
  }, []);

  // Initialize: Load auth state from SecureStore
  useEffect(() => {
    isMountedRef.current = true;

    async function loadAuthState() {
      try {
        const [tokens, user] = await Promise.all([authStorage.getTokens(), authStorage.getUser()]);

        if (!isMountedRef.current) return;

        if (tokens && user) {
          setState({
            user,
            isLoading: false,
            isAuthenticated: true,
          });
        } else {
          // Clear any partial data
          if (tokens || user) {
            await authStorage.clearAll();
          }
          setState({
            user: null,
            isLoading: false,
            isAuthenticated: false,
          });
        }
      } catch (error) {
        if (!isMountedRef.current) return;

        if (__DEV__) {
          console.error("Failed to load auth state:", error);
        }
        setState({
          user: null,
          isLoading: false,
          isAuthenticated: false,
        });
      }
    }

    loadAuthState();

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Protected route navigation
  useProtectedRoute(state.isAuthenticated, state.isLoading);

  const signIn = useCallback(
    async (tokens: IAuthTokens, user: IStoredUser, loginMethod?: LoginMethodType) => {
      try {
        await Promise.all([authStorage.setTokens(tokens), authStorage.setUser(user)]);

        if (!isMountedRef.current) return;

        // Track login event and identify user
        analyticsService.identify({
          id: user.id,
          email: user.email,
          name: user.name,
        });
        if (loginMethod) {
          analyticsService.trackLogin({ method: loginMethod });
        }

        setState({
          user,
          isLoading: false,
          isAuthenticated: true,
        });
      } catch (error) {
        if (__DEV__) {
          console.error("Sign in failed:", error);
        }
        throw error;
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      // 先讓 server 作廢 refresh token（盡力而為），一定會清掉本機憑證
      await signOutSession();

      // Reset analytics user
      analyticsService.reset();

      if (!isMountedRef.current) return;

      setState({
        user: null,
        isLoading: false,
        isAuthenticated: false,
      });
    } catch (error) {
      if (__DEV__) {
        console.error("Sign out failed:", error);
      }
      throw error;
    }
  }, []);

  const updateUser = useCallback(async (user: IStoredUser) => {
    try {
      await authStorage.setUser(user);

      if (!isMountedRef.current) return;

      setState((prev) => ({ ...prev, user }));
    } catch (error) {
      if (__DEV__) {
        console.error("Update user failed:", error);
      }
      throw error;
    }
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
