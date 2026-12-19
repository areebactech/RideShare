const WEIGHTS = {
  pickup: 30,
  destination: 30,
  date: 20,
  time: 15,
  seats: 15,
};

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
}

function scoreTextMatch(targetText, queryText) {
  const target = String(targetText || '').trim().toLowerCase();
  const query = String(queryText || '').trim().toLowerCase();
  if (!target || !query) return { ratio: 0, type: 'none' };

  if (target === query || target.includes(query) || query.includes(target)) {
    return { ratio: 1, type: 'exact' };
  }

  const queryTokens = tokenize(query);
  const targetTokens = new Set(tokenize(target));
  if (!queryTokens.length || !targetTokens.size) {
    return { ratio: 0, type: 'none' };
  }

  const matchedCount = queryTokens.filter((t) => targetTokens.has(t)).length;
  if (matchedCount === 0) return { ratio: 0, type: 'none' };

  return {
    ratio: 0.65 * (matchedCount / queryTokens.length),
    type: 'partial',
  };
}

function toMinutes(timeStr) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(timeStr || '').trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function diffDaysBetween(dateA, dateB) {
  const msA = Date.parse(`${dateA}T00:00:00Z`);
  const msB = Date.parse(`${dateB}T00:00:00Z`);
  if (Number.isNaN(msA) || Number.isNaN(msB)) return null;
  return Math.round(Math.abs(msA - msB) / 86400000);
}

/**
 * Transparent rule-based matching scorer for CampusRide AI.
 * Evaluates pickup/stopovers, destination, departure date/time proximity, and seats.
 */
export function scoreRideMatch(ride, query = {}) {
  const qPickup = String(query.pickupLocation || '').trim();
  const qDest = String(query.destination || '').trim();
  const qDate = String(query.departureDate || '').trim();
  const qTime = String(query.departureTime || '').trim();
  const seatsNeeded = Math.max(1, Number(query.seatsNeeded) || 1);

  if (ride.rideStatus !== 'open' || ride.availableSeats < seatsNeeded) {
    return { matched: false, matchScore: 0, matchReasons: [] };
  }

  const reasons = [];
  let possible = WEIGHTS.seats;
  let earned = WEIGHTS.seats;
  let filterEarned = 0;
  let hasFilters = false;

  reasons.push(`${ride.availableSeats} seat(s) available`);

  // 1. Pickup location & intermediate pickupPoints
  if (qPickup) {
    hasFilters = true;
    possible += WEIGHTS.pickup;

    const mainMatch = scoreTextMatch(ride.pickupLocation, qPickup);
    let bestPickupPts = mainMatch.ratio * WEIGHTS.pickup;
    let pickupReason =
      mainMatch.type === 'exact'
        ? `Pickup matches "${ride.pickupLocation}"`
        : mainMatch.type === 'partial'
        ? `Partial pickup match ("${ride.pickupLocation}")`
        : '';

    for (const point of ride.pickupPoints || []) {
      const pointMatch = scoreTextMatch(point, qPickup);
      const weightedPointPts = pointMatch.ratio * (WEIGHTS.pickup * 0.88);
      if (weightedPointPts > bestPickupPts) {
        bestPickupPts = weightedPointPts;
        pickupReason = `Stopover along route matches "${point}"`;
      }
    }

    earned += bestPickupPts;
    filterEarned += bestPickupPts;
    if (pickupReason) reasons.push(pickupReason);
  }

  // 2. Destination matching
  if (qDest) {
    hasFilters = true;
    possible += WEIGHTS.destination;

    const destMatch = scoreTextMatch(ride.destination, qDest);
    const destPts = destMatch.ratio * WEIGHTS.destination;
    earned += destPts;
    filterEarned += destPts;

    if (destMatch.type === 'exact') {
      reasons.push(`Destination matches "${ride.destination}"`);
    } else if (destMatch.type === 'partial') {
      reasons.push(`Partial destination match ("${ride.destination}")`);
    }
  }

  // 3. Departure date matching (allows exact match or within +/- 1 day)
  if (qDate) {
    hasFilters = true;
    possible += WEIGHTS.date;
    const dayDiff = diffDaysBetween(ride.departureDate, qDate);

    if (dayDiff === null || dayDiff > 1) {
      return { matched: false, matchScore: 0, matchReasons: [] };
    }

    if (dayDiff === 0) {
      earned += WEIGHTS.date;
      filterEarned += WEIGHTS.date;
      reasons.push(`Exact date (${ride.departureDate})`);
    } else {
      earned += WEIGHTS.date * 0.4;
      filterEarned += WEIGHTS.date * 0.4;
      reasons.push(`Nearby date (${ride.departureDate})`);
    }
  }

  // 4. Departure time proximity
  if (qTime) {
    hasFilters = true;
    possible += WEIGHTS.time;
    const rideMins = toMinutes(ride.departureTime);
    const queryMins = toMinutes(qTime);

    if (rideMins !== null && queryMins !== null) {
      const diffMins = Math.abs(rideMins - queryMins);
      let timePts = 0;

      if (diffMins <= 15) {
        timePts = WEIGHTS.time;
        reasons.push(`Departure within ${diffMins} min`);
      } else if (diffMins <= 45) {
        timePts = WEIGHTS.time * 0.8;
        reasons.push(`Departure within ${diffMins} min`);
      } else if (diffMins <= 90) {
        timePts = WEIGHTS.time * 0.55;
        reasons.push(`Departure within ${diffMins} min`);
      } else if (diffMins <= 180) {
        timePts = WEIGHTS.time * 0.25;
        reasons.push(`Departure within ~${Math.round(diffMins / 60)} hr`);
      }

      earned += timePts;
      filterEarned += timePts;
    }
  }

  // Exclude unrelated rides when search filters are provided and nothing matched
  if (hasFilters && filterEarned === 0) {
    return { matched: false, matchScore: 0, matchReasons: [] };
  }

  const matchScore = hasFilters ? Math.round((earned / possible) * 100) : 100;

  return {
    matched: true,
    matchScore,
    matchReasons: reasons,
  };
}
