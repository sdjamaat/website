import moment from "moment"
import momentTimezone from "moment-timezone"

const TIMEZONE = "America/Los_Angeles"
const CUTOFF_HOUR = 21 // Saturday 9:00 PM

// Maps an item's calendar date to the Wed/Sat distribution it is picked up on.
export const getDistDate = (date: string): string => {
  let thaaliDate = moment(date, "MM-DD-YYYY")
  if (thaaliDate.day() === 4 || thaaliDate.day() === 0) {
    thaaliDate = thaaliDate.subtract(1, "days")
  } else if (thaaliDate.day() === 5 || thaaliDate.day() === 1) {
    thaaliDate = thaaliDate.subtract(2, "days")
  } else if (thaaliDate.day() === 2) {
    thaaliDate = thaaliDate.subtract(3, "days")
  }
  return thaaliDate.format("MM-DD-YYYY")
}

// Changes for a Wed + Sat pair lock on the Saturday 9 PM before that Wednesday.
export const getCutoff = (distDate: string): moment.Moment => {
  const dist = momentTimezone.tz(distDate, "MM-DD-YYYY", TIMEZONE)
  const daysBack = dist.day() === 3 ? 4 : 7
  return dist.clone().subtract(daysBack, "days").hour(CUTOFF_HOUR).minute(0).second(0)
}

export const isLocked = (distDate: string, now: moment.Moment = moment()): boolean =>
  now.isSameOrAfter(getCutoff(distDate))
