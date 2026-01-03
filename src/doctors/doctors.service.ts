import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Doctor } from './doctor.entity';
import { VerificationToken } from './verification-token.entity';
import { randomUUID } from 'crypto';

import { VerificationStatus } from '../common/enums/verification-status.enum';

import { Profile } from './profile.entity';
import { Specialization } from './specialization.entity';
import { DoctorSpecialization } from '../common/enums/doctor-specialization.enum';

@Injectable()
export class DoctorsService {
 
constructor(
  @InjectRepository(Doctor)
  private doctorRepo: Repository<Doctor>,

  @InjectRepository(VerificationToken)
  private verificationRepo: Repository<VerificationToken>,

   @InjectRepository(Profile)
  private profileRepo: Repository<Profile>,

  @InjectRepository(Specialization)
  private specializationRepo: Repository<Specialization>,
) {}

  async requestVerification(userId: number) {
    const doctor = await this.doctorRepo.findOne({
      where: { user: { id: userId } },
      relations: ['user'],
    });

    if (!doctor) {
      throw new BadRequestException('Doctor not found');
    }

    const token = this.verificationRepo.create({
  doctor,
  token: randomUUID(),
});


    await this.verificationRepo.save(token);

    return { message: 'Verification request submitted' };
  }
async verifyDoctor(doctorId: number,status: VerificationStatus) {
  const doctor = await this.doctorRepo.findOne({
    where: { id: doctorId },
  });

  if (!doctor) {
    throw new BadRequestException('Doctor not found');
  }

  doctor.verificationStatus = status;
  await this.doctorRepo.save(doctor);

  await this.verificationRepo.update(
    { doctor: { id: doctorId } },
    { status },
  );

  return { message: `Doctor ${status.toLowerCase()}` };
}

  async upsertProfile(userId: number, data: any) {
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

   // ✅ Update specialization directly in Doctor
  if (data.specialization) {
    doctor.specialization = data.specialization as DoctorSpecialization;
    await this.doctorRepo.save(doctor);
  }

  const existingProfile = await this.profileRepo.findOne({
    where: { doctor: { id: doctor.id } },
    relations: ['doctor'],
  });

  let profileToSave: Profile;

  if (!existingProfile) {
    profileToSave = this.profileRepo.create({
      doctor: doctor,
      bio: data.bio,
      experienceYears: data.experienceYears,
      consultationFee: data.consultationFee,
      consultationHours: data.consultationHours,
    });
  } else {
    profileToSave = existingProfile;
    profileToSave.bio = data.bio;
    profileToSave.experienceYears = data.experienceYears;
    profileToSave.consultationFee = data.consultationFee;
    profileToSave.consultationHours = data.consultationHours;
  }

  await this.profileRepo.save(profileToSave);

  return { message: 'Profile saved successfully' };
}


async addSpecialization(userId: number, name: string) {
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

  

  const specialization = this.specializationRepo.create({
    doctor,
    name,
  });

  await this.specializationRepo.save(specialization);

  return { message: 'Specialization added successfully' };
}

async getDoctors(specialization?: DoctorSpecialization) {
  const query = this.doctorRepo.createQueryBuilder('doctor')
    .leftJoinAndSelect('doctor.user', 'user')
    .where('doctor.verificationStatus = :status', {
      status: VerificationStatus.APPROVED,
    })
    .andWhere('doctor.isActive = true');

  if (specialization) {
    query.andWhere('doctor.specialization = :specialization', {
      specialization,
    });
  }

  const doctors = await query.getMany();

  return doctors.map((doctor) => ({
    id: doctor.id,
    name: doctor.user.name,
    specialization: doctor.specialization,
  }));
}

async getDoctorProfile(doctorId: number) {
  const doctor = await this.doctorRepo.findOne({
    where: { id: doctorId },
    relations: ['user'],
  });

  if (!doctor) {
    throw new BadRequestException('Doctor not found');
  }

  const profile = await this.profileRepo.findOne({
    where: { doctor: { id: doctor.id } },
  });

  return {
    doctorId: doctor.id,
    name: doctor.user.name,
    specialization: doctor.specialization,
    verificationStatus: doctor.verificationStatus,
    profile: profile
      ? {
          bio: profile.bio,
          experienceYears: profile.experienceYears,
          consultationFee: profile.consultationFee,
          consultationHours: profile.consultationHours,
        }
      : null,
  };
}

}