
// ============================================================================
// DATTA26 Leave Type Mapping
//
// DATTA26.LEAVEMASTER.I_SRNO is the source of truth.
//
// 1 = Privilege Leave
// 2 = Sick Leave
// 3 = Casual Leave
// ============================================================================

const LEAVE_TYPES = [
  {
    id: 1,
    key: 'personal',
    code: 'PL',
    label: 'Privilege Leave'
  },
  {
    id: 2,
    key: 'sick',
    code: 'SL',
    label: 'Sick Leave'
  },
  {
    id: 3,
    key: 'casual',
    code: 'CL',
    label: 'Casual Leave'
  }
];

const BY_ID = Object.fromEntries(
  LEAVE_TYPES.map((type) => [type.id, type])
);

const BY_KEY = Object.fromEntries(
  LEAVE_TYPES.map((type) => [type.key, type])
);

function idForKey(key) {
  const type = BY_KEY[String(key || '').toLowerCase()];

  if (!type) {
    return null;
  }

  return type.id;
}

function keyForId(id) {
  const type = BY_ID[Number(id)];

  return type ? type.key : null;
}

function labelForId(id) {
  const type = BY_ID[Number(id)];

  return type ? type.label : null;
}

module.exports = {
  LEAVE_TYPES,
  BY_ID,
  BY_KEY,
  idForKey,
  keyForId,
  labelForId
};

