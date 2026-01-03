import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Appointment, AppointmentStatus } from './appointment.entity';
import { Doctor } from '../doctors/doctor.entity';
import { User } from '../users/user.entity';
import { AvailabilityService } from '../availability/availability.service';
import { MoreThanOrEqual } from 'typeorm';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectRepository(Appointment)
    private appointmentRepo: Repository<Appointment>,

    @InjectRepository(Doctor)
    private doctorRepo: Repository<Doctor>,

    @InjectRepository(User)
    private userRepo: Repository<User>,

    private availabilityService: AvailabilityService,
  ) {}

  // 1️⃣ BOOK APPOINTMENT
  async bookAppointment(
    patientId: number,
    body: any,
  ) {
    const { doctorId, date, startTime, endTime, reason } = body;

    const doctor = await this.doctorRepo.findOne({
      where: { id: doctorId },
      relations: ['user'],
    });

    if (!doctor) {
      throw new BadRequestException('Doctor not found');
    }

    const patient = await this.userRepo.findOne({
      where: { id: patientId },
    });

    
if (!patient) {
  throw new BadRequestException('Patient not found');
}

    // 🔍 Get availability for the date
    const availability =
      await this.availabilityService.getAvailabilityByDate(
        doctorId,
        date,
      );

    if (!availability) {
      throw new BadRequestException(
        'No availability for the selected date',
      );
    }

    // Prevent duplicate booking for same doctor on same day
  const existingAppointment = await this.appointmentRepo.findOne({
  where: {
    patient: { id: patientId },
    doctor: { id: doctorId },
    date,
    status: AppointmentStatus.BOOKED,
  },
});

    if (existingAppointment) {
      throw new BadRequestException(
        'You already have an appointment with this doctor on this date',
      );
    }


    const slot = availability.slots.find(
      (s) =>
        s.startTime === startTime &&
        s.endTime === endTime,
    );

    if (!slot) {
      throw new BadRequestException('Slot not available');
    }

    // 🔢 Count existing appointments
    const bookedCount = await this.appointmentRepo.count({
      where: {
        doctor: { id: doctorId },
        date,
        startTime,
        endTime,
        status: AppointmentStatus.BOOKED,
      },
    });

    if (bookedCount >= slot.capacity) {
      throw new BadRequestException(
        'Slot is fully booked',
      );
    }

    const slotDurationMinutes =
  this.timeToMinutes(endTime) - this.timeToMinutes(startTime);

const consultationInterval =
  Math.floor(slotDurationMinutes / slot.capacity);

  const reportingMinutes =
  this.timeToMinutes(startTime) +
  bookedCount * consultationInterval;

const reportingTime = this.minutesToTime(reportingMinutes);

    // ✅ Create appointment
    const appointment = this.appointmentRepo.create({
      doctor,
      patient,
      date,
      startTime,
      endTime,
      reportingTime,
      reason,
    });

    await this.appointmentRepo.save(appointment);

    return {
       message: 'Appointment booked successfully',
  appointment: {
    id: appointment.id,
    doctorName: doctor.user.name,
    date: appointment.date,
    reportingTime: appointment.reportingTime,
  },
    };
  }

  private timeToMinutes(time: string): number {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  }

  private minutesToTime(minutes: number): string {
    const h = Math.floor(minutes / 60)
      .toString()
      .padStart(2, '0');
    const m = (minutes % 60).toString().padStart(2, '0');
    return `${h}:${m}`;
  }

  // 2️⃣ GET PATIENT APPOINTMENTS
  async getMyAppointments(patientId: number) {
    const appointments = await this.appointmentRepo.find({
      where: {
        patient: { id: patientId },
      },
      relations: ['doctor', 'doctor.user'],
      order: { createdAt: 'DESC' },
    });

    return appointments.map((a) => ({
      AppointmentId: a.id,
      date: a.date,
      startTime: a.startTime,
      endTime: a.endTime,
      reportingTime: a.reportingTime,
      status: a.status,
      doctor: {
        id: a.doctor.id,
        name: a.doctor.user.name,
      },
    }));
  }

  // 3️⃣ CANCEL APPOINTMENT
  async cancelAppointment(
    patientId: number,
    appointmentId: number,
  ) {
    const appointment = await this.appointmentRepo.findOne({
      where: {
        id: appointmentId,
        patient: { id: patientId },
      },
    });

    if (!appointment) {
      throw new BadRequestException(
        'Appointment not found',
      );
    }

    appointment.status = AppointmentStatus.CANCELLED;
    await this.appointmentRepo.save(appointment);

    return { message: 'Appointment cancelled' };
  }

  // DOCTOR SIDE METHODS

  // Get upcoming appointments for doctor
  async getDoctorUpcomingAppointments(userId: number) {
  const doctor = await this.doctorRepo.findOne({
    where: { user: { id: userId } },
  });

  if (!doctor) {
    throw new BadRequestException('Doctor not found');
  }

  const today = new Date().toISOString().split('T')[0];

  return this.appointmentRepo.find({
    where: {
      doctor: { id: doctor.id },
      status: AppointmentStatus.BOOKED,
      date: MoreThanOrEqual(today),
    },
    relations: ['patient'],
    order: {
      date: 'ASC',
      reportingTime: 'ASC',
    },
  });
}

// Mark appointment as completed
async completeAppointment(userId: number, appointmentId: number) {
  const doctor = await this.doctorRepo.findOne({
    where: { user: { id: userId } },
  });

  if (!doctor) {
    throw new BadRequestException('Doctor not found');
  }

  const appointment = await this.appointmentRepo.findOne({
    where: {
      id: appointmentId,
      doctor: { id: doctor.id },
      status: AppointmentStatus.BOOKED,
    },
  });

  if (!appointment) {
    throw new BadRequestException('Appointment not found');
  }

  appointment.status = AppointmentStatus.COMPLETED;
  await this.appointmentRepo.save(appointment);

  return { message: 'Appointment marked as completed' };
}

// Cancel appointment by doctor
async cancelAppointmentByDoctor(
  userId: number,
  appointmentId: number,
) {
  //  Find doctor by logged-in user
  const doctor = await this.doctorRepo.findOne({
    where: { user: { id: userId } },
  });

  if (!doctor) {
    throw new BadRequestException('Doctor not found');
  }

  //  Find appointment
  const appointment = await this.appointmentRepo.findOne({
    where: {
      id: appointmentId,
      doctor: { id: doctor.id },
      status: AppointmentStatus.BOOKED,
    },
  });

  if (!appointment) {
    throw new BadRequestException(
      'Appointment not found or already processed',
    );
  }

  //  Cancel appointment
  appointment.status = AppointmentStatus.CANCELLED;
  await this.appointmentRepo.save(appointment);

  return {
    message: 'Appointment cancelled successfully',
  };
}

// View All Appointments for Doctor
async getAllDoctorAppointments(
  userId: number,
  status?: string,
  date?: string,
) {
  // Find doctor
  const doctor = await this.doctorRepo.findOne({
    where: { user: { id: userId } },
  });

  if (!doctor) {
    throw new BadRequestException('Doctor not found');
  }

  // Build dynamic filter
  const where: any = {
    doctor: { id: doctor.id },
  };

  if (status) {
    where.status = status;
  }

  if (date) {
    where.date = date;
  }

  // Fetch appointments
  const appointments = await this.appointmentRepo.find({
    where,
    relations: ['patient'],
    order: {
      date: 'DESC',
      reportingTime: 'ASC',
    },
  });

  // Map minimal response
  return appointments.map((a) => ({
    id: a.id,
    date: a.date,
    startTime: a.startTime,
    endTime: a.endTime,
    reportingTime: a.reportingTime,
    status: a.status,
    patient: {
      id: a.patient.id,
      name: a.patient.name,
    },
  }));
}

}
