import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1767469787873 implements MigrationInterface {
    name = 'Init1767469787873'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('DOCTOR', 'PATIENT')`);
        await queryRunner.query(`CREATE TYPE "public"."users_authprovider_enum" AS ENUM('EMAIL', 'GOOGLE', 'PHONE')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "email" character varying, "phone" character varying, "password" character varying, "role" "public"."users_role_enum", "authProvider" "public"."users_authprovider_enum" NOT NULL, "isVerified" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "UQ_a000cca60bcf04454e727699490" UNIQUE ("phone"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."doctors_verificationstatus_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED')`);
        await queryRunner.query(`CREATE TYPE "public"."doctors_specialization_enum" AS ENUM('GENERAL_PHYSICIAN', 'CARDIOLOGIST', 'DERMATOLOGIST', 'ORTHOPEDIC', 'PEDIATRICIAN', 'NEUROLOGIST')`);
        await queryRunner.query(`CREATE TABLE "doctors" ("id" SERIAL NOT NULL, "verificationStatus" "public"."doctors_verificationstatus_enum" NOT NULL DEFAULT 'PENDING', "specialization" "public"."doctors_specialization_enum", "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "userId" integer, CONSTRAINT "REL_55651e05e46413d510215535ed" UNIQUE ("userId"), CONSTRAINT "PK_8207e7889b50ee3695c2b8154ff" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."verification_tokens_status_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED')`);
        await queryRunner.query(`CREATE TABLE "verification_tokens" ("id" SERIAL NOT NULL, "token" character varying NOT NULL, "status" "public"."verification_tokens_status_enum" NOT NULL DEFAULT 'PENDING', "requestedAt" TIMESTAMP NOT NULL DEFAULT now(), "reviewedAt" TIMESTAMP NOT NULL DEFAULT now(), "doctorId" integer, CONSTRAINT "UQ_b00b1be0e5a820594d7c07a3dfb" UNIQUE ("token"), CONSTRAINT "PK_f2d4d7a2aa57ef199e61567db22" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "profiles" ("id" SERIAL NOT NULL, "bio" text NOT NULL, "experienceYears" integer NOT NULL, "consultationFee" numeric(10,2), "consultationHours" character varying, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), "doctorId" integer, CONSTRAINT "REL_d65e8697706cb13bb2bc623364" UNIQUE ("doctorId"), CONSTRAINT "PK_8e520eb4da7dc01d0e190447c8e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "specializations" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "doctorId" integer, CONSTRAINT "PK_1d4b2b9ff96a76def0bf7195a8f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."recurring_availabilities_dayofweek_enum" AS ENUM('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY')`);
        await queryRunner.query(`CREATE TYPE "public"."recurring_availabilities_scheduledtype_enum" AS ENUM('SLOT', 'WAVE', 'STREAM')`);
        await queryRunner.query(`CREATE TABLE "recurring_availabilities" ("id" SERIAL NOT NULL, "dayOfWeek" "public"."recurring_availabilities_dayofweek_enum" NOT NULL, "startTime" character varying NOT NULL, "endTime" character varying NOT NULL, "scheduledType" "public"."recurring_availabilities_scheduledtype_enum" NOT NULL DEFAULT 'SLOT', "slotDuration" integer NOT NULL DEFAULT '30', "capacity" integer NOT NULL DEFAULT '1', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "doctorId" integer, CONSTRAINT "PK_f6ee35ff4cdc7d4b1f3cf6eeb1c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."availabilities_scheduledtype_enum" AS ENUM('SLOT', 'WAVE', 'STREAM')`);
        await queryRunner.query(`CREATE TABLE "availabilities" ("id" SERIAL NOT NULL, "date" date NOT NULL, "startTime" character varying NOT NULL, "endTime" character varying NOT NULL, "scheduledType" "public"."availabilities_scheduledtype_enum" NOT NULL DEFAULT 'SLOT', "slotDuration" integer NOT NULL DEFAULT '30', "capacity" integer NOT NULL DEFAULT '1', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "doctorId" integer, CONSTRAINT "PK_9562bd8681d40361b1a124ea52c" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "slots" ("id" SERIAL NOT NULL, "startTime" character varying NOT NULL, "endTime" character varying NOT NULL, "isBooked" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "availabilityId" integer, CONSTRAINT "PK_8b553bb1941663b63fd38405e42" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "email_verification" ("id" SERIAL NOT NULL, "userId" integer NOT NULL, "token" character varying NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_b985a8362d9dac51e3d6120d40e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."appointments_status_enum" AS ENUM('BOOKED', 'CANCELLED', 'COMPLETED')`);
        await queryRunner.query(`CREATE TABLE "appointments" ("id" SERIAL NOT NULL, "date" date NOT NULL, "startTime" character varying NOT NULL, "endTime" character varying NOT NULL, "reportingTime" character varying, "reason" character varying, "status" "public"."appointments_status_enum" NOT NULL DEFAULT 'BOOKED', "createdAt" TIMESTAMP NOT NULL DEFAULT now(), "doctorId" integer, "patientId" integer, CONSTRAINT "PK_4a437a9a27e948726b8bb3e36ad" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "doctors" ADD CONSTRAINT "FK_55651e05e46413d510215535edf" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "verification_tokens" ADD CONSTRAINT "FK_52c15f182b8e4dfe1a4a1d91a66" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "profiles" ADD CONSTRAINT "FK_d65e8697706cb13bb2bc6233645" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "specializations" ADD CONSTRAINT "FK_0b582477c8cb57a91d19d09e655" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "recurring_availabilities" ADD CONSTRAINT "FK_83f738fc97c2ad1b48afc93c4ba" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "availabilities" ADD CONSTRAINT "FK_5f08043e96f65e78f60ca2340ae" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "slots" ADD CONSTRAINT "FK_405bf052f9e9d2cc60eee3bfd06" FOREIGN KEY ("availabilityId") REFERENCES "availabilities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD CONSTRAINT "FK_0c1af27b469cb8dca420c160d65" FOREIGN KEY ("doctorId") REFERENCES "doctors"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "appointments" ADD CONSTRAINT "FK_13c2e57cb81b44f062ba24df57d" FOREIGN KEY ("patientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_13c2e57cb81b44f062ba24df57d"`);
        await queryRunner.query(`ALTER TABLE "appointments" DROP CONSTRAINT "FK_0c1af27b469cb8dca420c160d65"`);
        await queryRunner.query(`ALTER TABLE "slots" DROP CONSTRAINT "FK_405bf052f9e9d2cc60eee3bfd06"`);
        await queryRunner.query(`ALTER TABLE "availabilities" DROP CONSTRAINT "FK_5f08043e96f65e78f60ca2340ae"`);
        await queryRunner.query(`ALTER TABLE "recurring_availabilities" DROP CONSTRAINT "FK_83f738fc97c2ad1b48afc93c4ba"`);
        await queryRunner.query(`ALTER TABLE "specializations" DROP CONSTRAINT "FK_0b582477c8cb57a91d19d09e655"`);
        await queryRunner.query(`ALTER TABLE "profiles" DROP CONSTRAINT "FK_d65e8697706cb13bb2bc6233645"`);
        await queryRunner.query(`ALTER TABLE "verification_tokens" DROP CONSTRAINT "FK_52c15f182b8e4dfe1a4a1d91a66"`);
        await queryRunner.query(`ALTER TABLE "doctors" DROP CONSTRAINT "FK_55651e05e46413d510215535edf"`);
        await queryRunner.query(`DROP TABLE "appointments"`);
        await queryRunner.query(`DROP TYPE "public"."appointments_status_enum"`);
        await queryRunner.query(`DROP TABLE "email_verification"`);
        await queryRunner.query(`DROP TABLE "slots"`);
        await queryRunner.query(`DROP TABLE "availabilities"`);
        await queryRunner.query(`DROP TYPE "public"."availabilities_scheduledtype_enum"`);
        await queryRunner.query(`DROP TABLE "recurring_availabilities"`);
        await queryRunner.query(`DROP TYPE "public"."recurring_availabilities_scheduledtype_enum"`);
        await queryRunner.query(`DROP TYPE "public"."recurring_availabilities_dayofweek_enum"`);
        await queryRunner.query(`DROP TABLE "specializations"`);
        await queryRunner.query(`DROP TABLE "profiles"`);
        await queryRunner.query(`DROP TABLE "verification_tokens"`);
        await queryRunner.query(`DROP TYPE "public"."verification_tokens_status_enum"`);
        await queryRunner.query(`DROP TABLE "doctors"`);
        await queryRunner.query(`DROP TYPE "public"."doctors_specialization_enum"`);
        await queryRunner.query(`DROP TYPE "public"."doctors_verificationstatus_enum"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_authprovider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    }

}
