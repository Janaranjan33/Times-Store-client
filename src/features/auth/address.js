export const emptyAddress = {
  doorNumber: '',
  area: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
};

const addressLabels = {
  doorNumber: 'Door number',
  area: 'Area',
  city: 'City',
  district: 'District',
  state: 'State',
  pincode: 'Pincode',
};

export function parseAddress(address = '') {
  const fields = { ...emptyAddress };
  let parsedAny = false;

  for (const line of address.split(/\r?\n/)) {
    const match = line.match(/^\s*(Door number|Area|City|District|State|Pincode)\s*:\s*(.*)\s*$/i);
    if (!match) continue;
    const key = Object.keys(addressLabels).find((field) => addressLabels[field].toLowerCase() === match[1].toLowerCase());
    if (key) {
      fields[key] = match[2].trim();
      parsedAny = true;
    }
  }

  // Keep legacy free-form addresses visible and editable after upgrading the form.
  if (!parsedAny && address.trim()) fields.area = address.trim();
  return fields;
}

export function formatAddress(fields) {
  return Object.entries(addressLabels)
    .filter(([key]) => String(fields[key] || '').trim())
    .map(([key, label]) => `${label}: ${String(fields[key]).trim().replace(/\s+/g, ' ')}`)
    .join('\n');
}
