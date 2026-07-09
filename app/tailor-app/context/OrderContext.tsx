import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import React from "react";

import { useApiConfig } from "@/context/ApiConfigContext";
import * as api from "@/lib/api";

// ─── Types ──────────────────────────────────────────────────

export interface GarmentItem {
  type: string;
  quantity: number;
}

export interface OrderMeasurements {
  chest?: number | null;
  waist?: number | null;
  hip?: number | null;
  shoulder?: number | null;
  sleeve?: number | null;
  shirt_length?: number | null;
  trouser_length?: number | null;
  neck?: number | null;
  notes?: string | null;
}

export interface OrderItem {
  id: number;
  token: number;
  customer_name: string;
  phone_number?: string;
  garment_type: string;
  garments: GarmentItem[];
  garment_style?: string;
  status: string;
  created_at: string;
  measurements?: OrderMeasurements;
  fabricPhoto?: string;
}

// ─── Query Key ──────────────────────────────────────────────

const ORDERS_KEY = ["orders"] as const;

// ─── Hooks ──────────────────────────────────────────────────

export function useOrdersQuery() {
  const { javaUrl } = useApiConfig();
  return useQuery({
    queryKey: ORDERS_KEY,
    queryFn: () => api.fetchOrders(javaUrl),
    refetchInterval: 30000,
    staleTime: 10000,
  });
}

export function useCreateOrderMutation() {
  const { javaUrl } = useApiConfig();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: api.CreateOrderPayload) => api.createOrder(javaUrl, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
    },
  });
}

export function useUpdateStatusMutation() {
  const { javaUrl } = useApiConfig();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      api.updateOrderStatus(javaUrl, id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
    },
  });
}

export function useUploadPhotoMutation() {
  const { pythonUrl } = useApiConfig();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ token, imageUri }: { token: number; imageUri: string }) =>
      api.uploadFabricPhoto(pythonUrl, token, imageUri),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_KEY });
    },
  });
}

// ─── Provider (pass-through, keeps _layout.tsx working) ────

export function OrderProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
