"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ServiceType } from "@/types";

interface OrderItem {
  serviceType: ServiceType;
  quantity: number;
}

export type PaymentMethod = "paypal" | "upi";

interface OrderState {
  step: 1 | 2 | 3;
  items: OrderItem[];
  rushDelivery: boolean;
  eveningWindow: boolean;
  clientEmail: string;
  clientName: string;
  fileLink: string;
  specialNotes: string;
  paymentMethod: PaymentMethod;
  setStep: (step: 1 | 2 | 3) => void;
  setItem: (serviceType: ServiceType, quantity: number) => void;
  removeItem: (serviceType: ServiceType) => void;
  applyPreset: (items: OrderItem[]) => void;
  setField: (
    field: keyof Pick<
      OrderState,
      | "rushDelivery"
      | "eveningWindow"
      | "clientEmail"
      | "clientName"
      | "fileLink"
      | "specialNotes"
      | "paymentMethod"
    >,
    value: string | boolean,
  ) => void;
  reset: () => void;
}

const initialState = {
  step: 1 as const,
  items: [] as OrderItem[],
  rushDelivery: false,
  eveningWindow: false,
  clientEmail: "",
  clientName: "",
  fileLink: "",
  specialNotes: "",
  paymentMethod: "paypal" as PaymentMethod,
};

export const useOrderStore = create<OrderState>()(
  persist(
    (set) => ({
      ...initialState,

      setStep: (step) => set({ step }),

      setItem: (serviceType, quantity) =>
        set((state) => {
          const existing = state.items.find(
            (i) => i.serviceType === serviceType,
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.serviceType === serviceType ? { ...i, quantity } : i,
              ),
            };
          }
          return { items: [...state.items, { serviceType, quantity }] };
        }),

      removeItem: (serviceType) =>
        set((state) => ({
          items: state.items.filter((i) => i.serviceType !== serviceType),
        })),

      applyPreset: (items) => set({ items }),

      setField: (field, value) =>
        set({ [field]: value } as Partial<OrderState>),

      reset: () => set({ ...initialState }),
    }),
    {
      name: "editheraphy-order-draft",
      partialize: (state) => ({
        step: state.step,
        items: state.items,
        rushDelivery: state.rushDelivery,
        eveningWindow: state.eveningWindow,
        clientEmail: state.clientEmail,
        clientName: state.clientName,
        fileLink: state.fileLink,
        specialNotes: state.specialNotes,
        paymentMethod: state.paymentMethod,
      }),
    },
  ),
);
