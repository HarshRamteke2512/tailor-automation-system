import { type OrderItem, type OrderMeasurements, type GarmentItem } from "@/context/OrderContext";

// ─── Garment helpers ───────────────────────────────────────

function garmentsToString(garments: GarmentItem[]): string {
  return garments.map((g) => `${g.type}${g.quantity > 1 ? `×${g.quantity}` : ""}`).join(", ");
}

function parseGarmentType(garmentType: string): GarmentItem[] {
  if (!garmentType) return [];
  return garmentType.split(",").map((s: string) => {
    const trimmed = s.trim();
    const m = trimmed.match(/^(.+?)(?:×(\d+))?$/);
    return { type: m?.[1] ?? trimmed, quantity: m?.[2] ? Number(m[2]) : 1 };
  });
}

// ─── Status Mapping ────────────────────────────────────────

const STATUS_TO_BACKEND: Record<string, string> = {
  pending: "BOOKED",
  in_progress: "IN_PRODUCTION",
  completed: "COMPLETED",
  delivered: "DELIVERED",
};

const STATUS_FROM_BACKEND: Record<string, string> = {
  BOOKED: "pending",
  IN_PRODUCTION: "in_progress",
  COMPLETED: "completed",
  DELIVERED: "delivered",
};

function mapStatusToBackend(status: string): string {
  return STATUS_TO_BACKEND[status] ?? status;
}

function mapStatusFromBackend(status: string): string {
  return STATUS_FROM_BACKEND[status] ?? status.toLowerCase();
}

// ─── Measurements ───────────────────────────────────────────

function mapMeasurementsToBackend(m?: OrderMeasurements): Record<string, string> | undefined {
  if (!m) return undefined;
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(m)) {
    if (value != null && value !== "") {
      result[key] = String(value);
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

function mapMeasurementsFromBackend(m?: Record<string, string | null>): OrderMeasurements | undefined {
  if (!m || Object.keys(m).length === 0) return undefined;
  const result: OrderMeasurements = {};
  for (const [key, value] of Object.entries(m)) {
    if (value != null && value !== "") {
      const num = parseFloat(value);
      (result as any)[key] = isNaN(num) ? value : num;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

// ─── Backend JSON → OrderItem ──────────────────────────────

interface BackendOrder {
  orderId: number;
  customerName: string;
  garmentType: string;
  garments?: GarmentItem[];
  measurements?: Record<string, string | null>;
  phone?: string;
  style?: string;
  notes?: string;
  fabricPhoto?: string;
  status: string;
  token: string;
  createdAt: string;
}

function backendToOrderItem(backend: BackendOrder): OrderItem {
  const garments = backend.garments || parseGarmentType(backend.garmentType);
  return {
    id: backend.orderId,
    token: parseInt(backend.token, 10),
    customer_name: backend.customerName,
    phone_number: backend.phone,
    garment_type: backend.garmentType,
    garments,
    garment_style: backend.style,
    status: mapStatusFromBackend(backend.status),
    created_at: backend.createdAt,
    measurements: mapMeasurementsFromBackend(backend.measurements),
    fabricPhoto: backend.fabricPhoto,
  };
}

// ─── Create order payload ───────────────────────────────────

export interface CreateOrderPayload {
  customer_name: string;
  phone_number: string;
  garments: GarmentItem[];
  garment_style: string;
  measurements?: OrderMeasurements;
  fabricPhoto?: string;
}

interface BackendCreatePayload {
  customerName: string;
  garmentType: string;
  garments: GarmentItem[];
  measurements?: Record<string, string>;
  phone: string;
  style: string;
  fabricPhoto?: string;
}

function createOrderToBackend(payload: CreateOrderPayload): BackendCreatePayload {
  return {
    customerName: payload.customer_name,
    garmentType: garmentsToString(payload.garments),
    garments: payload.garments,
    measurements: mapMeasurementsToBackend(payload.measurements),
    phone: payload.phone_number,
    style: payload.garment_style,
    fabricPhoto: payload.fabricPhoto,
  };
}

// ─── API Functions ──────────────────────────────────────────

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchOrders(javaUrl: string): Promise<OrderItem[]> {
  const data: BackendOrder[] = await request(`${javaUrl}/api/orders`);
  return data.map(backendToOrderItem);
}

export async function createOrder(javaUrl: string, payload: CreateOrderPayload): Promise<OrderItem> {
  const body = createOrderToBackend(payload);
  const data: BackendOrder = await request(`${javaUrl}/api/orders`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  return backendToOrderItem(data);
}

export async function updateOrderStatus(javaUrl: string, id: number, status: string): Promise<OrderItem> {
  const backendStatus = mapStatusToBackend(status);
  const data: BackendOrder = await request(`${javaUrl}/api/orders/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status: backendStatus }),
  });
  return backendToOrderItem(data);
}

export async function uploadFabricPhoto(
  pythonUrl: string,
  token: number,
  imageUri: string,
): Promise<string> {
  const formData = new FormData();
  formData.append("token_id", String(token));
  formData.append("file", {
    uri: imageUri,
    type: "image/jpeg",
    name: `fabric_${token}.jpg`,
  } as any);

  const res = await fetch(`${pythonUrl}/api/media/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Upload failed: HTTP ${res.status}`);
  }

  const data = await res.json();
  return `${pythonUrl}${data.image_url}`;
}

export async function pingServer(javaUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${javaUrl}/api/orders`, { method: "HEAD" });
    return res.ok;
  } catch {
    return false;
  }
}
