import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  RecurringAvailability,
  WeekDay,
} from './recurring-availability.entity';
import { Doctor } from '../doctors/doctor.entity';
import { VerificationStatus } from '../common/enums/verification-status.enum';
import { ScheduledType } from '../common/enums/scheduled-type.enum';

@Injectable()
export class RecurringAvailabilityService {
  constructor(
    @InjectRepository(RecurringAvailability)
    private recurringRepo: Repository<RecurringAvailability>,

    @InjectRepository(Doctor)
    private doctorRepo: Repository<Doctor>,
  ) {}

  async createRecurringAvailability(userId: number,body:any) {
    const {
    dayOfWeek,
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

     const existingRule = await this.recurringRepo.findOne({
    where: {
      doctor: { id: doctor.id },
      dayOfWeek,
      isActive: true,
    },
  });

  if (existingRule) {
    throw new BadRequestException(
      `Recurring availability already exists for ${dayOfWeek}`,
    );
  }

    //This will check for startTIme and EndTime 

    const newStart = this.timeToMinutes(startTime);
  const newEnd = this.timeToMinutes(endTime);

  if (newEnd <= newStart) {
    throw new BadRequestException(
      'End time must be greater than start time',
    );
  }

  // Slot duration validation
  if (!slotDuration || slotDuration <= 0) {
    throw new BadRequestException('Invalid slot duration');
  }

  const totalMinutes = newEnd - newStart;

  if (totalMinutes % slotDuration !== 0) {
    throw new BadRequestException(
      'Time range must be divisible by slot duration',
    );
  }

  // 👥 capacity validation
  if (scheduledType === ScheduledType.SLOT && capacity !== 1) {
    throw new BadRequestException(
      'Slot scheduling must have capacity 1',
    );
  }

  if (scheduledType === ScheduledType.WAVE && (!capacity || capacity < 1)) {
    throw new BadRequestException(
      'Wave scheduling requires capacity > 0',
    );
  }

  //This IS added for duplicate checking and overlapping time ranges
  const existingRules = await this.recurringRepo.find({
    where: {
      doctor: { id: doctor.id },
      dayOfWeek,
      isActive: true,
    },
  });

  for (const rule of existingRules) {
    const existingStart = this.timeToMinutes(rule.startTime);
    const existingEnd = this.timeToMinutes(rule.endTime);

    const isOverlap =
      newStart < existingEnd && newEnd > existingStart;

    if (isOverlap) {
      throw new BadRequestException(
        'Recurring availability overlaps with existing time range',
      );
    }
  }


    const rule = this.recurringRepo.create({
      doctor,
      dayOfWeek,
      startTime,
      endTime,
      scheduledType,
    capacity: scheduledType === ScheduledType.SLOT ? 1 : capacity,
    });

    await this.recurringRepo.save(rule);

    return { message: 'Recurring availability added' };
  }

  private timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}


  async getDoctorRecurringAvailability(doctorId: number) {
    return this.recurringRepo.find({
      where: { doctor: { id: doctorId }, isActive: true },
    });
  }
}
