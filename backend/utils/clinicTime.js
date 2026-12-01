import { DateTime } from "luxon";

export const CLINIC_TIMEZONE = "Asia/Kolkata";

export const getClinicNow = () => {
  return DateTime.now().setZone(
    CLINIC_TIMEZONE
  );
};

export const getClinicToday = () => {
  return getClinicNow().toISODate();
};

export const parseClinicDate = (dateKey) => {
  if (
    typeof dateKey !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)
  ) {
    return null;
  }

  const date = DateTime.fromISO(dateKey, {
    zone: CLINIC_TIMEZONE,
  });

  if (!date.isValid) {
    return null;
  }

  return date.startOf("day");
};

export const createClinicDateTime = (
  dateKey,
  time
) => {
  return DateTime.fromISO(
    `${dateKey}T${time}`,
    {
      zone: CLINIC_TIMEZONE,
    }
  );
};

export const formatClinicTime = (date) => {
  return DateTime.fromJSDate(
    new Date(date),
    {
      zone: CLINIC_TIMEZONE,
    }
  ).toFormat("hh:mm a");
};

export const getClinicDateKey = (date) => {
  return DateTime.fromJSDate(
    new Date(date),
    {
      zone: CLINIC_TIMEZONE,
    }
  ).toISODate();
};