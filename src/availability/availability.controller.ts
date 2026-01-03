import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AvailabilityResponse } from 'src/types/availability-response.type';

@Controller('availability')
export class AvailabilityController {
  constructor(private availabilityService: AvailabilityService) {}

  // Doctor adds availability (date)
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('DOCTOR')
  createAvailability(@Req() req, @Body() body) {
    return this.availabilityService.createAvailability(
      req.user.userId,
      body,
    );
  }

  

  //  Get doctor availability (for patients)
  @Get('doctor/:doctorId')
  getDoctorAvailability(@Param('doctorId') doctorId: number) {
    return this.availabilityService.getDoctorAvailability(doctorId);
  }

  // Get doctor availability by date (for patients)
   @Get('doctor/:doctorId/date/:date')
getAvailabilityByDate(
  @Param('doctorId') doctorId: number,
  @Param('date') date: string,
): Promise<AvailabilityResponse> {
  return this.availabilityService.getAvailabilityByDate(doctorId, date);
}
}
