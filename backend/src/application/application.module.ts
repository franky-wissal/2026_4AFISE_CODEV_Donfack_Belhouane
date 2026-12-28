import { Module } from '@nestjs/common';
import { CreateHotelUseCase } from './use-cases/hotel/create-hotel.use-case';
import { UpdateHotelUseCase } from './use-cases/hotel/update-hotel.use-case';
import { ListHotelsUseCase } from './use-cases/hotel/list-hotels.use-case';
import { GetHotelUseCase } from './use-cases/hotel/get-hotel.use-case';
import { CreateRoomUseCase } from './use-cases/room/create-room.use-case';
import { UpdateRoomUseCase } from './use-cases/room/update-room.use-case';
import { DeleteRoomUseCase } from './use-cases/room/delete-room.use-case';
import { ListRoomsUseCase } from './use-cases/room/list-rooms.use-case';
import { GetRoomUseCase } from './use-cases/room/get-room.use-case';
import { CreateReservationUseCase } from './use-cases/reservation/create-reservation.use-case';
import { ConfirmReservationUseCase } from './use-cases/reservation/confirm-reservation.use-case';
import { CancelReservationUseCase } from './use-cases/reservation/cancel-reservation.use-case';
import { CheckInUseCase } from './use-cases/reservation/check-in.use-case';
import { CheckOutUseCase } from './use-cases/reservation/check-out.use-case';
import { ListReservationsUseCase } from './use-cases/reservation/list-reservations.use-case';
import { GetReservationUseCase } from './use-cases/reservation/get-reservation.use-case';
import { CreateEmployeeUseCase } from './use-cases/employee/create-employee.use-case';
import { AssignTaskUseCase } from './use-cases/employee/assign-task.use-case';
import { CompleteTaskUseCase } from './use-cases/employee/complete-task.use-case';
import { CreateServiceUseCase } from './use-cases/service/create-service.use-case';
import { CreateComplaintUseCase } from './use-cases/complaint/create-complaint.use-case';
import { ResolveComplaintUseCase } from './use-cases/complaint/resolve-complaint.use-case';
import { CreateFinancialTransactionUseCase } from './use-cases/finance/create-transaction.use-case';
import { DailyCloseUseCase } from './use-cases/finance/daily-close.use-case';
import { CreateGameSessionUseCase } from './use-cases/game/create-game-session.use-case';
import { UpdateGameSessionUseCase } from './use-cases/game/update-game-session.use-case';
import { TriggerRandomEventUseCase } from './use-cases/game/trigger-random-event.use-case';
import { ScoringUseCase } from './use-cases/game/scoring.use-case';
import { CreateGuestUseCase } from './use-cases/guest/create-guest.use-case';
import { ListGuestsUseCase } from './use-cases/guest/list-guests.use-case';
import { GetGuestUseCase } from './use-cases/guest/get-guest.use-case';
import { ListEmployeesUseCase } from './use-cases/employee/list-employees.use-case';
import { GetEmployeeUseCase } from './use-cases/employee/get-employee.use-case';
import { UpdateEmployeeUseCase } from './use-cases/employee/update-employee.use-case';
import { ListServicesUseCase } from './use-cases/service/list-services.use-case';
import { ListComplaintsUseCase } from './use-cases/complaint/list-complaints.use-case';
import { ListFinancialTransactionsUseCase } from './use-cases/finance/list-transactions.use-case';
import { ListEmployeeTasksUseCase } from './use-cases/employee/list-employee-tasks.use-case';
import { UpdateTaskUseCase } from './use-cases/employee/update-task.use-case';
import { GetActiveGameSessionUseCase } from './use-cases/game/get-active-game-session.use-case';
import { GetHotelDayUseCase } from './use-cases/finance/get-hotel-day.use-case';
import { RegisterUseCase } from './use-cases/auth/register.use-case';
import { LoginUseCase } from './use-cases/auth/login.use-case';
import { StartGameUseCase } from './use-cases/game-save/start-game.use-case';
import { GetCurrentGameUseCase } from './use-cases/game-save/get-current-game.use-case';
import { PlayCommandsUseCase } from './use-cases/game-save/play-commands.use-case';
import { ListConstructionsUseCase } from './use-cases/construction/list-constructions.use-case';
import { InfrastructureModule } from '@infrastructure/infrastructure.module';

@Module({
  // Binds the repository interfaces of the domain to their Prisma implementation.
  imports: [InfrastructureModule],
  providers: [
    CreateHotelUseCase,
    UpdateHotelUseCase,
    ListHotelsUseCase,
    GetHotelUseCase,
    CreateRoomUseCase,
    UpdateRoomUseCase,
    DeleteRoomUseCase,
    ListRoomsUseCase,
    GetRoomUseCase,
    CreateReservationUseCase,
    ConfirmReservationUseCase,
    CancelReservationUseCase,
    CheckInUseCase,
    CheckOutUseCase,
    ListReservationsUseCase,
    GetReservationUseCase,
    CreateEmployeeUseCase,
    AssignTaskUseCase,
    CompleteTaskUseCase,
    CreateServiceUseCase,
    CreateComplaintUseCase,
    ResolveComplaintUseCase,
    CreateFinancialTransactionUseCase,
    DailyCloseUseCase,
    CreateGameSessionUseCase,
    UpdateGameSessionUseCase,
    TriggerRandomEventUseCase,
    ScoringUseCase,
    CreateGuestUseCase,
    ListGuestsUseCase,
    GetGuestUseCase,
    ListEmployeesUseCase,
    GetEmployeeUseCase,
    UpdateEmployeeUseCase,
    ListServicesUseCase,
    ListComplaintsUseCase,
    ListFinancialTransactionsUseCase,
    ListEmployeeTasksUseCase,
    UpdateTaskUseCase,
    GetActiveGameSessionUseCase,
    GetHotelDayUseCase,
    RegisterUseCase,
    LoginUseCase,
    StartGameUseCase,
    GetCurrentGameUseCase,
    PlayCommandsUseCase,
    ListConstructionsUseCase,
  ],
  exports: [
    CreateHotelUseCase,
    UpdateHotelUseCase,
    ListHotelsUseCase,
    GetHotelUseCase,
    CreateRoomUseCase,
    UpdateRoomUseCase,
    DeleteRoomUseCase,
    ListRoomsUseCase,
    GetRoomUseCase,
    CreateReservationUseCase,
    ConfirmReservationUseCase,
    CancelReservationUseCase,
    CheckInUseCase,
    CheckOutUseCase,
    ListReservationsUseCase,
    GetReservationUseCase,
    CreateEmployeeUseCase,
    AssignTaskUseCase,
    CompleteTaskUseCase,
    CreateServiceUseCase,
    CreateComplaintUseCase,
    ResolveComplaintUseCase,
    CreateFinancialTransactionUseCase,
    DailyCloseUseCase,
    CreateGameSessionUseCase,
    UpdateGameSessionUseCase,
    TriggerRandomEventUseCase,
    ScoringUseCase,
    CreateGuestUseCase,
    ListGuestsUseCase,
    GetGuestUseCase,
    ListEmployeesUseCase,
    GetEmployeeUseCase,
    UpdateEmployeeUseCase,
    ListServicesUseCase,
    ListComplaintsUseCase,
    ListFinancialTransactionsUseCase,
    ListEmployeeTasksUseCase,
    UpdateTaskUseCase,
    GetActiveGameSessionUseCase,
    GetHotelDayUseCase,
    RegisterUseCase,
    LoginUseCase,
    StartGameUseCase,
    GetCurrentGameUseCase,
    PlayCommandsUseCase,
    ListConstructionsUseCase,
  ],
})
export class ApplicationModule {}

