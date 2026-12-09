import type {
  ApiResponse,
  CreateHotelDto,
  CreateRoomDto,
  CreateReservationDto,
  CheckInDto,
  CheckOutDto,
  CreateGuestDto,
  CreateEmployeeDto,
  CreateEmployeeTaskDto,
  CreateServiceDto,
  CreateComplaintDto,
  CreateFinancialTransactionDto,
  DailyCloseDto,
  CreateGameSessionDto,
  UpdateGameSessionDto,
  TriggerRandomEventDto,
  ScoringResult,
} from "@shared/dtos";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function request<T>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<ApiResponse<T>> {
  const res = await fetch(`${API_BASE}${input}`, {
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
    ...init,
  });

  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody?.error?.message || `HTTP ${res.status}`);
  }

  return res.json();
}

export const hotelApi = {
  list: () => request<{ id: string; name: string }[]>("/hotels"),
  get: (id: string) => request(`/hotels/${id}`),
  create: (dto: CreateHotelDto) =>
    request("/hotels", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
};

export const roomApi = {
  list: (params?: { hotelId?: string; status?: string }) => {
    const search = new URLSearchParams(params as Record<string, string>).toString();
    return request(`/rooms${search ? `?${search}` : ""}`);
  },
  create: (dto: CreateRoomDto) =>
    request("/rooms", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
};

export const reservationApi = {
  list: () => request("/reservations"),
  create: (dto: CreateReservationDto) =>
    request("/reservations", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
  cancel: (id: string) =>
    request(`/reservations/${id}/cancel`, { method: "POST" }),
};

export const checkInOutApi = {
  checkIn: (dto: CheckInDto) =>
    request("/check-in", { method: "POST", body: JSON.stringify(dto) }),
  checkOut: (dto: CheckOutDto) =>
    request("/check-out", { method: "POST", body: JSON.stringify(dto) }),
};

export const guestApi = {
  list: () => request("/guests"),
  create: (dto: CreateGuestDto) =>
    request("/guests", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
};

export const employeeApi = {
  list: () => request("/employees"),
  create: (dto: CreateEmployeeDto) =>
    request("/employees", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
};

export const employeeTaskApi = {
  assign: (employeeId: string, dto: CreateEmployeeTaskDto) =>
    request(`/employees/${employeeId}/tasks`, {
      method: "POST",
      body: JSON.stringify(dto),
    }),
  complete: (id: string, body: { status: string; completedAt?: string }) =>
    request(`/tasks/${id}/complete`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};

export const serviceApi = {
  list: () => request("/services"),
  create: (dto: CreateServiceDto) =>
    request("/services", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
};

export const complaintApi = {
  list: () => request("/complaints"),
  create: (dto: CreateComplaintDto) =>
    request("/complaints", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
  resolve: (id: string, body: { status: string; resolution: string }) =>
    request(`/complaints/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),
};

export const financeApi = {
  list: () => request("/finance/transactions"),
  create: (dto: CreateFinancialTransactionDto) =>
    request("/finance/transactions", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
  dailyClose: (dto: DailyCloseDto) =>
    request("/finance/daily-close", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
};

export const gameSessionApi = {
  getActive: () => request("/game-session"),
  create: (dto: CreateGameSessionDto) =>
    request("/game-session", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
  update: (id: string, dto: UpdateGameSessionDto) =>
    request(`/game-session/${id}`, {
      method: "PATCH",
      body: JSON.stringify(dto),
    }),
};

export const randomEventApi = {
  trigger: (dto: TriggerRandomEventDto) =>
    request("/random-events", {
      method: "POST",
      body: JSON.stringify(dto),
    }),
};

export const scoringApi = {
  get: (hotelId: string) =>
    request<ScoringResult>(`/scoring?hotelId=${hotelId}`),
};