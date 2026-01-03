import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Param,
  UseGuards,
} from '@nestjs/common';
import { AppointmentsService } from './appointments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Query } from '@nestjs/common';
@Controller('appointments')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AppointmentsController {
  constructor(
    private readonly appointmentsService: AppointmentsService,
  ) {}

  // 1️⃣ Book appointment (PATIENT)
  @Post()
  @Roles('PATIENT')
  book(@Req() req, @Body() body) {
    return this.appointmentsService.bookAppointment(
      req.user.userId,
      body,
    );
  }

  // 2️⃣ Get my appointments
  @Get('my')
  @Roles('PATIENT')
  getMy(@Req() req) {
    return this.appointmentsService.getMyAppointments(
      req.user.userId,
    );
  }

  // 3️⃣ Cancel appointment
  @Post(':id/cancel')
  @Roles('PATIENT')
  cancel(
    @Req() req,
    @Param('id') id: number,
  ) {
    return this.appointmentsService.cancelAppointment(
      req.user.userId,
      id,
    );
  }

  // ================= DOCTOR SIDE =================

// Get upcoming appointments for doctor

@Get('doctor/upcoming')
@Roles('DOCTOR')
getDoctorUpcomingAppointments(@Req() req) {
  return this.appointmentsService.getDoctorUpcomingAppointments(
    req.user.userId,
  );
}

// Mark appointment as completed
@Post(':id/complete')
@Roles('DOCTOR')
completeAppointment(@Req() req, @Param('id') id: number) {
  return this.appointmentsService.completeAppointment(
    req.user.userId,
    id,
  );
}

//Cancel appointment by doctor
@Post(':id/cancel')
@Roles('DOCTOR')
cancelAppointmentByDoctor(
  @Req() req,
  @Param('id') id: number,
) {
  return this.appointmentsService.cancelAppointmentByDoctor(
    req.user.userId,
    id,
  );
}

//View All Appointments for Doctor
@Get('doctor')
@Roles('DOCTOR')
getAllDoctorAppointments(
  @Req() req,
  @Query('status') status?: string,
  @Query('date') date?: string,
) {
  return this.appointmentsService.getAllDoctorAppointments(
    req.user.userId,
    status,
    date,
  );
}


}
