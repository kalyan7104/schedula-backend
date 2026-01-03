import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Availability } from './availability.entity';
import { Doctor } from '../doctors/doctor.entity';
import { VerificationStatus } from '../common/enums/verification-status.enum';
import { RecurringAvailability, WeekDay } from './recurring-availability.entity';
import { ScheduledType } from '../common/enums/scheduled-type.enum';
import { AvailabilityResponse } from 'src/types/availability-response.type';
import { Slot } from 'src/types/slot.type';
@Injectable()
export class AvailabilityService {
  constructor(
    @InjectRepository(Availability)
    private availabilityRepo: Repository<Availability>,

    @InjectRepository(Doctor)
    private doctorRepo: Repository<Doctor>,

    @InjectRepository(RecurringAvailability)
private recurringRepo: Repository<RecurringAvailability>,
  ) {}

  // 1️⃣ Create availability (date)
  async createAvailability(userId: number, body: any) {

     const {
      date,
      startTime,
      endTime,
      scheduledType = ScheduledType.SLOT,
      slotDuration = 30,
      capacity,
    } = body;

    const doctor = await this.doctorRepo.findOne({
      where: { user: { id: userId } },
      relations: ['user'],
    });

    if (!doctor) {
      throw new BadRequestException('Doctor not found');
    }

    if (doctor.verificationStatus !== VerificationStatus.APPROVED) {
      throw new BadRequestException('Doctor not approved');
    }

      // ⏱️ Time validation
    const start = this.timeToMinutes(startTime);
    const end = this.timeToMinutes(endTime);

    if (end <= start) {
      throw new BadRequestException(
        'End time must be greater than start time',
      );
    }

    // Slot duration validation
      if (!slotDuration || slotDuration <= 0) {
  throw new BadRequestException('Invalid slot duration');
}

const totalMinutes = end - start;

// Ensure total time range is divisible by slot duration

if (totalMinutes % slotDuration !== 0) {
  throw new BadRequestException(
    'Time range must be divisible by slot duration',
  );
}

    // 👥 Capacity validation
    if (scheduledType === ScheduledType.SLOT && capacity !== 1) {
      throw new BadRequestException(
        'Slot scheduling must have capacity 1',
      );
    }

    if (
      scheduledType === ScheduledType.WAVE &&
      (!capacity || capacity < 1)
    ) {
      throw new BadRequestException(
        'Wave scheduling requires capacity > 0',
      );
    }

    // Check for existing availability on the same date
    const existing = await this.availabilityRepo.findOne({
      where: {
        doctor: { id: doctor.id },
        date,
        isActive: true,
      },
    });

    if (existing) {
      throw new BadRequestException(
        'Availability already exists for this date',
      );
    }

    const availability = this.availabilityRepo.create({
      doctor,
      date,
      startTime,
      endTime,
      scheduledType,
      slotDuration,
      capacity: scheduledType === ScheduledType.SLOT ? 1 : capacity,
    });

    await this.availabilityRepo.save(availability);

    return {
      message: 'Availability added successfully',
      availabilityId: availability.id,
    };
  }

  


  // 3️⃣ Get doctor availability (for patients)
  async getDoctorAvailability(doctorId: number) {
    return this.availabilityRepo.find({
      where: { doctor: { id: doctorId }, isActive: true },
      relations: ['doctor', 'slots'],
    });
  }

   async getAvailabilityByDate(doctorId: number, date: string): Promise<AvailabilityResponse> {
  // Check custom availability first
  const custom = await this.availabilityRepo.findOne({
    where: {
      doctor: { id: doctorId },
      date,
      isActive: true,
    },
  });

  if (custom) {
    return {
      source: 'CUSTOM',
      date,
      scheduledType: custom.scheduledType,
      slots: this.generateSlots(
        custom.startTime,
        custom.endTime,
        custom.slotDuration,
        custom.capacity,
      ),
    };
  }

  // No custom availability → use recurring availability
  const dayOfWeek = new Date(date)
    .toLocaleDateString('en-US', { weekday: 'long' })
    .toUpperCase() as WeekDay;

  const recurringRules = await this.recurringRepo.find({
    where: {
      doctor: { id: doctorId },
      dayOfWeek,
      isActive: true,
    },
  });

  if (recurringRules.length === 0) {
    return {
      source: 'NONE',
      date,
      slots: [],
    };
  }

  // Assume one rule per day (as per your validation)
  const rule = recurringRules[0];

  return {
    source: 'RECURRING',
    date,
    scheduledType: rule.scheduledType,
    slots: this.generateSlots(
      rule.startTime,
      rule.endTime,
      rule.slotDuration,
      rule.capacity,
    ),
  };

}

private generateSlots(
  startTime: string,
  endTime: string,
  slotDuration: number,
  capacity: number,
):Slot[] {
  const slots:Slot[] = [];

  let start = this.timeToMinutes(startTime);
  const end = this.timeToMinutes(endTime);

  const SLOT_DURATION = slotDuration; // minutes

  while (start + SLOT_DURATION <= end) {
    slots.push({
      startTime: this.minutesToTime(start),
      endTime: this.minutesToTime(start + SLOT_DURATION),
      capacity,
      availableCapacity: capacity, // later reduced by appointments
    });

    start += SLOT_DURATION;
  }

  return slots;
}

private timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

private minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60)
    .toString()
    .padStart(2, '0');
  const m = (minutes % 60).toString().padStart(2, '0');
  return `${h}:${m}`;
}

}
