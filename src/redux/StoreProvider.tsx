"use client";

import React, { useEffect } from "react";
import { Provider, useDispatch } from "react-redux";
import { store, type AppDispatch } from "./store";
import { setUserData } from "./userSlice";
import { getCurrentUserApi } from "@/api/userApi";

function AuthBootstrap({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch<AppDispatch>();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const result = await getCurrentUserApi();
        dispatch(setUserData(result.data));
      } catch {
        dispatch(setUserData(null));
      }
    };

    fetchUser();
  }, [dispatch]);

  return <>{children}</>;
}

export default function StoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Provider store={store}>
      <AuthBootstrap>{children}</AuthBootstrap>
    </Provider>
  );
}
