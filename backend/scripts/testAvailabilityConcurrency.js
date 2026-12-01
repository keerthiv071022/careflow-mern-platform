
import assert from "node:assert/strict";
import dotenv from "dotenv";

dotenv.config();

const API_URL = "http://localhost:5000/api";

const DOCTOR_EMAIL = "arjun@careflow.demo";

const DOCTOR_PASSWORD =
  process.env.SEED_DOCTOR_PASSWORD;

const STAFF_PASSWORD =
  process.env.SEED_STAFF_PASSWORD;

const testId = Date.now();

// ========================================
// API REQUEST HELPER
// ========================================

const request = async (
  endpoint,
  method = "GET",
  body = null,
  token = null
) => {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_URL}${endpoint}`,
    {
      method,
      headers,

      body: body
        ? JSON.stringify(body)
        : undefined,

      signal: AbortSignal.timeout(60000),
    }
  );

  const data = await response.json();

  return {
    status: response.status,
    data,
  };
};

// ========================================
// LOGIN HELPER
// ========================================

const login = async (
  email,
  password,
  role
) => {
  const result = await request(
    "/auth/login",
    "POST",
    {
      email,
      password,
    }
  );

  assert.equal(
    result.status,
    200,
    result.data.message
  );

  assert.equal(
    result.data.user.role,
    role
  );

  return result.data.token;
};

// ========================================
// FUTURE CLINIC DATE
// ========================================

const getFutureDate = (days) => {
  const date = new Date(
    Date.now() + days * 86400000
  );

  const parts =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [
      part.type,
      part.value,
    ])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// ========================================
// GET DOCTOR AVAILABILITY
// ========================================

const getAvailability = async (token) => {
  const result = await request(
    "/doctor/availability",
    "GET",
    null,
    token
  );

  assert.equal(
    result.status,
    200,
    result.data.message
  );

  return result.data.availability;
};

// ========================================
// UPDATE DOCTOR AVAILABILITY
// ========================================

const updateAvailability = async (
  availability,
  token
) => {
  return request(
    "/doctor/availability",
    "PATCH",
    {
      weeklyAvailability:
        availability.weeklyAvailability,

      blockedDates:
        availability.blockedDates,
    },
    token
  );
};

// ========================================
// GET AVAILABLE SLOTS
// ========================================

const getAvailableSlots = async (
  doctorId,
  date
) => {
  const result = await request(
    `/doctors/${doctorId}/slots?date=${date}`
  );

  assert.equal(
    result.status,
    200,
    result.data.message
  );

  return result.data.slots.filter(
    (slot) => slot.available
  );
};

// ========================================
// RUN TESTS
// ========================================

const runTests = async () => {
  let doctorToken = null;

  let patientToken = null;

  let originalAvailability = null;

  let selectedDate = null;

  let bookingAttempted = false;

  let scheduleAttempted = false;

  console.log(
    "\n========================================"
  );

  console.log(
    "CAREFLOW AVAILABILITY CONCURRENCY TESTING"
  );

  console.log(
    "========================================\n"
  );

  try {
    // ====================================
    // TEST 1: LOGIN
    // ====================================

    assert.ok(
      DOCTOR_PASSWORD,
      "SEED_DOCTOR_PASSWORD is missing"
    );

    assert.ok(
      STAFF_PASSWORD,
      "SEED_STAFF_PASSWORD is missing"
    );

    doctorToken = await login(
      DOCTOR_EMAIL,
      DOCTOR_PASSWORD,
      "doctor"
    );

    console.log(
      "PASS: Doctor login successful"
    );

    const staffToken = await login(
      "staff@careflow.demo",
      STAFF_PASSWORD,
      "staff"
    );

    console.log(
      "PASS: Staff login successful"
    );

    // ====================================
    // TEST 2: CREATE TEST PATIENT
    // ====================================

    const patientResult = await request(
      "/auth/register",
      "POST",
      {
        name: "Availability Test Patient",

        email:
          `availability.${testId}@example.com`,

        password: "CareFlowTest2026!",
      }
    );

    assert.equal(
      patientResult.status,
      201,
      patientResult.data.message
    );

    patientToken =
      patientResult.data.token;

    console.log(
      "PASS: Test patient registered"
    );

    // ====================================
    // TEST 3: SAVE ORIGINAL AVAILABILITY
    // ====================================

    originalAvailability =
      await getAvailability(doctorToken);

    const doctorId =
      originalAvailability.doctorId;

    assert.equal(
      originalAvailability.active,
      true
    );

    console.log(
      "PASS: Original doctor schedule saved"
    );

    // ====================================
    // FIND AN EMPTY FUTURE DATE
    // ====================================

    let selectedSlot = null;

    for (
      let days = 1;
      days <= 14;
      days++
    ) {
      const date = getFutureDate(days);

      if (
        originalAvailability.blockedDates
          .includes(date)
      ) {
        continue;
      }

      const staffResult = await request(
        `/staff/appointments?date=${date}&doctorId=${doctorId}`,
        "GET",
        null,
        staffToken
      );

      assert.equal(
        staffResult.status,
        200,
        staffResult.data.message
      );

      const activeAppointments =
        staffResult.data.appointments.filter(
          (appointment) =>
            [
              "booked",
              "checked_in",
              "in_consultation",
            ].includes(appointment.status)
        );

      if (activeAppointments.length > 0) {
        continue;
      }

      const slots =
        await getAvailableSlots(
          doctorId,
          date
        );

      if (slots.length > 0) {
        selectedDate = date;

        selectedSlot = slots[0];

        break;
      }
    }

    assert.ok(
      selectedDate && selectedSlot,
      "No suitable future appointment date found"
    );

    console.log(
      "PASS: Test date selected:",
      selectedDate
    );

    console.log(
      "Selected slot:",
      selectedSlot.label
    );

    // ====================================
    // TEST 4: SIMULTANEOUS BOOKING
    // AND DOCTOR DATE BLOCKING
    // ====================================

    console.log(
      "\nTEST: Patient booking versus doctor blocking date"
    );

    const proposedAvailability = {
      weeklyAvailability:
        originalAvailability.weeklyAvailability,

      blockedDates: [
        ...originalAvailability.blockedDates,
        selectedDate,
      ],
    };

    bookingAttempted = true;
    scheduleAttempted = true;

    const outcomes =
      await Promise.allSettled([
        request(
          "/appointments",
          "POST",
          {
            doctorId,

            startAt:
              selectedSlot.startAt,
          },
          patientToken
        ),

        updateAvailability(
          proposedAvailability,
          doctorToken
        ),
      ]);

    for (const outcome of outcomes) {
      if (outcome.status === "rejected") {
        throw outcome.reason;
      }
    }

    const bookingResult =
      outcomes[0].value;

    const availabilityResult =
      outcomes[1].value;

    console.log(
      "Booking response:",
      bookingResult.status
    );

    console.log(
      "Availability response:",
      availabilityResult.status
    );

    const bookingWon =
      bookingResult.status === 201 &&
      availabilityResult.status === 409;

    const availabilityWon =
      bookingResult.status === 409 &&
      availabilityResult.status === 200;

    assert.ok(
      bookingWon || availabilityWon,

      "Booking and date blocking must not succeed together"
    );

    // ====================================
    // TEST 5: VERIFY DATABASE STATE
    // ====================================

    const currentAvailability =
      await getAvailability(doctorToken);

    const isBlocked =
      currentAvailability.blockedDates
        .includes(selectedDate);

    const currentAppointments =
      await request(
        "/appointments/mine",
        "GET",
        null,
        patientToken
      );

    assert.equal(
      currentAppointments.status,
      200
    );

    const activeBookings =
      currentAppointments.data.appointments
        .filter(
          (appointment) =>
            appointment.dateKey === selectedDate &&
            appointment.status === "booked"
        );

    if (bookingWon) {
      console.log(
        "PASS: Patient booking succeeded"
      );

      console.log(
        "PASS: Conflicting date block rejected"
      );

      assert.equal(
        isBlocked,
        false
      );

      assert.equal(
        activeBookings.length,
        1
      );

      // Explicitly verify existing booking
      // prevents subsequent date blocking.

      const conflictResult =
        await updateAvailability(
          proposedAvailability,
          doctorToken
        );

      assert.equal(
        conflictResult.status,
        409
      );

      console.log(
        "PASS: Existing appointment protected"
      );
    }

    if (availabilityWon) {
      console.log(
        "PASS: Doctor date block succeeded"
      );

      console.log(
        "PASS: Conflicting patient booking rejected"
      );

      assert.equal(
        isBlocked,
        true
      );

      assert.equal(
        activeBookings.length,
        0
      );

      const blockedSlots =
        await getAvailableSlots(
          doctorId,
          selectedDate
        );

      assert.equal(
        blockedSlots.length,
        0
      );

      console.log(
        "PASS: Blocked date has no available slots"
      );
    }

    console.log(
      "PASS: Final booking and availability state is consistent"
    );

    console.log(
      "\nALL AVAILABILITY CONCURRENCY ASSERTIONS PASSED"
    );

  } catch (error) {
    console.error(
      "\nTEST FAILED:",
      error.message
    );

    process.exitCode = 1;

  } finally {

    // ====================================
    // CLEANUP TEST BOOKINGS
    // ====================================

    console.log(
      "\nCleaning up test records..."
    );

    if (
      patientToken &&
      bookingAttempted
    ) {
      try {
        const result = await request(
          "/appointments/mine",
          "GET",
          null,
          patientToken
        );

        assert.equal(
          result.status,
          200
        );

        const appointments =
          result.data.appointments.filter(
            (appointment) =>
              appointment.status === "booked"
          );

        for (const appointment of appointments) {
          const cancellation =
            await request(
              `/appointments/${appointment.id}/cancel`,
              "PATCH",
              null,
              patientToken
            );

          assert.equal(
            cancellation.status,
            200,
            cancellation.data.message
          );

          console.log(
            "PASS: Test appointment cancelled"
          );
        }

      } catch (error) {
        console.error(
          "Booking cleanup failed:",
          error.message
        );

        process.exitCode = 1;
      }
    }

    // ====================================
    // RESTORE ORIGINAL DOCTOR SCHEDULE
    // ====================================

    if (
      doctorToken &&
      originalAvailability &&
      scheduleAttempted
    ) {
      try {
        const currentAvailability =
          await getAvailability(doctorToken);

        const restoredAvailability = {
          weeklyAvailability:
            currentAvailability.weeklyAvailability,

          blockedDates:
            currentAvailability.blockedDates.filter(
              (date) => date !== selectedDate
            ),
        };

        const restoration =
          await updateAvailability(
            restoredAvailability,
            doctorToken
          );

        assert.equal(
          restoration.status,
          200,
          restoration.data.message
        );

        const verified =
          await getAvailability(doctorToken);

        assert.deepEqual(
          [...verified.blockedDates].sort(),
          [...originalAvailability.blockedDates].sort()
        );

        console.log(
          "PASS: Original blocked dates restored"
        );

      } catch (error) {
        console.error(
          "Schedule restoration failed:",
          error.message
        );

        process.exitCode = 1;
      }
    }

    if (!process.exitCode) {
      console.log(
        "\nALL AVAILABILITY CONCURRENCY TESTS PASSED"
      );
    }

    console.log(
      "\nTesting finished."
    );
  }
};

runTests();
