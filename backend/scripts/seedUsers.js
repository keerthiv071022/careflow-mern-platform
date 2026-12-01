import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import connectDB from "../config/db.js";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";

dotenv.config();

const doctors = [
  {
    name: "Dr. Ananya Menon",
    email: "ananya@careflow.demo",
    specialty: "General Medicine",
    qualification: "MBBS, MD",
    experience: 12,
    consultationMinutes: 30,
    image: "/images/doctor1.jpg",
    bio: "Experienced general medicine specialist focused on preventive healthcare and patient-centered consultations.",
  },

  {
    name: "Dr. Arjun Nair",
    email: "arjun@careflow.demo",
    specialty: "Cardiology",
    qualification: "MBBS, DM Cardiology",
    experience: 15,
    consultationMinutes: 30,
    image: "/images/doctor2.jpg",
    bio: "Cardiology specialist with a focus on cardiovascular health and preventive cardiac care.",
  },

  {
    name: "Dr. Meera Thomas",
    email: "meera@careflow.demo",
    specialty: "Pediatrics",
    qualification: "MBBS, MD Pediatrics",
    experience: 10,
    consultationMinutes: 20,
    image: "/images/doctor3.jpg",
    bio: "Dedicated pediatric specialist providing compassionate healthcare for children.",
  },

  {
    name: "Dr. Rahul Varma",
    email: "rahul@careflow.demo",
    specialty: "Orthopedics",
    qualification: "MBBS, MS Orthopedics",
    experience: 11,
    consultationMinutes: 30,
    image: "/images/doctor4.jpg",
    bio: "Orthopedic specialist focused on bone, joint and musculoskeletal health.",
  },

  {
    name: "Dr. Priya Joseph",
    email: "priya@careflow.demo",
    specialty: "Dental Care",
    qualification: "BDS, MDS",
    experience: 8,
    consultationMinutes: 30,
    image: "/images/doctor5.jpg",
    bio: "Dental care specialist focused on oral health and preventive dental consultations.",
  },

  {
    name: "Dr. Neha Krishnan",
    email: "neha@careflow.demo",
    specialty: "Dermatology",
    qualification: "MBBS, MD Dermatology",
    experience: 9,
    consultationMinutes: 20,
    image: "/images/doctor6.jpg",
    bio: "Dermatology specialist focused on skin, hair and preventive skin care.",
  },
];

const weeklyAvailability = [1, 2, 3, 4, 5, 6]
  .flatMap((day) => [
    {
      day,
      start: "09:00",
      end: "12:00",
    },
    {
      day,
      start: "14:00",
      end: "17:00",
    },
  ]);

const createUser = async ({
  name,
  email,
  role,
  password,
}) => {
  let user = await User.findOne({ email });

  if (user) {
    if (user.role !== role) {
      throw new Error(
        `Role mismatch for existing account: ${email}`
      );
    }

    console.log(`User already exists: ${email}`);
    return user;
  }

  const passwordHash = await bcrypt.hash(
    password,
    12
  );

  user = await User.create({
    name,
    email,
    passwordHash,
    role,
  });

  console.log(`Created ${role}: ${email}`);

  return user;
};

const seedUsers = async () => {
  try {
    const doctorPassword =
      process.env.SEED_DOCTOR_PASSWORD;

    const staffPassword =
      process.env.SEED_STAFF_PASSWORD;

    if (
      !doctorPassword ||
      !staffPassword ||
      doctorPassword.length < 12 ||
      staffPassword.length < 12 ||
      Buffer.byteLength(doctorPassword, "utf8") > 72 ||
      Buffer.byteLength(staffPassword, "utf8") > 72
    ) {
      throw new Error(
        "Configure valid seed passwords in .env"
      );
    }

    await connectDB();

    await User.init();
    await Doctor.init();

    for (const doctor of doctors) {
      const user = await createUser({
        name: doctor.name,
        email: doctor.email,
        role: "doctor",
        password: doctorPassword,
      });

      await Doctor.findOneAndUpdate(
        {
          userId: user._id,
        },
        {
          $setOnInsert: {
            userId: user._id,
            specialty: doctor.specialty,
            qualification: doctor.qualification,
            experience: doctor.experience,
            consultationMinutes:
              doctor.consultationMinutes,
            image: doctor.image,
            bio: doctor.bio,
            weeklyAvailability,
            active: true,
            blockedDates: [],
          },
        },
        {
          upsert: true,
          new: true,
          runValidators: true,
        }
      );

      console.log(
        `Doctor profile ready: ${doctor.name}`
      );
    }

    await createUser({
      name: "CareFlow Reception",
      email: "staff@careflow.demo",
      role: "staff",
      password: staffPassword,
    });

    console.log("\nSeeding completed successfully!");

  } catch (error) {
    console.error("Seeding error:", error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
  }
};

seedUsers();