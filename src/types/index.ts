export type TripStatus =
  | "requested"
  | "searching_driver"
  | "driver_found"
  | "driver_en_route"
  | "in_progress"
  | "completed"
  | "cancelled";

export type Trip = {
  id: string;
  status: TripStatus;
  originAddress: string;
  originLat: string;
  originLng: string;
  destinationAddress: string;
  destinationLat: string;
  destinationLng: string;
  category: string;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
  priceCents?: number | null;
  currency?: string;
  driverUserId?: string | null;
  driverName?: string | null;
  driverAvatarUrl?: string | null;
  driverVehicle?: string | null;
  driverPlate?: string | null;
  routePolyline?: string | null;
  isDemo?: boolean;
  requestedAt: string;
  completedAt?: string | null;
  cancelledAt?: string | null;
  metadata?: { cancellation?: { actor?: string; reason?: string } } | null;
};

export type Wallet = { id: string; balanceCents: number; currency: string };
export type WalletTx = { id: string; type: string; amountCents: number; description: string; createdAt: string; tripId?: string | null };
