
import assert from "node:assert/strict";
import dotenv from "dotenv";
import { randomUUID } from "node:crypto";

dotenv.config();

const API_URL = "http://localhost:5000/api";

const STAFF_EMAIL = "staff@careflow.demo";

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
// GET CURRENT CLINIC DATE
// ========================================

const getClinicDate = () => {
  const parts =
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map((part) => [
      part.type,
      part.value,
    ])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

// ========================================
// RUN CONCURRENCY TESTS
// ========================================

const runTests = async () => {
  console.log(
    "\n========================================"
  );

  console.log(
    "CAREFLOW WALK-IN CONCURRENCY TESTING"
  );

  console.log(
    "========================================\n"
  );

  try {
    // ====================================
    // TEST 1: STAFF LOGIN
    // ====================================

    assert.ok(
      STAFF_PASSWORD,
      "SEED_STAFF_PASSWORD is missing"
    );

    const loginResult = await request(
      "/auth/login",
      "POST",
      {
        email: STAFF_EMAIL,
        password: STAFF_PASSWORD,
      }
    );

    assert.equal(
      loginResult.status,
      200,
      loginResult.data.message
    );

    assert.equal(
      loginResult.data.user.role,
      "staff"
    );

    const staffToken =
      loginResult.data.token;

    console.log(
      "PASS: Staff login successful"
    );

    // ====================================
    // TEST 2: SELECT AVAILABLE DOCTOR
    // ====================================

    const date = getClinicDate();

    console.log("Clinic date:", date);

    const doctorsResult = await request(
      "/doctors"
    );

    assert.equal(
      doctorsResult.status,
      200
    );

    let selectedDoctor = null;

    for (
      const doctor of doctorsResult.data.doctors
    ) {
      const slotsResult = await request(
        `/doctors/${doctor.id}/slots?date=${date}`
      );

      assert.equal(
        slotsResult.status,
        200,
        slotsResult.data.message
      );

      const hasAvailableSlot =
        slotsResult.data.slots.some(
          (slot) => slot.available
        );

      if (hasAvailableSlot) {
        selectedDoctor = doctor;
        break;
      }
    }

    assert.ok(
      selectedDoctor,
      "No doctor has an available future slot today. Run this test during clinic operating hours."
    );

    console.log(
      "PASS: Available doctor selected:",
      selectedDoctor.name
    );

    // ====================================
    // PREPARE UNIQUE TEST REQUEST
    // ====================================

    const payload = {
      patientName:
        `Walk-in Concurrency Test ${testId}`,

      phone: "",

      doctorId: selectedDoctor.id,

      idempotencyKey: randomUUID(),
    };

    // ====================================
    // TEST 3: SIMULTANEOUS DUPLICATE REQUESTS
    // ====================================

    console.log(
      "\nTEST: Simultaneous duplicate walk-in requests"
    );

    const results =
      await Promise.allSettled([
        request(
          "/staff/walk-ins",
          "POST",
          payload,
          staffToken
        ),

        request(
          "/staff/walk-ins",
          "POST",
          payload,
          staffToken
        ),
      ]);

    for (const result of results) {
      if (result.status === "rejected") {
        throw result.reason;
      }
    }

    const firstResult =
      results[0].value;

    const secondResult =
      results[1].value;

    const statuses = [
      firstResult.status,
      secondResult.status,
    ].sort((a, b) => a - b);

    console.log(
      "Concurrent response statuses:",
      statuses
    );

    assert.deepEqual(
      statuses,
      [200, 201],

      "Expected one new registration and one recovered registration"
    );

    const createdResult =
      firstResult.status === 201
        ? firstResult
        : secondResult;

    const recoveredResult =
      firstResult.status === 200
        ? firstResult
        : secondResult;

    assert.equal(
      createdResult.data.alreadyRegistered,
      false
    );

    assert.equal(
      recoveredResult.data.alreadyRegistered,
      true
    );

    console.log(
      "PASS: Only one request created an appointment"
    );

    // ====================================
    // TEST 4: SAME APPOINTMENT ID
    // ====================================

    const appointmentId =
      createdResult.data.appointment.id;

    assert.ok(appointmentId);

    assert.equal(
      recoveredResult.data.appointment.id,
      appointmentId,

      "Duplicate requests returned different appointment IDs"
    );

    console.log(
      "PASS: Both requests returned the same appointment ID"
    );

    console.log(
      "Appointment ID:",
      appointmentId
    );

    // ====================================
    // TEST 5: REPEATED REGISTRATION
    // ====================================

    console.log(
      "\nTEST: Repeated registration using the same key"
    );

    const repeatedResult =
      await request(
        "/staff/walk-ins",
        "POST",
        payload,
        staffToken
      );

    assert.equal(
      repeatedResult.status,
      200,
      repeatedResult.data.message
    );

    assert.equal(
      repeatedResult.data.alreadyRegistered,
      true
    );

    assert.equal(
      repeatedResult.data.appointment.id,
      appointmentId
    );

    console.log(
      "PASS: Repeated request returned original appointment"
    );

    // ====================================
    // TEST 6: SAME KEY, DIFFERENT PATIENT
    // ====================================

    console.log(
      "\nTEST: Reused key with different patient details"
    );

    const conflictResult =
      await request(
        "/staff/walk-ins",
        "POST",
        {
          ...payload,

          patientName:
            "Different Test Patient",
        },
        staffToken
      );

    assert.equal(
      conflictResult.status,
      409,
      conflictResult.data.message
    );

    console.log(
      "PASS: Reused key with different patient details rejected"
    );

    // ====================================
    // TEST 7: INVALID IDEMPOTENCY KEY
    // ====================================

    console.log(
      "\nTEST: Invalid registration key"
    );

    const invalidKeyResult =
      await request(
        "/staff/walk-ins",
        "POST",
        {
          ...payload,

          idempotencyKey: "invalid",
        },
        staffToken
      );

    assert.equal(
      invalidKeyResult.status,
      400,
      invalidKeyResult.data.message
    );

    console.log(
      "PASS: Invalid registration key rejected"
    );

    // ====================================
    // TEST 8: VERIFY SINGLE DATABASE RECORD
    // ====================================

    console.log(
      "\nTEST: Verify appointment records"
    );

    const appointmentsResult =
      await request(
        `/staff/appointments?date=${date}&doctorId=${selectedDoctor.id}`,
        "GET",
        null,
        staffToken
      );

    assert.equal(
      appointmentsResult.status,
      200,
      appointmentsResult.data.message
    );

    const matchingAppointments =
      appointmentsResult.data.appointments.filter(
        (appointment) =>
          appointment.patientName ===
            payload.patientName &&
          appointment.source === "walk_in"
      );

    assert.equal(
      matchingAppointments.length,
      1,

      "Duplicate walk-in records were found"
    );

    assert.equal(
      matchingAppointments[0].id,
      appointmentId
    );

    assert.equal(
      matchingAppointments[0].status,
      "booked"
    );

    assert.equal(
      matchingAppointments[0].tokenNumber,
      null
    );

    console.log(
      "PASS: Exactly one walk-in appointment exists"
    );

    console.log(
      "PASS: Queue token remains unassigned before check-in"
    );

    // ====================================
    // TEST 9: NEW KEY ALLOWS LEGITIMATE VISIT
    // ====================================

    console.log(
      "\nTEST: Same patient details with a new registration key"
    );

    const newRegistrationResult =
      await request(
        "/staff/walk-ins",
        "POST",
        {
          ...payload,

          idempotencyKey: randomUUID(),
        },
        staffToken
      );

    assert.equal(
      newRegistrationResult.status,
      201,
      newRegistrationResult.data.message
    );

    assert.equal(
      newRegistrationResult.data.alreadyRegistered,
      false
    );

    assert.notEqual(
      newRegistrationResult.data.appointment.id,
      appointmentId
    );

    console.log(
      "PASS: New registration key allows a legitimate new visit"
    );

    console.log(
      "Second appointment ID:",
      newRegistrationResult.data.appointment.id
    );

    // ====================================
    // TEST 10: VERIFY FINAL RECORD COUNT
    // ====================================

    const finalResult =
      await request(
        `/staff/appointments?date=${date}&doctorId=${selectedDoctor.id}`,
        "GET",
        null,
        staffToken
      );

    assert.equal(
      finalResult.status,
      200
    );

    const finalAppointments =
      finalResult.data.appointments.filter(
        (appointment) =>
          appointment.patientName ===
            payload.patientName &&
          appointment.source === "walk_in"
      );

    assert.equal(
      finalAppointments.length,
      2,

      "Expected exactly two legitimate registrations"
    );

    console.log(
      "PASS: Final appointment count is correct"
    );

    // ====================================
    // FINAL RESULT
    // ====================================

    console.log(
      "\n========================================"
    );

    console.log(
      "ALL WALK-IN CONCURRENCY TESTS PASSED"
    );

    console.log(
      "========================================"
    );

    console.log(
      "\nTwo fictional test appointments remain in the database."
    );

  } catch (error) {
    console.error(
      "\nTEST FAILED:",
      error.message
    );

    process.exitCode = 1;

  } finally {
    console.log(
      "\nTesting finished."
    );
  }
};

runTests();
